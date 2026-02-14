import { create } from "zustand";
import { Course, Enrollment } from "@/types/course";
import {
    listCourses,
    getCourse,
    getEnrollment,
    getUserEnrollments,
    enrollCourse,
    updateLessonProgress,
} from "./services";
import { createLogger } from "@/lib/logger";

const log = createLogger("learn.store");

interface LearnState {
    // Data
    courses: Course[];
    activeCourse: Course | null;
    userEnrollments: Enrollment[];

    // Loading States
    loadingCourses: boolean;
    loadingActiveCourse: boolean;
    loadingEnrollment: boolean;
    enrolling: boolean;

    // Actions
    fetchCourses: () => Promise<void>;
    fetchCourseDetails: (courseId: string) => Promise<void>;
    fetchUserEnrollments: (userId: string) => Promise<void>;
    enrollUser: (userId: string, courseId: string) => Promise<void>;
    completeLesson: (userId: string, courseId: string, lessonId: string) => Promise<void>;
}

export const useLearnStore = create<LearnState>((set, get) => ({
    courses: [],
    activeCourse: null,
    userEnrollments: [],
    loadingCourses: false,
    loadingActiveCourse: false,
    loadingEnrollment: false,
    enrolling: false,

    fetchCourses: async () => {
        set({ loadingCourses: true });
        try {
            const courses = await listCourses();
            set({ courses });
        } catch (error) {
            log.error("Failed to fetch courses:", error);
        } finally {
            set({ loadingCourses: false });
        }
    },

    fetchCourseDetails: async (courseId: string) => {
        set({ loadingActiveCourse: true });
        try {
            const course = await getCourse(courseId);
            set({ activeCourse: course });
        } catch (error) {
            log.error("Failed to fetch course details:", error);
        } finally {
            set({ loadingActiveCourse: false });
        }
    },

    fetchUserEnrollments: async (userId: string) => {
        set({ loadingEnrollment: true });
        try {
            const enrollments = await getUserEnrollments(userId);
            set({ userEnrollments: enrollments });
        } catch (error) {
            console.error("Failed to fetch enrollments:", error);
        } finally {
            set({ loadingEnrollment: false });
        }
    },

    enrollUser: async (userId: string, courseId: string) => {
        set({ enrolling: true });
        try {
            await enrollCourse(userId, courseId);
            // Refresh enrollments after enrolling
            await get().fetchUserEnrollments(userId);
            // Also refresh course to update count
            if (get().activeCourse?.id === courseId) {
                await get().fetchCourseDetails(courseId);
            }
        } catch (error) {
            console.error("Failed to enroll:", error);
            throw error;
        } finally {
            set({ enrolling: false });
        }
    },

    completeLesson: async (userId: string, courseId: string, lessonId: string) => {
        const activeCourse = get().activeCourse;
        if (!activeCourse) return;

        // Calculate total lessons
        const totalLessons = activeCourse.modules.reduce(
            (acc, curr) => acc + curr.lessons.length,
            0
        );

        try {
            await updateLessonProgress(userId, courseId, lessonId, totalLessons);
            // Refresh enrollments to show progress update
            await get().fetchUserEnrollments(userId);
        } catch (error) {
            console.error("Failed to complete lesson:", error);
        }
    },
}));
