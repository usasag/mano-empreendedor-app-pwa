"use server";

import { mongoDb } from "@/lib/mongodb";
import { requireUser, requireAdmin } from "@/lib/auth/server";
import { Course, CourseStatus, Enrollment } from "@/types/course";
import type { OwnerRef } from "@/types/user";
import { removeUndefined } from "@/lib/utils";
import { analyticsTracker } from "@/lib/analytics/tracker";
import { notifyUsersInApp, getAdminUserIds } from "@/features/notifications/notify";
import { createLogger } from "@/lib/logger";
import { dispatchNotification } from "@/features/notifications/dispatch";

const log = createLogger("learn");

const COURSES_COLLECTION = "courses";
// Flattened from the Firestore subcollection courses/{courseId}/enrollments/{id}.
// Top-level collection keyed by the composite _id `${userId}_${courseId}`.
const ENROLLMENTS_COLLECTION = "enrollments";

type CourseDoc = Omit<Course, "id" | "createdAt" | "updatedAt"> & {
    _id: string;
    createdAt: string;
    updatedAt: string;
};

type EnrollmentDoc = Omit<Enrollment, "id"> & { _id: string };

function mapCourse(doc: CourseDoc): Course {
    const { _id, ...rest } = doc;
    return { ...rest, id: _id } as unknown as Course;
}

function mapEnrollment(doc: EnrollmentDoc): Enrollment {
    const { _id, ...rest } = doc;
    return { ...rest, id: _id } as unknown as Enrollment;
}

function enrollmentId(userId: string, courseId: string): string {
    return `${userId}_${courseId}`;
}

function courseInstructorId(course: Course): string | undefined {
    return course.owner?.uid || course.instructorId;
}

/** Count total lessons across all modules of a course. */
function countCourseLessons(modules: Course["modules"] | undefined): number {
    if (!modules?.length) return 0;
    return modules.reduce((acc, module) => acc + (module.lessons?.length || 0), 0);
}

/** Require the caller to own (instruct) the given course, or be an administrator. */
async function requireCourseOwnerOrAdmin(courseId: string) {
    const me = await requireUser();
    if (me.role === "administrador") return me;
    const course = await mongoDb.collection<CourseDoc>(COURSES_COLLECTION).findOne({ _id: courseId });
    if (!course || courseInstructorId(mapCourse(course)) !== me.uid) {
        throw new Error("FORBIDDEN");
    }
    return me;
}

// --- Course Services ---

export const listCourses = async (limitCount: number = 200): Promise<Course[]> => {
    const docs = await mongoDb.collection<CourseDoc>(COURSES_COLLECTION).find(
        { status: "approved" },
        { sort: { createdAt: -1 }, limit: limitCount }
    );
    return docs.map(mapCourse).filter((course) => (course.modules?.length || 0) > 0);
};

export const getCourse = async (courseId: string): Promise<Course | null> => {
    const doc = await mongoDb.collection<CourseDoc>(COURSES_COLLECTION).findOne({ _id: courseId });
    return doc ? mapCourse(doc) : null;
};

/**
 * List all courses (admin use — no status filter).
 */
export const listAllCourses = async (limitCount: number = 100): Promise<Course[]> => {
    const docs = await mongoDb.collection<CourseDoc>(COURSES_COLLECTION).find(
        {},
        { sort: { createdAt: -1 }, limit: limitCount }
    );
    return docs.map(mapCourse);
};

/**
 * List all courses owned by a given instructor (any status), newest-first.
 * Only the instructor themselves or an administrator may read this.
 */
export const getCoursesByInstructor = async (instructorId: string): Promise<Course[]> => {
    const me = await requireUser();
    if (instructorId !== me.uid && me.role !== "administrador") {
        throw new Error("FORBIDDEN");
    }
    const docs = await mongoDb.collection<CourseDoc>(COURSES_COLLECTION).find(
        { instructorId },
        { sort: { createdAt: -1 } }
    );
    return docs.map(mapCourse);
};

/**
 * Stage 1: Register a course application (3 fields + owner snapshot).
 * Status starts as "pending_registration".
 */
export const registerCourse = async (
    userId: string,
    data: {
        title: string;
        goal: string;
        categories: string[];
        owner: OwnerRef;
        isFree: boolean;
        price: number;
        modality: "online" | "presencial";
        meetingUrl?: string;
        address?: string;
        providerWhatsApp?: string;
    }
): Promise<string> => {
    const me = await requireUser();
    if (userId !== me.uid && me.role !== "administrador") {
        throw new Error("FORBIDDEN");
    }
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const courseData = removeUndefined({
        _id: id,
        instructorId: userId,
        owner: data.owner,
        title: data.title,
        goal: data.goal,
        categories: data.categories,
        description: "",
        modules: [],
        status: "pending_registration" as CourseStatus,
        level: "Iniciante" as const,
        tags: [],
        enrollmentCount: 0,
        rating_avg: 0,
        rating_count: 0,
        isFree: data.isFree,
        price: data.price,
        modality: data.modality,
        salesMode: data.isFree ? "free_auto" : "whatsapp_manual",
        ...(data.providerWhatsApp ? { providerWhatsApp: data.providerWhatsApp } : {}),
        ...(data.meetingUrl ? { meetingUrl: data.meetingUrl } : {}),
        ...(data.address ? { address: data.address } : {}),
        createdAt: now,
        updatedAt: now,
    });
    await mongoDb.collection(COURSES_COLLECTION).insertOne(courseData);
    void analyticsTracker.courseCreated(id, data.title, {
        userId,
        userEmail: data.owner.email,
    });

    // Same reasoning as stores: the queue is useless if nobody is told.
    try {
        await notifyUsersInApp(await getAdminUserIds(), {
            type: "course_registration_requested",
            title: "Nova solicitação de curso",
            message: `${data.owner.displayName || "Um membro"} solicitou o cadastro do curso "${data.title}".`,
            titleEn: "New course request",
            messageEn: `${data.owner.displayName || "A member"} requested to register the course "${data.title}".`,
            link: "/admin",
            metadata: { courseId: id, courseTitle: data.title },
            dedupeKey: `course:${id}:registration_requested`,
        });
    } catch (err) {
        log.error("Failed to notify admins of a course request:", err);
    }
    return id;
};

/**
 * Submit a populated draft course for final admin review.
 * Transitions status from "draft" (or "revision") to "pending_review".
 */
export const submitCourseForReview = async (courseId: string): Promise<void> => {
    await requireCourseOwnerOrAdmin(courseId);
    await mongoDb.collection(COURSES_COLLECTION).updateOne(
        { _id: courseId },
        {
            $set: {
                status: "pending_review" as CourseStatus,
                adminComment: "",
                updatedAt: new Date().toISOString(),
            },
        }
    );
    void analyticsTracker.courseSubmitted(courseId);

    try {
        const course = await getCourse(courseId);
        await notifyUsersInApp(await getAdminUserIds(), {
            type: "course_review_requested",
            title: "Curso enviado para revisão",
            message: `O curso "${course?.title || "sem título"}" foi finalizado e aguarda revisão final.`,
            titleEn: "Course submitted for review",
            messageEn: `The course "${course?.title || "untitled"}" is finished and awaits final review.`,
            link: "/admin",
            metadata: { courseId, courseTitle: course?.title },
            dedupeKey: `course:${courseId}:review_requested`,
        });
    } catch (err) {
        log.error("Failed to notify admins of a course review request:", err);
    }
};

/**
 * Admin: update course status with optional comment.
 * Mirrors the onCourseWrite Firestore trigger: when the status transitions to
 * "approved" or "rejected", notify the owning instructor (write-path dispatch).
 */
export const updateCourseStatus = async (
    courseId: string,
    status: CourseStatus,
    adminComment?: string
): Promise<void> => {
    await requireAdmin();

    const existing = await mongoDb.collection<CourseDoc>(COURSES_COLLECTION).findOne({ _id: courseId });
    const statusBefore = existing?.status;

    const updateData: Record<string, unknown> = {
        status,
        updatedAt: new Date().toISOString(),
    };
    if (adminComment !== undefined) {
        updateData.adminComment = adminComment;
    }
    await mongoDb.collection(COURSES_COLLECTION).updateOne({ _id: courseId }, { $set: updateData });
    void analyticsTracker.courseStatusUpdated(courseId, status);

    if (!existing || statusBefore === status) return;
    // A course faces the admin twice: once when the registration is approved
    // (pending_registration -> draft, which unlocks the content editor) and
    // again when the finished course is reviewed (pending_review -> approved).
    // Only the second one used to notify, so instructors were never told they
    // could start building.
    const isRegistrationApproval =
        status === "draft" && statusBefore === "pending_registration";
    // "revision" means the admin handed the course back for changes. Staying
    // silent left the author waiting on a decision that was already theirs.
    if (
        status !== "approved" &&
        status !== "rejected" &&
        status !== "revision" &&
        !isRegistrationApproval
    ) return;

    const course = mapCourse(existing);
    const courseTitle = course.title || "Seu curso";
    const instructorId = courseInstructorId(course);
    if (!instructorId) return;

    try {
        if (isRegistrationApproval) {
            await dispatchNotification({
                userId: instructorId,
                type: "course_registration_approved",
                title: "Cadastro de curso aprovado!",
                message: `O cadastro do curso "${courseTitle}" foi aprovado. Você já pode montar os módulos e aulas e, ao terminar, enviá-lo para revisão.`,
                titleEn: "Course registration approved!",
                messageEn: `The registration for "${courseTitle}" was approved. You can now build its modules and lessons, and submit it for review when it is ready.`,
                link: `/my-courses/${courseId}`,
                metadata: { courseId, courseTitle },
                dedupeKey: `course:${courseId}:registration_approved`,
            });
        } else if (status === "approved") {
            await dispatchNotification({
                userId: instructorId,
                type: "course_approved",
                title: "Curso aprovado!",
                message: `Seu curso "${courseTitle}" foi aprovado e já está disponível para matrículas.`,
                titleEn: "Course approved!",
                messageEn: `Your course "${courseTitle}" was approved and is now available for enrollments.`,
                link: `/learn/${courseId}`,
                metadata: { courseId, courseTitle },
                dedupeKey: `course:${courseId}:approved`,
            });
        } else if (status === "revision") {
            const revComment = adminComment ? `\n\nMotivo: ${adminComment}` : "";
            const revCommentEn = adminComment ? `\n\nReason: ${adminComment}` : "";
            await dispatchNotification({
                userId: instructorId,
                type: "course_revision_requested",
                title: "Ajustes solicitados no seu curso",
                message: `A administração pediu ajustes no curso "${courseTitle}" antes de aprová-lo.${revComment}`,
                titleEn: "Changes requested on your course",
                messageEn: `The administration requested changes to "${courseTitle}" before approving it.${revCommentEn}`,
                link: `/my-courses/${courseId}`,
                metadata: { courseId, courseTitle },
                dedupeKey: `course:${courseId}:revision:${statusBefore || "unknown"}`,
            });
        } else {
            const comment = adminComment ? `\n\nMotivo: ${adminComment}` : "";
            const commentEn = adminComment ? `\n\nReason: ${adminComment}` : "";
            await dispatchNotification({
                userId: instructorId,
                type: "course_rejected",
                title: "Curso rejeitado pela administração",
                message: `Seu curso "${courseTitle}" foi rejeitado após análise da administração.${comment}`,
                titleEn: "Course rejected by administration",
                messageEn: `Your course "${courseTitle}" was rejected after administration review.${commentEn}`,
                link: `/my-courses`,
                metadata: { courseId, courseTitle },
                dedupeKey: `course:${courseId}:rejected:${statusBefore || "unknown"}`,
            });
        }
    } catch (err) {
        log.error(`Failed to dispatch course-status notification for course ${courseId}:`, err);
    }
};

/**
 * Update course fields (used by course info editor).
 */
export const updateCourse = async (
    courseId: string,
    data: Partial<Pick<Course, "title" | "description" | "level" | "tags" | "coverImage" | "categories" | "modules" | "isFree" | "price" | "modality" | "meetingUrl" | "address" | "salesMode" | "providerWhatsApp">>
): Promise<void> => {
    await requireCourseOwnerOrAdmin(courseId);
    const lessonCount = data.modules !== undefined ? countCourseLessons(data.modules) : undefined;
    const updateData: Record<string, unknown> = removeUndefined({
        ...data,
        ...(lessonCount !== undefined ? { lessonCount } : {}),
        updatedAt: new Date().toISOString(),
    });
    delete updateData.id;
    delete updateData._id;
    await mongoDb.collection(COURSES_COLLECTION).updateOne({ _id: courseId }, { $set: updateData });
};

/**
 * Delete a course. Mirrors the previous Firestore behavior: only the course
 * document is removed; orphaned enrollments are ignored since they are only
 * reachable via course context.
 */
export const deleteCourse = async (courseId: string): Promise<void> => {
    await requireCourseOwnerOrAdmin(courseId);
    await mongoDb.collection(COURSES_COLLECTION).deleteOne({ _id: courseId });
};

// --- Enrollment Services ---

export const getEnrollment = async (userId: string, courseId: string): Promise<Enrollment | null> => {
    const doc = await mongoDb
        .collection<EnrollmentDoc>(ENROLLMENTS_COLLECTION)
        .findOne({ _id: enrollmentId(userId, courseId) });
    return doc ? mapEnrollment(doc) : null;
};

/**
 * Enroll a student in a course. Free courses are auto-approved; paid courses
 * start as "pending_payment". Mirrors the onEnrollmentCreated Firestore trigger:
 * when the enrollment is pending payment, notify the owning instructor.
 */
export const enrollCourse = async (userId: string, courseId: string): Promise<void> => {
    const me = await requireUser();
    if (userId !== me.uid) {
        throw new Error("FORBIDDEN");
    }

    const course = await getCourse(courseId);
    if (!course) throw new Error("Curso não encontrado");
    if ((course.modules?.length || 0) === 0) {
        throw new Error("Este curso ainda não está disponível para matrícula.");
    }
    if (course.instructorId === userId || course.owner?.uid === userId) {
        throw new Error("Você não pode se matricular no seu próprio curso.");
    }

    const enrollmentStatus = course.isFree ? "approved" : "pending_payment";
    const lessonCount = course.lessonCount ?? countCourseLessons(course.modules);
    const now = new Date().toISOString();
    const id = enrollmentId(userId, courseId);

    const enrollmentData = removeUndefined({
        _id: id,
        userId,
        courseId,
        progress: 0,
        lessonCount,
        status: enrollmentStatus,
        completed_lessons: [],
        requestedAt: now,
        ...(enrollmentStatus === "approved" ? { approvedAt: now } : {}),
        ...(course.providerWhatsApp ? { paymentContactPhone: course.providerWhatsApp } : {}),
        enrolledAt: now,
        lastAccessedAt: now,
    });

    await mongoDb.collection(ENROLLMENTS_COLLECTION).updateOne(
        { _id: id },
        { $set: enrollmentData },
        true
    );

    if (enrollmentStatus === "approved") {
        await mongoDb.collection(COURSES_COLLECTION).updateOne(
            { _id: courseId },
            { $inc: { enrollmentCount: 1 } }
        );
    }
    void analyticsTracker.courseEnrolled(courseId, { userId });

    if (enrollmentStatus !== "pending_payment") return;

    const instructorId = courseInstructorId(course);
    const courseTitle = course.title || "curso";
    if (!instructorId) return;

    try {
        await dispatchNotification({
            userId: instructorId,
            type: "enrollment_created",
            title: "Nova solicitação de matrícula",
            message: `Um aluno solicitou matrícula no curso "${courseTitle}". Aprove ou rejeite a solicitação.`,
            titleEn: "New enrollment request",
            messageEn: `A student requested enrollment in the course "${courseTitle}". Approve or reject the request.`,
            link: `/my-courses/${courseId}`,
            metadata: { courseId, enrollmentId: id, courseTitle },
            dedupeKey: `enrollment:${id}:created`,
        });
    } catch (err) {
        log.error(`Failed to dispatch enrollment-created notification for course ${courseId}:`, err);
    }
};

export const updateLessonProgress = async (
    userId: string,
    courseId: string,
    lessonId: string,
    totalLessons: number
): Promise<void> => {
    const me = await requireUser();
    if (userId !== me.uid) {
        throw new Error("FORBIDDEN");
    }

    const id = enrollmentId(userId, courseId);
    const enrollment = await mongoDb
        .collection<EnrollmentDoc>(ENROLLMENTS_COLLECTION)
        .findOne({ _id: id });

    if (!enrollment) return;
    if (enrollment.status !== "approved") return;

    const completedLessons = enrollment.completed_lessons || [];
    const now = new Date().toISOString();

    if (!completedLessons.includes(lessonId)) {
        const newProgress = Math.round(((completedLessons.length + 1) / totalLessons) * 100);
        await mongoDb.collection(ENROLLMENTS_COLLECTION).updateOne(
            { _id: id },
            {
                $addToSet: { completed_lessons: lessonId },
                $set: { progress: newProgress, lastAccessedAt: now },
            }
        );
        void analyticsTracker.lessonCompleted(courseId, lessonId, { userId });
    } else {
        await mongoDb.collection(ENROLLMENTS_COLLECTION).updateOne(
            { _id: id },
            { $set: { lastAccessedAt: now } }
        );
    }
};

export const getUserEnrollments = async (userId: string): Promise<Enrollment[]> => {
    const docs = await mongoDb
        .collection<EnrollmentDoc>(ENROLLMENTS_COLLECTION)
        .find({ userId }, { limit: 100 });
    return docs.map(mapEnrollment);
};

export const getCourseEnrollments = async (courseId: string): Promise<Enrollment[]> => {
    const docs = await mongoDb
        .collection<EnrollmentDoc>(ENROLLMENTS_COLLECTION)
        .find({ courseId }, { sort: { enrolledAt: -1 }, limit: 200 });
    return docs.map(mapEnrollment);
};

/**
 * Approve a pending enrollment. Only the course's instructor or an admin may do
 * this. Mirrors onEnrollmentUpdated (approved branch): notify the student.
 */
export const approveEnrollment = async (courseId: string, id: string): Promise<void> => {
    await requireCourseOwnerOrAdmin(courseId);

    const enrollment = await mongoDb
        .collection<EnrollmentDoc>(ENROLLMENTS_COLLECTION)
        .findOne({ _id: id });

    const now = new Date().toISOString();
    await mongoDb.collection(ENROLLMENTS_COLLECTION).updateOne(
        { _id: id },
        { $set: { status: "approved", approvedAt: now, updatedAt: now } }
    );

    await mongoDb.collection(COURSES_COLLECTION).updateOne(
        { _id: courseId },
        { $inc: { enrollmentCount: 1 } }
    );

    const userId = enrollment?.userId || id.split("_")[0];
    if (!userId) return;
    const course = await getCourse(courseId);
    const courseTitle = course?.title || "curso";

    try {
        await dispatchNotification({
            userId,
            type: "enrollment_approved",
            title: "Matrícula aprovada!",
            message: `Sua matrícula no curso "${courseTitle}" foi aprovada. Você já pode acessar o conteúdo.`,
            titleEn: "Enrollment approved!",
            messageEn: `Your enrollment in the course "${courseTitle}" was approved. You can now access the content.`,
            link: `/learn/${courseId}`,
            metadata: { courseId, courseTitle },
            dedupeKey: `enrollment:${id}:approved`,
        });
    } catch (err) {
        log.error(`Failed to dispatch enrollment-approved notification for course ${courseId}:`, err);
    }
};

/**
 * Reject a pending enrollment. Only the course's instructor or an admin may do
 * this. Mirrors onEnrollmentUpdated (rejected branch): notify the student.
 */
export const rejectEnrollment = async (courseId: string, id: string): Promise<void> => {
    await requireCourseOwnerOrAdmin(courseId);

    const enrollment = await mongoDb
        .collection<EnrollmentDoc>(ENROLLMENTS_COLLECTION)
        .findOne({ _id: id });

    const now = new Date().toISOString();
    await mongoDb.collection(ENROLLMENTS_COLLECTION).updateOne(
        { _id: id },
        { $set: { status: "rejected", rejectedAt: now, updatedAt: now } }
    );

    const userId = enrollment?.userId || id.split("_")[0];
    if (!userId) return;
    const course = await getCourse(courseId);
    const courseTitle = course?.title || "curso";

    try {
        await dispatchNotification({
            userId,
            type: "enrollment_rejected",
            title: "Matrícula rejeitada",
            message: `Sua solicitação de matrícula no curso "${courseTitle}" foi rejeitada.`,
            titleEn: "Enrollment rejected",
            messageEn: `Your enrollment request for the course "${courseTitle}" was rejected.`,
            link: `/learn/${courseId}`,
            metadata: { courseId, courseTitle },
            dedupeKey: `enrollment:${id}:rejected`,
        });
    } catch (err) {
        log.error(`Failed to dispatch enrollment-rejected notification for course ${courseId}:`, err);
    }
};

// --- Count Services ---

export const getApprovedCourseCount = async (): Promise<number> => {
    return mongoDb.collection(COURSES_COLLECTION).count({ status: "approved" });
};
