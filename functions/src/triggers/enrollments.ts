import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { dispatchNotification } from "../helpers";
import { RESEND_API_KEY } from "../helpers/secrets";
import * as admin from "firebase-admin";

const db = admin.firestore();

export const onEnrollmentCreated = onDocumentCreated(
    { document: "courses/{courseId}/enrollments/{enrollmentId}", secrets: [RESEND_API_KEY] },
    async (event) => {
        const data = event.data?.data();
        if (!data) return;

        const courseId = event.params.courseId;
        const studentName = data.userName || "Um aluno";
        const status = data.status;

        if (status !== "pending_payment") return;

        const courseDoc = await db.collection("courses").doc(courseId).get();
        if (!courseDoc.exists) return;

        const courseData = courseDoc.data();
        const instructorId = courseData?.owner?.uid || courseData?.instructorId;
        const courseTitle = courseData?.title || "curso";

        if (!instructorId) return;

        await dispatchNotification({
            userId: instructorId,
            type: "enrollment_created",
            title: "Nova solicitação de matrícula",
            message: `${studentName} solicitou matrícula no curso "${courseTitle}". Aprove ou rejeite a solicitação.`,
            link: `/my-courses/${courseId}`,
            metadata: { courseId, enrollmentId: event.params.enrollmentId, courseTitle },
            dedupeKey: `enrollment:${event.params.enrollmentId}:created`,
        });
    }
);

export const onEnrollmentUpdated = onDocumentUpdated(
    { document: "courses/{courseId}/enrollments/{enrollmentId}", secrets: [RESEND_API_KEY] },
    async (event) => {
        const before = event.data?.before.data();
        const after = event.data?.after.data();

        if (!before || !after) return;

        const statusBefore = before.status;
        const statusAfter = after.status;

        if (statusBefore === statusAfter) return;
        if (statusAfter !== "approved" && statusAfter !== "rejected") return;

        const courseId = event.params.courseId;
        const enrollmentId = event.params.enrollmentId;
        const userId = after.userId || enrollmentId.split("_")[0];
        if (!userId) return;

        const courseDoc = await db.collection("courses").doc(courseId).get();
        const courseTitle = courseDoc.exists ? courseDoc.data()?.title || "curso" : "curso";

        if (statusAfter === "approved") {
            await dispatchNotification({
                userId,
                type: "enrollment_approved",
                title: "Matrícula aprovada!",
                message: `Sua matrícula no curso "${courseTitle}" foi aprovada. Você já pode acessar o conteúdo.`,
                link: `/learn/${courseId}`,
                metadata: { courseId, courseTitle },
                dedupeKey: `enrollment:${enrollmentId}:approved`,
            });
        } else if (statusAfter === "rejected") {
            await dispatchNotification({
                userId,
                type: "enrollment_rejected",
                title: "Matrícula rejeitada",
                message: `Sua solicitação de matrícula no curso "${courseTitle}" foi rejeitada.`,
                link: `/learn/${courseId}`,
                metadata: { courseId, courseTitle },
                dedupeKey: `enrollment:${enrollmentId}:rejected`,
            });
        }
    }
);
