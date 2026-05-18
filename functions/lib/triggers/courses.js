"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onCourseWrite = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const helpers_1 = require("../helpers");
const secrets_1 = require("../helpers/secrets");
exports.onCourseWrite = (0, firestore_1.onDocumentUpdated)({ document: "courses/{courseId}", secrets: [secrets_1.RESEND_API_KEY] }, async (event) => {
    try {
        const before = event.data?.before.data();
        const after = event.data?.after.data();
        if (!before || !after)
            return;
        const statusBefore = before.status;
        const statusAfter = after.status;
        if (statusBefore === statusAfter)
            return;
        const courseTitle = after.title || "Seu curso";
        const instructorId = after.owner?.uid || after.instructorId;
        if (!instructorId)
            return;
        if (statusAfter === "approved") {
            await (0, helpers_1.dispatchNotification)({
                userId: instructorId,
                type: "course_approved",
                title: "Curso aprovado!",
                message: `Seu curso "${courseTitle}" foi aprovado e já está disponível para matrículas.`,
                titleEn: "Course approved!",
                messageEn: `Your course "${courseTitle}" was approved and is now available for enrollments.`,
                link: `/learn/${event.params.courseId}`,
                metadata: { courseId: event.params.courseId, courseTitle },
                dedupeKey: `course:${event.params.courseId}:approved`,
            });
        }
        else if (statusAfter === "rejected") {
            const comment = after.adminComment ? ` Motivo: ${after.adminComment}` : "";
            const commentEn = after.adminComment ? ` Reason: ${after.adminComment}` : "";
            await (0, helpers_1.dispatchNotification)({
                userId: instructorId,
                type: "course_rejected",
                title: "Curso rejeitado",
                message: `Seu curso "${courseTitle}" foi rejeitado.${comment}`,
                titleEn: "Course rejected",
                messageEn: `Your course "${courseTitle}" was rejected.${commentEn}`,
                link: `/my-courses`,
                metadata: { courseId: event.params.courseId, courseTitle },
                dedupeKey: `course:${event.params.courseId}:rejected:${statusBefore || "unknown"}`,
            });
        }
    }
    catch (error) {
        console.error(`onCourseWrite failed for course ${event.params.courseId}:`, error);
    }
});
