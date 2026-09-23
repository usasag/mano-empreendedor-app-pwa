import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import {
    listCourses,
    getCourse,
    listAllCourses,
    registerCourse,
    submitCourseForReview,
    updateCourseStatus,
    updateCourse,
    deleteCourse,
    getEnrollment,
    enrollCourse,
    updateLessonProgress,
    getUserEnrollments,
    getCourseEnrollments,
    approveEnrollment,
    rejectEnrollment,
    getApprovedCourseCount,
    getCoursesByInstructor,
} from './services';
import { requireAdmin, requireUser } from '@/lib/auth/server';
import { dispatchNotification } from '@/features/notifications/dispatch';
import type { OwnerRef } from '@/types/user';

const find = vi.fn();
const findOne = vi.fn();
const insertOne = vi.fn();
const updateOne = vi.fn();
const deleteOne = vi.fn();
const count = vi.fn();

vi.mock('@/lib/mongodb', () => ({
    mongoDb: {
        collection: () => ({ find, findOne, insertOne, updateOne, deleteOne, count, updateMany: vi.fn() }),
    },
}));

vi.mock('@/lib/auth/server', () => ({
    requireAdmin: vi.fn(async () => ({ uid: 'admin', role: 'administrador' })),
    requireUser: vi.fn(async () => ({ uid: 'user-123', role: 'membro' })),
}));

vi.mock('@/features/notifications/dispatch', () => ({
    dispatchNotification: vi.fn(async () => {}),
}));

vi.mock('@/lib/analytics/tracker', () => ({
    analyticsTracker: new Proxy({}, { get: () => vi.fn() }),
}));

vi.mock('@/lib/logger', () => ({
    createLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
}));

const owner: OwnerRef = { uid: 'instr-1', displayName: 'Instrutor', email: 'i@x.com' };

function courseDoc(overrides: Record<string, unknown> = {}) {
    return {
        _id: 'course-1',
        instructorId: 'instr-1',
        owner,
        title: 'Curso X',
        description: '',
        modules: [{ id: 'm1', lessons: [{ id: 'l1' }] }],
        status: 'approved',
        level: 'Iniciante',
        tags: [],
        enrollmentCount: 0,
        rating_avg: 0,
        rating_count: 0,
        isFree: false,
        createdAt: 'a',
        updatedAt: 'b',
        ...overrides,
    };
}

describe('Learn Services', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (vi.mocked(requireAdmin) as unknown as Mock).mockResolvedValue({ uid: 'admin', role: 'administrador' });
        (vi.mocked(requireUser) as unknown as Mock).mockResolvedValue({ uid: 'user-123', role: 'membro' });
    });

    describe('mapping (_id -> id)', () => {
        it('listCourses maps _id to id, strips _id, filters empty-module courses', async () => {
            find.mockResolvedValueOnce([
                courseDoc({ _id: 'c1' }),
                courseDoc({ _id: 'c2', modules: [] }),
            ]);
            const result = await listCourses();
            expect(result).toHaveLength(1);
            expect(result[0].id).toBe('c1');
            expect((result[0] as unknown as Record<string, unknown>)._id).toBeUndefined();
        });

        it('listCourses queries approved courses sorted newest-first', async () => {
            find.mockResolvedValueOnce([]);
            await listCourses(10);
            const [query, options] = (find as Mock).mock.calls[0];
            expect(query).toEqual({ status: 'approved' });
            expect(options).toEqual({ sort: { createdAt: -1 }, limit: 10 });
        });

        it('getCourse maps / returns null', async () => {
            findOne.mockResolvedValueOnce(courseDoc({ _id: 'c1' }));
            expect((await getCourse('c1'))?.id).toBe('c1');
            findOne.mockResolvedValueOnce(null);
            expect(await getCourse('nope')).toBeNull();
        });

        it('listAllCourses maps and applies no status filter', async () => {
            find.mockResolvedValueOnce([courseDoc({ _id: 'c1' })]);
            const result = await listAllCourses();
            expect(result[0].id).toBe('c1');
            expect((find as Mock).mock.calls[0][0]).toEqual({});
        });

        it('getEnrollment maps composite _id to id', async () => {
            findOne.mockResolvedValueOnce({ _id: 'stu-1_course-1', userId: 'stu-1', courseId: 'course-1', status: 'approved' });
            const e = await getEnrollment('stu-1', 'course-1');
            expect(e?.id).toBe('stu-1_course-1');
            expect(findOne).toHaveBeenCalledWith({ _id: 'stu-1_course-1' });
        });

        it('getUserEnrollments maps a list', async () => {
            find.mockResolvedValueOnce([{ _id: 'stu-1_c1', userId: 'stu-1' }, { _id: 'stu-1_c2', userId: 'stu-1' }]);
            const result = await getUserEnrollments('stu-1');
            expect(result.map((r) => r.id)).toEqual(['stu-1_c1', 'stu-1_c2']);
        });

        it('getCourseEnrollments queries by courseId', async () => {
            find.mockResolvedValueOnce([]);
            await getCourseEnrollments('course-1');
            expect((find as Mock).mock.calls[0][0]).toEqual({ courseId: 'course-1' });
        });

        it('getApprovedCourseCount counts approved', async () => {
            count.mockResolvedValueOnce(7);
            expect(await getApprovedCourseCount()).toBe(7);
            expect(count).toHaveBeenCalledWith({ status: 'approved' });
        });
    });

    describe('getCoursesByInstructor (self or admin)', () => {
        it('allows the instructor to read their own courses and maps them newest-first', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'instr-1', role: 'membro' });
            find.mockResolvedValueOnce([courseDoc({ _id: 'c1' }), courseDoc({ _id: 'c2' })]);
            const result = await getCoursesByInstructor('instr-1');
            expect(result.map((r) => r.id)).toEqual(['c1', 'c2']);
            expect((result[0] as unknown as Record<string, unknown>)._id).toBeUndefined();
            const [query, options] = (find as Mock).mock.calls[0];
            expect(query).toEqual({ instructorId: 'instr-1' });
            expect(options).toEqual({ sort: { createdAt: -1 } });
        });

        it('allows an admin to read any instructor\'s courses', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'admin', role: 'administrador' });
            find.mockResolvedValueOnce([courseDoc({ _id: 'c1' })]);
            const result = await getCoursesByInstructor('instr-1');
            expect(result[0].id).toBe('c1');
            expect((find as Mock).mock.calls[0][0]).toEqual({ instructorId: 'instr-1' });
        });

        it('rejects a caller who is neither the instructor nor an admin', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'stranger', role: 'membro' });
            await expect(getCoursesByInstructor('instr-1')).rejects.toThrow('FORBIDDEN');
            expect(find).not.toHaveBeenCalled();
        });
    });

    describe('registerCourse (self or admin)', () => {
        it('rejects when caller is neither the target user nor admin', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'someone-else', role: 'membro' });
            await expect(
                registerCourse('user-123', { title: 'T', goal: 'G', categories: [], owner, isFree: true, price: 0, modality: 'online' })
            ).rejects.toThrow('FORBIDDEN');
            expect(insertOne).not.toHaveBeenCalled();
        });

        it('inserts a pending_registration course for the caller', async () => {
            const id = await registerCourse('user-123', { title: 'T', goal: 'G', categories: ['c'], owner, isFree: false, price: 100, modality: 'online' });
            expect(insertOne).toHaveBeenCalledTimes(1);
            const doc = (insertOne as Mock).mock.calls[0][0];
            expect(doc._id).toBe(id);
            expect(doc.instructorId).toBe('user-123');
            expect(doc.status).toBe('pending_registration');
            expect(doc.salesMode).toBe('whatsapp_manual');
            expect(typeof doc.createdAt).toBe('string');
        });
    });

    describe('updateCourse (owner or admin)', () => {
        it('allows the owning instructor and computes lessonCount', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'instr-1', role: 'membro' });
            findOne.mockResolvedValueOnce(courseDoc());
            await updateCourse('course-1', { modules: [{ id: 'm', title: 't', description: '', order: 1, lessons: [{ id: 'l1' } as never, { id: 'l2' } as never] }] });
            const [filter, update] = (updateOne as Mock).mock.calls[0];
            expect(filter).toEqual({ _id: 'course-1' });
            expect(update.$set.lessonCount).toBe(2);
            expect(update.$set.id).toBeUndefined();
            expect(update.$set._id).toBeUndefined();
        });

        it('rejects a non-owning, non-admin caller', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'stranger', role: 'membro' });
            findOne.mockResolvedValueOnce(courseDoc());
            await expect(updateCourse('course-1', { title: 'Y' })).rejects.toThrow('FORBIDDEN');
            expect(updateOne).not.toHaveBeenCalled();
        });

        it('allows an admin without an ownership lookup', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'admin', role: 'administrador' });
            await updateCourse('course-1', { title: 'Y' });
            expect(findOne).not.toHaveBeenCalled();
            expect(updateOne).toHaveBeenCalledTimes(1);
        });
    });

    describe('submitCourseForReview (owner or admin)', () => {
        it('transitions to pending_review for the owner', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'instr-1', role: 'membro' });
            findOne.mockResolvedValueOnce(courseDoc());
            await submitCourseForReview('course-1');
            const [, update] = (updateOne as Mock).mock.calls[0];
            expect(update.$set.status).toBe('pending_review');
        });
    });

    describe('deleteCourse (owner or admin)', () => {
        it('rejects a stranger', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'stranger', role: 'membro' });
            findOne.mockResolvedValueOnce(courseDoc());
            await expect(deleteCourse('course-1')).rejects.toThrow('FORBIDDEN');
            expect(deleteOne).not.toHaveBeenCalled();
        });
        it('deletes the course doc for an admin', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'admin', role: 'administrador' });
            await deleteCourse('course-1');
            expect(deleteOne).toHaveBeenCalledWith({ _id: 'course-1' });
        });
    });

    describe('updateCourseStatus (admin-only + write-path notification)', () => {
        it('rejects when requireAdmin throws', async () => {
            (vi.mocked(requireAdmin) as unknown as Mock).mockRejectedValueOnce(new Error('FORBIDDEN'));
            await expect(updateCourseStatus('course-1', 'approved')).rejects.toThrow('FORBIDDEN');
            expect(updateOne).not.toHaveBeenCalled();
            expect(dispatchNotification).not.toHaveBeenCalled();
        });

        it('notifies the instructor with course_approved on approval', async () => {
            findOne.mockResolvedValueOnce(courseDoc({ status: 'pending_review' }));
            await updateCourseStatus('course-1', 'approved');
            expect(updateOne).toHaveBeenCalledTimes(1);
            expect(dispatchNotification).toHaveBeenCalledTimes(1);
            const payload = (vi.mocked(dispatchNotification) as unknown as Mock).mock.calls[0][0];
            expect(payload.userId).toBe('instr-1');
            expect(payload.type).toBe('course_approved');
            expect(payload.link).toBe('/learn/course-1');
            expect(payload.dedupeKey).toBe('course:course-1:approved');
        });

        it('notifies the instructor when the REGISTRATION is approved (stage 1)', async () => {
            // A course meets the admin twice; this is the first gate,
            // pending_registration -> draft, which unlocks the content editor.
            findOne.mockResolvedValueOnce(courseDoc({ status: 'pending_registration' }));
            await updateCourseStatus('course-1', 'draft');
            expect(dispatchNotification).toHaveBeenCalledTimes(1);
            const payload = (vi.mocked(dispatchNotification) as unknown as Mock).mock.calls[0][0];
            expect(payload.userId).toBe('instr-1');
            expect(payload.type).toBe('course_registration_approved');
            expect(payload.link).toBe('/my-courses/course-1');
            expect(payload.dedupeKey).toBe('course:course-1:registration_approved');
        });

        it('does not notify when a course merely returns to draft from another state', async () => {
            findOne.mockResolvedValueOnce(courseDoc({ status: 'revision' }));
            await updateCourseStatus('course-1', 'draft');
            expect(dispatchNotification).not.toHaveBeenCalled();
        });

        it('notifies the instructor when the admin asks for changes (revision)', async () => {
            findOne.mockResolvedValueOnce(courseDoc({ status: 'pending_review' }));
            await updateCourseStatus('course-1', 'revision', 'faltam as aulas');
            expect(dispatchNotification).toHaveBeenCalledTimes(1);
            const payload = (vi.mocked(dispatchNotification) as unknown as Mock).mock.calls[0][0];
            expect(payload.type).toBe('course_revision_requested');
            expect(payload.message).toContain('faltam as aulas');
            expect(payload.link).toBe('/my-courses/course-1');
        });

        it('notifies the instructor with course_rejected (and reason) on rejection', async () => {
            findOne.mockResolvedValueOnce(courseDoc({ status: 'pending_review' }));
            await updateCourseStatus('course-1', 'rejected', 'faltou conteúdo');
            const payload = (vi.mocked(dispatchNotification) as unknown as Mock).mock.calls[0][0];
            expect(payload.type).toBe('course_rejected');
            expect(payload.message).toContain('faltou conteúdo');
            expect(payload.dedupeKey).toBe('course:course-1:rejected:pending_review');
        });

        it('does not notify when the status is unchanged', async () => {
            findOne.mockResolvedValueOnce(courseDoc({ status: 'approved' }));
            await updateCourseStatus('course-1', 'approved');
            expect(dispatchNotification).not.toHaveBeenCalled();
        });
    });

    describe('enrollCourse (student self-only + write-path notification)', () => {
        it('rejects when the caller is not the enrolling student', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'other', role: 'membro' });
            await expect(enrollCourse('stu-1', 'course-1')).rejects.toThrow('FORBIDDEN');
            expect(updateOne).not.toHaveBeenCalled();
        });

        it('notifies the instructor with enrollment_created for a paid (pending_payment) course', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'stu-1', role: 'membro' });
            findOne.mockResolvedValueOnce(courseDoc({ isFree: false }));
            await enrollCourse('stu-1', 'course-1');
            const enrollDoc = (updateOne as Mock).mock.calls[0][1].$set;
            expect(enrollDoc._id).toBe('stu-1_course-1');
            expect(enrollDoc.status).toBe('pending_payment');
            expect(dispatchNotification).toHaveBeenCalledTimes(1);
            const payload = (vi.mocked(dispatchNotification) as unknown as Mock).mock.calls[0][0];
            expect(payload.userId).toBe('instr-1');
            expect(payload.type).toBe('enrollment_created');
            expect(payload.dedupeKey).toBe('enrollment:stu-1_course-1:created');
        });

        it('auto-approves a free course, increments count, and does not notify', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'stu-1', role: 'membro' });
            findOne.mockResolvedValueOnce(courseDoc({ isFree: true }));
            await enrollCourse('stu-1', 'course-1');
            const enrollDoc = (updateOne as Mock).mock.calls[0][1].$set;
            expect(enrollDoc.status).toBe('approved');
            const incCall = (updateOne as Mock).mock.calls[1];
            expect(incCall[1]).toEqual({ $inc: { enrollmentCount: 1 } });
            expect(dispatchNotification).not.toHaveBeenCalled();
        });

        it('rejects enrolling in your own course', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'instr-1', role: 'membro' });
            findOne.mockResolvedValueOnce(courseDoc());
            await expect(enrollCourse('instr-1', 'course-1')).rejects.toThrow('próprio curso');
        });
    });

    describe('updateLessonProgress (student self-only)', () => {
        it('rejects when the caller is not the student', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'other', role: 'membro' });
            await expect(updateLessonProgress('stu-1', 'course-1', 'l1', 2)).rejects.toThrow('FORBIDDEN');
        });

        it('adds a new completed lesson and recomputes progress', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'stu-1', role: 'membro' });
            findOne.mockResolvedValueOnce({ _id: 'stu-1_course-1', status: 'approved', completed_lessons: [] });
            await updateLessonProgress('stu-1', 'course-1', 'l1', 4);
            const [, update] = (updateOne as Mock).mock.calls[0];
            expect(update.$addToSet).toEqual({ completed_lessons: 'l1' });
            expect(update.$set.progress).toBe(25);
        });

        it('does nothing when the enrollment is not approved', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'stu-1', role: 'membro' });
            findOne.mockResolvedValueOnce({ _id: 'stu-1_course-1', status: 'pending_payment', completed_lessons: [] });
            await updateLessonProgress('stu-1', 'course-1', 'l1', 4);
            expect(updateOne).not.toHaveBeenCalled();
        });
    });

    describe('approveEnrollment (instructor or admin + notification)', () => {
        it('approves, increments count, and notifies the student', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'admin', role: 'administrador' });
            findOne
                .mockResolvedValueOnce({ _id: 'stu-1_course-1', userId: 'stu-1' }) // enrollment
                .mockResolvedValueOnce(courseDoc()); // course (getCourse)
            await approveEnrollment('course-1', 'stu-1_course-1');
            const statusUpdate = (updateOne as Mock).mock.calls[0][1].$set;
            expect(statusUpdate.status).toBe('approved');
            const incCall = (updateOne as Mock).mock.calls[1][1];
            expect(incCall).toEqual({ $inc: { enrollmentCount: 1 } });
            const payload = (vi.mocked(dispatchNotification) as unknown as Mock).mock.calls[0][0];
            expect(payload.userId).toBe('stu-1');
            expect(payload.type).toBe('enrollment_approved');
            expect(payload.dedupeKey).toBe('enrollment:stu-1_course-1:approved');
        });

        it('rejects a non-owning, non-admin caller', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'stranger', role: 'membro' });
            findOne.mockResolvedValueOnce(courseDoc());
            await expect(approveEnrollment('course-1', 'stu-1_course-1')).rejects.toThrow('FORBIDDEN');
            expect(updateOne).not.toHaveBeenCalled();
        });
    });

    describe('rejectEnrollment (instructor or admin + notification)', () => {
        it('rejects the enrollment and notifies the student', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'admin', role: 'administrador' });
            findOne
                .mockResolvedValueOnce({ _id: 'stu-1_course-1', userId: 'stu-1' })
                .mockResolvedValueOnce(courseDoc());
            await rejectEnrollment('course-1', 'stu-1_course-1');
            const statusUpdate = (updateOne as Mock).mock.calls[0][1].$set;
            expect(statusUpdate.status).toBe('rejected');
            const payload = (vi.mocked(dispatchNotification) as unknown as Mock).mock.calls[0][0];
            expect(payload.userId).toBe('stu-1');
            expect(payload.type).toBe('enrollment_rejected');
            expect(payload.dedupeKey).toBe('enrollment:stu-1_course-1:rejected');
        });
    });
});
