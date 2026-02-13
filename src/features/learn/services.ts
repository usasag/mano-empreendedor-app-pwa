import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    where,
    orderBy,
    setDoc,
    updateDoc,
    serverTimestamp,
    increment,
    arrayUnion,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Course, Enrollment, CourseModule, Lesson } from "@/types/course";

const COURSES_COLLECTION = "courses";

// --- Course Services ---

export const listCourses = async (): Promise<Course[]> => {
    const q = query(
        collection(db, COURSES_COLLECTION),
        where("status", "==", "approved"),
        orderBy("createdAt", "desc")
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as Course[];
};

export const getCourse = async (courseId: string): Promise<Course | null> => {
    const docRef = doc(db, COURSES_COLLECTION, courseId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Course;
    }
    return null;
};

export const getCourseModules = async (courseId: string): Promise<CourseModule[]> => {
    const q = query(
        collection(db, COURSES_COLLECTION, courseId, "modules"),
        orderBy("order", "asc")
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as CourseModule[];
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
    const enrollmentId = `${userId}_${courseId}`;
    const enrollmentData: Omit<Enrollment, "id"> = {
        userId,
        courseId,
        progress: 0,
        completed_lessons: [],
        enrolledAt: new Date(),
        lastAccessedAt: new Date(),
    };

    await setDoc(doc(db, COURSES_COLLECTION, courseId, "enrollments", enrollmentId), enrollmentData);

    const courseRef = doc(db, COURSES_COLLECTION, courseId);
    await updateDoc(courseRef, {
        enrollmentCount: increment(1),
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
    const completedLessons = data.completed_lessons || [];

    if (!completedLessons.includes(lessonId)) {
        const newCompleted = [...completedLessons, lessonId];
        const newProgress = Math.round((newCompleted.length / totalLessons) * 100);

        await updateDoc(enrollmentRef, {
            completed_lessons: arrayUnion(lessonId),
            progress: newProgress,
            lastAccessedAt: serverTimestamp(),
        });
    } else {
        await updateDoc(enrollmentRef, {
            lastAccessedAt: serverTimestamp(),
        });
    }
};

export const getUserEnrollments = async (userId: string): Promise<Enrollment[]> => {
    const coursesSnap = await getDocs(collection(db, COURSES_COLLECTION));
    const enrollments: Enrollment[] = [];

    for (const courseDoc of coursesSnap.docs) {
        const enrollmentId = `${userId}_${courseDoc.id}`;
        const docRef = doc(db, COURSES_COLLECTION, courseDoc.id, "enrollments", enrollmentId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            enrollments.push({ id: docSnap.id, ...docSnap.data() } as Enrollment);
        }
    }

    return enrollments;
};
