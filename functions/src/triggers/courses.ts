import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { dispatchNotification } from "../helpers";
import { RESEND_API_KEY } from "../helpers/secrets";

export const onCourseWrite = onDocumentUpdated(
    { document: "courses/{courseId}", secrets: [RESEND_API_KEY] },
    async (event) => {
        try {
            const before = event.data?.before.data();
            const after = event.data?.after.data();

            if (!before || !after) return;

            const statusBefore = before.status;
            const statusAfter = after.status;

            if (statusBefore === statusAfter) return;

            const courseTitle = after.title || "Seu curso";
            const instructorId = after.owner?.uid || after.instructorId;
            if (!instructorId) return;

            if (statusAfter === "approved") {
                await dispatchNotification({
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
            } else if (statusAfter === "rejected") {
                const comment = after.adminComment ? `\n\nMotivo: ${after.adminComment}` : "";
                const commentEn = after.adminComment ? `\n\nReason: ${after.adminComment}` : "";
                await dispatchNotification({
                    userId: instructorId,
                    type: "course_rejected",
                    title: "Curso rejeitado pela administração",
                    message: `Seu curso "${courseTitle}" foi rejeitado após análise da administração.${comment}`,
                    titleEn: "Course rejected by administration",
                    messageEn: `Your course "${courseTitle}" was rejected after administration review.${commentEn}`,
                    link: `/my-courses`,
                    metadata: { courseId: event.params.courseId, courseTitle },
                    dedupeKey: `course:${event.params.courseId}:rejected:${statusBefore || "unknown"}`,
                });
            }
        } catch (error) {
            console.error(`onCourseWrite failed for course ${event.params.courseId}:`, error);
        }
    }
);
