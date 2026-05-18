"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.onEnrollmentUpdated = exports.onEnrollmentCreated = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const helpers_1 = require("../helpers");
const secrets_1 = require("../helpers/secrets");
const admin = __importStar(require("firebase-admin"));
const db = admin.firestore();
exports.onEnrollmentCreated = (0, firestore_1.onDocumentCreated)({ document: "courses/{courseId}/enrollments/{enrollmentId}", secrets: [secrets_1.RESEND_API_KEY] }, async (event) => {
    try {
        const data = event.data?.data();
        if (!data)
            return;
        const courseId = event.params.courseId;
        const studentName = data.userName || "Um aluno";
        const status = data.status;
        if (status !== "pending_payment")
            return;
        const courseDoc = await db.collection("courses").doc(courseId).get();
        if (!courseDoc.exists)
            return;
        const courseData = courseDoc.data();
        const instructorId = courseData?.owner?.uid || courseData?.instructorId;
        const courseTitle = courseData?.title || "curso";
        if (!instructorId)
            return;
        await (0, helpers_1.dispatchNotification)({
            userId: instructorId,
            type: "enrollment_created",
            title: "Nova solicitação de matrícula",
            message: `${studentName} solicitou matrícula no curso "${courseTitle}". Aprove ou rejeite a solicitação.`,
            titleEn: "New enrollment request",
            messageEn: `${studentName} requested enrollment in the course "${courseTitle}". Approve or reject the request.`,
            link: `/my-courses/${courseId}`,
            metadata: { courseId, enrollmentId: event.params.enrollmentId, courseTitle },
            dedupeKey: `enrollment:${event.params.enrollmentId}:created`,
        });
    }
    catch (error) {
        console.error(`onEnrollmentCreated failed for course ${event.params.courseId}, enrollment ${event.params.enrollmentId}:`, error);
    }
});
exports.onEnrollmentUpdated = (0, firestore_1.onDocumentUpdated)({ document: "courses/{courseId}/enrollments/{enrollmentId}", secrets: [secrets_1.RESEND_API_KEY] }, async (event) => {
    try {
        const before = event.data?.before.data();
        const after = event.data?.after.data();
        if (!before || !after)
            return;
        const statusBefore = before.status;
        const statusAfter = after.status;
        if (statusBefore === statusAfter)
            return;
        if (statusAfter !== "approved" && statusAfter !== "rejected")
            return;
        const courseId = event.params.courseId;
        const enrollmentId = event.params.enrollmentId;
        const userId = after.userId || enrollmentId.split("_")[0];
        if (!userId)
            return;
        const courseDoc = await db.collection("courses").doc(courseId).get();
        const courseTitle = courseDoc.exists ? courseDoc.data()?.title || "curso" : "curso";
        if (statusAfter === "approved") {
            await (0, helpers_1.dispatchNotification)({
                userId,
                type: "enrollment_approved",
                title: "Matrícula aprovada!",
                message: `Sua matrícula no curso "${courseTitle}" foi aprovada. Você já pode acessar o conteúdo.`,
                titleEn: "Enrollment approved!",
                messageEn: `Your enrollment in the course "${courseTitle}" was approved. You can now access the content.`,
                link: `/learn/${courseId}`,
                metadata: { courseId, courseTitle },
                dedupeKey: `enrollment:${enrollmentId}:approved`,
            });
        }
        else if (statusAfter === "rejected") {
            await (0, helpers_1.dispatchNotification)({
                userId,
                type: "enrollment_rejected",
                title: "Matrícula rejeitada",
                message: `Sua solicitação de matrícula no curso "${courseTitle}" foi rejeitada.`,
                titleEn: "Enrollment rejected",
                messageEn: `Your enrollment request for the course "${courseTitle}" was rejected.`,
                link: `/learn/${courseId}`,
                metadata: { courseId, courseTitle },
                dedupeKey: `enrollment:${enrollmentId}:rejected`,
            });
        }
    }
    catch (error) {
        console.error(`onEnrollmentUpdated failed for course ${event.params.courseId}, enrollment ${event.params.enrollmentId}:`, error);
    }
});
