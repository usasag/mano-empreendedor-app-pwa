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
import { Course, Enrollment, Lesson } from "@/types/course";

const COURSES_COLLECTION = "courses";
const ENROLLMENTS_COLLECTION = "enrollments";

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

// --- Enrollment Services ---

export const getEnrollment = async (userId: string, courseId: string): Promise<Enrollment | null> => {
    // Composite key for easy lookup: userId_courseId
    const enrollmentId = `${userId}_${courseId}`;
    const docRef = doc(db, ENROLLMENTS_COLLECTION, enrollmentId);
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
        enrolledAt: new Date(), // Firestore converts JS Date to Timestamp
        lastAccessedAt: new Date(),
    };

    await setDoc(doc(db, ENROLLMENTS_COLLECTION, enrollmentId), enrollmentData);

    // Increment enrollment count on the course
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
    const enrollmentRef = doc(db, ENROLLMENTS_COLLECTION, enrollmentId);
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
        // Just update last accessed
        await updateDoc(enrollmentRef, {
            lastAccessedAt: serverTimestamp(),
        });
    }
};

export const getUserEnrollments = async (userId: string): Promise<Enrollment[]> => {
    const q = query(
        collection(db, ENROLLMENTS_COLLECTION),
        where("userId", "==", userId)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as Enrollment[];
};
