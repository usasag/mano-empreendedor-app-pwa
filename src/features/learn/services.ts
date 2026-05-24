import {
    collection,
    collectionGroup,
    doc,
    getDoc,
    getDocs,
    getCountFromServer,
    query,
    where,
    orderBy,
    limit,
    setDoc,
    updateDoc,
    deleteDoc,
    addDoc,
    serverTimestamp,
    increment,
    arrayUnion,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Course, CourseStatus, Enrollment } from "@/types/course";
import type { OwnerRef } from "@/types/user";
import { removeUndefined } from "@/lib/utils";
import { analyticsTracker } from "@/lib/analytics/tracker";

const COURSES_COLLECTION = "courses";

export function countCourseLessons(modules: Course["modules"] | undefined): number {
    if (!modules?.length) return 0;
    return modules.reduce((acc, module) => acc + (module.lessons?.length || 0), 0);
}

// --- Course Services ---

export const listCourses = async (limitCount: number = 50): Promise<Course[]> => {
    const q = query(
        collection(db, COURSES_COLLECTION),
        where("status", "==", "approved"),
        orderBy("createdAt", "desc"),
        limit(limitCount)
    );
    const querySnapshot = await getDocs(q);
    const courses = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as Course[];

    return courses.filter((course) => (course.modules?.length || 0) > 0);
};

export const getCourse = async (courseId: string): Promise<Course | null> => {
    const docRef = doc(db, COURSES_COLLECTION, courseId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return { ...docSnap.data(), id: docSnap.id } as Course;
    }
    return null;
};

/**
 * List all courses (admin use — no status filter).
 */
export const listAllCourses = async (limitCount: number = 100): Promise<Course[]> => {
    const q = query(
        collection(db, COURSES_COLLECTION),
        orderBy("createdAt", "desc"),
        limit(limitCount)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as Course[];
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
    const courseData = {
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
        isFree: data.isFree,
        price: data.price,
        modality: data.modality,
        salesMode: data.isFree ? "free_auto" : "whatsapp_manual",
        ...(data.providerWhatsApp ? { providerWhatsApp: data.providerWhatsApp } : {}),
        ...(data.meetingUrl ? { meetingUrl: data.meetingUrl } : {}),
        ...(data.address ? { address: data.address } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    };
    const docRef = await addDoc(collection(db, COURSES_COLLECTION), courseData);
    void analyticsTracker.courseCreated(docRef.id, data.title, {
        userId,
        userEmail: data.owner.email,
    });
    return docRef.id;
};

/**
 * Submit a populated draft course for final admin review.
 * Transitions status from "draft" (or "revision") to "pending_review".
 */
export const submitCourseForReview = async (courseId: string): Promise<void> => {
    const docRef = doc(db, COURSES_COLLECTION, courseId);
    await updateDoc(docRef, {
        status: "pending_review" as CourseStatus,
        adminComment: "",
        updatedAt: serverTimestamp(),
    });
    void analyticsTracker.courseSubmitted(courseId);
};

/**
 * Admin: update course status with optional comment.
 */
export const updateCourseStatus = async (
    courseId: string,
    status: CourseStatus,
    adminComment?: string
): Promise<void> => {
    const docRef = doc(db, COURSES_COLLECTION, courseId);
    const updateData: Record<string, unknown> = {
        status,
        updatedAt: serverTimestamp(),
    };
    if (adminComment !== undefined) {
        updateData.adminComment = adminComment;
    }
    await updateDoc(docRef, updateData);
    void analyticsTracker.courseStatusUpdated(courseId, status);
};

/**
 * Update course fields (used by course info editor).
 */
export const updateCourse = async (
    courseId: string,
    data: Partial<Pick<Course, "title" | "description" | "level" | "tags" | "coverImage" | "categories" | "modules" | "isFree" | "price" | "modality" | "meetingUrl" | "address" | "salesMode" | "providerWhatsApp">>
): Promise<void> => {
    const docRef = doc(db, COURSES_COLLECTION, courseId);
    const lessonCount = data.modules !== undefined ? countCourseLessons(data.modules) : undefined;
    await updateDoc(docRef, removeUndefined({
        ...data,
        ...(lessonCount !== undefined ? { lessonCount } : {}),
        updatedAt: serverTimestamp(),
    }));
};

/**
 * Delete a course and its enrollments subcollection.
 * Note: Firestore does not recursively delete subcollections from client SDK.
 * This deletes the course document only — orphaned enrollments will be ignored
 * since they are only accessed via course context.
 */
export const deleteCourse = async (courseId: string): Promise<void> => {
    const docRef = doc(db, COURSES_COLLECTION, courseId);
    await deleteDoc(docRef);
};

// --- Enrollment Services ---

export const getEnrollment = async (userId: string, courseId: string): Promise<Enrollment | null> => {
    const enrollmentId = `${userId}_${courseId}`;
    const docRef = doc(db, COURSES_COLLECTION, courseId, "enrollments", enrollmentId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Enrollment;
    }
    return null;
};

export const enrollCourse = async (userId: string, courseId: string): Promise<void> => {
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

    const enrollmentId = `${userId}_${courseId}`;
    const enrollmentData = {
        userId,
        courseId,
        progress: 0,
        lessonCount,
        status: enrollmentStatus,
        completed_lessons: [],
        requestedAt: serverTimestamp(),
        ...(enrollmentStatus === "approved" ? { approvedAt: serverTimestamp() } : {}),
        ...(course.providerWhatsApp ? { paymentContactPhone: course.providerWhatsApp } : {}),
        enrolledAt: serverTimestamp(),
        lastAccessedAt: serverTimestamp(),
    };

    await setDoc(doc(db, COURSES_COLLECTION, courseId, "enrollments", enrollmentId), enrollmentData);

    if (enrollmentStatus === "approved") {
        const courseRef = doc(db, COURSES_COLLECTION, courseId);
        await updateDoc(courseRef, {
            enrollmentCount: increment(1),
        });
    }
    void analyticsTracker.courseEnrolled(courseId, {
        userId,
    });
};

export const updateLessonProgress = async (
    userId: string,
    courseId: string,
    lessonId: string,
    totalLessons: number
): Promise<void> => {
    const enrollmentId = `${userId}_${courseId}`;
    const enrollmentRef = doc(db, COURSES_COLLECTION, courseId, "enrollments", enrollmentId);
    const enrollmentSnap = await getDoc(enrollmentRef);

    if (!enrollmentSnap.exists()) return;

    const data = enrollmentSnap.data() as Enrollment;
    if (data.status !== "approved") return;
    const completedLessons = data.completed_lessons || [];

    if (!completedLessons.includes(lessonId)) {
        const newCompleted = [...completedLessons, lessonId];
        const newProgress = Math.round((newCompleted.length / totalLessons) * 100);

        await updateDoc(enrollmentRef, {
            completed_lessons: arrayUnion(lessonId),
            progress: newProgress,
            lastAccessedAt: serverTimestamp(),
        });
        void analyticsTracker.lessonCompleted(courseId, lessonId, { userId });
    } else {
        await updateDoc(enrollmentRef, {
            lastAccessedAt: serverTimestamp(),
        });
    }
};

export const getUserEnrollments = async (userId: string): Promise<Enrollment[]> => {
    // Use collectionGroup query instead of N+1 approach (iterating all courses)
    const q = query(
        collectionGroup(db, "enrollments"),
        where("userId", "==", userId),
        limit(100)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
    })) as Enrollment[];
};

export const getCourseEnrollments = async (courseId: string): Promise<Enrollment[]> => {
    const q = query(
        collection(db, COURSES_COLLECTION, courseId, "enrollments"),
        orderBy("enrolledAt", "desc"),
        limit(200)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
    })) as Enrollment[];
};

export const approveEnrollment = async (courseId: string, enrollmentId: string): Promise<void> => {
    const enrollmentRef = doc(db, COURSES_COLLECTION, courseId, "enrollments", enrollmentId);
    await updateDoc(enrollmentRef, {
        status: "approved",
        approvedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });

    const courseRef = doc(db, COURSES_COLLECTION, courseId);
    await updateDoc(courseRef, {
        enrollmentCount: increment(1),
    });
};

export const rejectEnrollment = async (courseId: string, enrollmentId: string): Promise<void> => {
    const enrollmentRef = doc(db, COURSES_COLLECTION, courseId, "enrollments", enrollmentId);
    await updateDoc(enrollmentRef, {
        status: "rejected",
        rejectedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
};

// --- Count Services ---

export const getApprovedCourseCount = async (): Promise<number> => {
    const q = query(
        collection(db, COURSES_COLLECTION),
        where("status", "==", "approved")
    );
    const snapshot = await getCountFromServer(q);
    return snapshot.data().count;
};
