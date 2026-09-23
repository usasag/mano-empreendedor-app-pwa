import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import {
    createSupportTicket,
    listTicketsByRequester,
    listTicketsForAdmin,
    getTicketById,
    listMessagesByTicket,
    addTicketMessage,
    updateTicketStatus,
    type CreateTicketInput,
    type CreateTicketMessageInput,
} from "./services";
import { requireUser, requireAdmin } from "@/lib/auth/server";
import { dispatchNotification } from "@/features/notifications/dispatch";
import { notifyUsersInApp } from "@/features/notifications/notify";

const find = vi.fn();
const findOne = vi.fn();
const insertOne = vi.fn();
const updateOne = vi.fn();
const deleteOne = vi.fn();

vi.mock("@/lib/mongodb", () => ({
    mongoDb: {
        collection: () => ({ find, findOne, insertOne, updateOne, deleteOne, count: vi.fn(), updateMany: vi.fn() }),
    },
}));

vi.mock("@/lib/auth/server", () => ({
    requireUser: vi.fn(async () => ({ uid: "user-123", role: "membro" })),
    requireAdmin: vi.fn(async () => ({ uid: "admin", role: "administrador" })),
}));

vi.mock("@/features/notifications/dispatch", () => ({
    dispatchNotification: vi.fn(async () => {}),
}));

vi.mock("@/features/notifications/notify", () => ({
    notifyUsersInApp: vi.fn(async () => {}),
}));

vi.mock("@/lib/logger", () => ({
    createLogger: () => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn(), audit: vi.fn() }),
}));

const mockRequireUser = vi.mocked(requireUser) as unknown as Mock;
const mockRequireAdmin = vi.mocked(requireAdmin) as unknown as Mock;
const mockDispatch = vi.mocked(dispatchNotification) as unknown as Mock;
const mockNotifyInApp = vi.mocked(notifyUsersInApp) as unknown as Mock;

const ticketInput: CreateTicketInput = {
    title: "Problema no pagamento",
    description: "Não consigo finalizar a compra.",
    category: "financeiro",
    priority: "alta",
    context: "geral",
    requesterId: "user-123",
    requesterName: "Maria",
    requesterEmail: "maria@example.com",
    requesterRole: "membro",
};

describe("Tickets Services", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockRequireUser.mockResolvedValue({ uid: "user-123", role: "membro" });
        mockRequireAdmin.mockResolvedValue({ uid: "admin", role: "administrador" });
        find.mockResolvedValue([]);
        findOne.mockResolvedValue(null);
        insertOne.mockResolvedValue("");
        updateOne.mockResolvedValue({ matchedCount: 1, modifiedCount: 1 });
    });

    describe("createSupportTicket", () => {
        it("rejects when the requester is not the caller", async () => {
            mockRequireUser.mockResolvedValueOnce({ uid: "someone-else", role: "membro" });
            await expect(createSupportTicket(ticketInput)).rejects.toThrow("FORBIDDEN");
            expect(insertOne).not.toHaveBeenCalled();
            expect(notifyUsersInApp).not.toHaveBeenCalled();
        });

        it("inserts a ticket + initial message with ISO timestamps and _id", async () => {
            find.mockResolvedValue([{ _id: "admin-1" }]);
            const id = await createSupportTicket(ticketInput);

            expect(insertOne).toHaveBeenCalledTimes(2);
            const ticketDoc = (insertOne as Mock).mock.calls[0][0];
            expect(ticketDoc._id).toBe(id);
            expect(ticketDoc.status).toBe("aberto");
            expect(typeof ticketDoc.createdAt).toBe("string");
            expect(ticketDoc.createdAt).toBe(ticketDoc.updatedAt);

            const messageDoc = (insertOne as Mock).mock.calls[1][0];
            expect(messageDoc.ticketId).toBe(id);
            expect(messageDoc.authorType).toBe("solicitante");
            expect(messageDoc.message).toBe(ticketInput.description);
            expect(typeof messageDoc.createdAt).toBe("string");
        });

        it("notifies admins with ticket_created AND the initial solicitante message", async () => {
            // Called twice: once for ticket_created, once inside notifyNewMessage.
            find.mockResolvedValue([{ _id: "admin-1" }, { _id: "admin-2" }]);
            const id = await createSupportTicket(ticketInput);

            expect(notifyUsersInApp).toHaveBeenCalledTimes(2);

            const [createdIds, createdPayload] = mockNotifyInApp.mock.calls[0];
            expect(createdIds).toEqual(["admin-1", "admin-2"]);
            expect(createdPayload.type).toBe("ticket_created");
            expect(createdPayload.link).toBe("/admin");
            expect(createdPayload.dedupeKey).toBe(`ticket:${id}:created`);
            expect(createdPayload.metadata).toEqual({ ticketId: id, requesterName: "Maria" });
            expect(createdPayload.titleEn).toBeTruthy();
            expect(createdPayload.messageEn).toBeTruthy();

            const [msgIds, msgPayload] = mockNotifyInApp.mock.calls[1];
            expect(msgIds).toEqual(["admin-1", "admin-2"]);
            expect(msgPayload.type).toBe("ticket_message");
            expect(msgPayload.link).toBe("/admin");
            expect(msgPayload.dedupeKey).toMatch(new RegExp(`^ticket:${id}:message:`));

            // The initial solicitante message never notifies the requester.
            expect(dispatchNotification).not.toHaveBeenCalled();
        });

        it("still creates the ticket if notification dispatch fails", async () => {
            find.mockRejectedValue(new Error("mongo down"));
            const id = await createSupportTicket(ticketInput);
            expect(id).toBeTruthy();
            expect(insertOne).toHaveBeenCalledTimes(2);
        });
    });

    describe("listTicketsByRequester (self or admin)", () => {
        it("rejects a caller reading someone else's tickets", async () => {
            mockRequireUser.mockResolvedValueOnce({ uid: "other", role: "membro" });
            await expect(listTicketsByRequester("user-123")).rejects.toThrow("FORBIDDEN");
            expect(find).not.toHaveBeenCalled();
        });

        it("returns own tickets mapped _id -> id", async () => {
            find.mockResolvedValueOnce([{ _id: "t1", requesterId: "user-123" }]);
            const result = await listTicketsByRequester("user-123");
            expect(result[0].id).toBe("t1");
            expect((result[0] as unknown as Record<string, unknown>)._id).toBeUndefined();
            const [filter] = (find as Mock).mock.calls[0];
            expect(filter).toEqual({ requesterId: "user-123" });
        });

        it("lets an admin read another user's tickets", async () => {
            mockRequireUser.mockResolvedValueOnce({ uid: "admin", role: "administrador" });
            find.mockResolvedValueOnce([]);
            await expect(listTicketsByRequester("user-123")).resolves.toEqual([]);
            expect(find).toHaveBeenCalledTimes(1);
        });
    });

    describe("listTicketsForAdmin (admin-only)", () => {
        it("rejects when requireAdmin throws", async () => {
            mockRequireAdmin.mockRejectedValueOnce(new Error("FORBIDDEN"));
            await expect(listTicketsForAdmin()).rejects.toThrow("FORBIDDEN");
            expect(find).not.toHaveBeenCalled();
        });

        it("builds status/category filters", async () => {
            find.mockResolvedValueOnce([]);
            await listTicketsForAdmin({ status: "aberto", category: "tecnico" });
            const [filter] = (find as Mock).mock.calls[0];
            expect(filter).toEqual({ status: "aberto", category: "tecnico" });
        });

        it("omits empty filters", async () => {
            find.mockResolvedValueOnce([]);
            await listTicketsForAdmin({ status: "", category: "" });
            const [filter] = (find as Mock).mock.calls[0];
            expect(filter).toEqual({});
        });
    });

    describe("getTicketById (self or admin)", () => {
        it("returns null when not found", async () => {
            findOne.mockResolvedValueOnce(null);
            expect(await getTicketById("nope")).toBeNull();
        });

        it("rejects when a non-owner non-admin reads it", async () => {
            mockRequireUser.mockResolvedValueOnce({ uid: "other", role: "membro" });
            findOne.mockResolvedValueOnce({ _id: "t1", requesterId: "user-123" });
            await expect(getTicketById("t1")).rejects.toThrow("FORBIDDEN");
        });

        it("returns the mapped ticket for its owner", async () => {
            findOne.mockResolvedValueOnce({ _id: "t1", requesterId: "user-123" });
            expect((await getTicketById("t1"))?.id).toBe("t1");
        });
    });

    describe("listMessagesByTicket (self or admin)", () => {
        it("returns [] when the ticket is missing", async () => {
            findOne.mockResolvedValueOnce(null);
            expect(await listMessagesByTicket("t1")).toEqual([]);
        });

        it("rejects a non-owner non-admin", async () => {
            mockRequireUser.mockResolvedValueOnce({ uid: "other", role: "membro" });
            findOne.mockResolvedValueOnce({ _id: "t1", requesterId: "user-123" });
            await expect(listMessagesByTicket("t1")).rejects.toThrow("FORBIDDEN");
        });

        it("returns mapped messages for the owner", async () => {
            findOne.mockResolvedValueOnce({ _id: "t1", requesterId: "user-123" });
            find.mockResolvedValueOnce([{ _id: "m1", ticketId: "t1" }]);
            const result = await listMessagesByTicket("t1");
            expect(result[0].id).toBe("m1");
        });
    });

    describe("addTicketMessage", () => {
        it("rejects when the author is not the caller and not admin", async () => {
            mockRequireUser.mockResolvedValueOnce({ uid: "other", role: "membro" });
            await expect(
                addTicketMessage({
                    ticketId: "t1",
                    authorId: "user-123",
                    authorName: "Maria",
                    authorType: "solicitante",
                    message: "oi",
                } as CreateTicketMessageInput)
            ).rejects.toThrow("FORBIDDEN");
            expect(insertOne).not.toHaveBeenCalled();
        });

        it("inserts the message, bumps the ticket, and notifies admins for a solicitante reply", async () => {
            findOne.mockResolvedValueOnce({ _id: "t1", requesterId: "user-123", title: "Meu chamado" });
            find.mockResolvedValueOnce([{ _id: "admin-1" }]);

            const id = await addTicketMessage({
                ticketId: "t1",
                authorId: "user-123",
                authorName: "Maria",
                authorType: "solicitante",
                message: "alguma novidade?",
            });

            expect(insertOne).toHaveBeenCalledTimes(1);
            const [filter, update] = (updateOne as Mock).mock.calls[0];
            expect(filter).toEqual({ _id: "t1" });
            expect(typeof update.$set.lastMessageAt).toBe("string");

            expect(notifyUsersInApp).toHaveBeenCalledTimes(1);
            const [ids, payload] = mockNotifyInApp.mock.calls[0];
            expect(ids).toEqual(["admin-1"]);
            expect(payload.type).toBe("ticket_message");
            expect(payload.link).toBe("/admin");
            expect(payload.dedupeKey).toBe(`ticket:t1:message:${id}`);
            expect(dispatchNotification).not.toHaveBeenCalled();
        });

        it("notifies the requester (dispatch) for an administracao reply", async () => {
            mockRequireUser.mockResolvedValueOnce({ uid: "admin", role: "administrador" });
            findOne.mockResolvedValueOnce({ _id: "t1", requesterId: "user-123", title: "Meu chamado" });

            const id = await addTicketMessage({
                ticketId: "t1",
                authorId: "admin",
                authorName: "Suporte",
                authorType: "administracao",
                message: "estamos verificando",
            });

            expect(dispatchNotification).toHaveBeenCalledTimes(1);
            const payload = mockDispatch.mock.calls[0][0];
            expect(payload.userId).toBe("user-123");
            expect(payload.type).toBe("ticket_message");
            expect(payload.link).toBe("/tickets");
            expect(payload.dedupeKey).toBe(`ticket:t1:message:${id}`);
            expect(notifyUsersInApp).not.toHaveBeenCalled();
        });

        it("does not fail the write when notification dispatch throws", async () => {
            findOne.mockRejectedValueOnce(new Error("mongo down"));
            const id = await addTicketMessage({
                ticketId: "t1",
                authorId: "user-123",
                authorName: "Maria",
                authorType: "solicitante",
                message: "oi",
            });
            expect(id).toBeTruthy();
            expect(insertOne).toHaveBeenCalledTimes(1);
        });
    });

    describe("updateTicketStatus (admin-only)", () => {
        it("rejects when requireAdmin throws", async () => {
            mockRequireAdmin.mockRejectedValueOnce(new Error("FORBIDDEN"));
            await expect(updateTicketStatus("t1", "resolvido")).rejects.toThrow("FORBIDDEN");
            expect(updateOne).not.toHaveBeenCalled();
        });

        it("sets resolvedAt for resolved and notifies the requester of the status change", async () => {
            findOne.mockResolvedValueOnce({ _id: "t1", requesterId: "user-123", status: "aberto", title: "Meu chamado" });

            await updateTicketStatus("t1", "resolvido", { uid: "admin", displayName: "Suporte" });

            const [, update] = (updateOne as Mock).mock.calls[0];
            expect(update.$set.status).toBe("resolvido");
            expect(typeof update.$set.resolvedAt).toBe("string");
            expect(update.$set.assignedAdminId).toBe("admin");

            expect(dispatchNotification).toHaveBeenCalledTimes(1);
            const payload = mockDispatch.mock.calls[0][0];
            expect(payload.userId).toBe("user-123");
            expect(payload.type).toBe("ticket_status_changed");
            expect(payload.link).toBe("/tickets");
            expect(payload.dedupeKey).toBe("ticket:t1:status:resolvido");
            expect(payload.metadata).toEqual({ ticketId: "t1", status: "resolvido" });
        });

        it("does not notify when the status is unchanged", async () => {
            findOne.mockResolvedValueOnce({ _id: "t1", requesterId: "user-123", status: "resolvido", title: "x" });
            await updateTicketStatus("t1", "resolvido", { uid: "admin" });
            expect(dispatchNotification).not.toHaveBeenCalled();
        });

        it("posts an auto-ack administracao message on em_analise and notifies the requester twice", async () => {
            findOne.mockResolvedValueOnce({ _id: "t1", requesterId: "user-123", status: "aberto", title: "Meu chamado" });

            await updateTicketStatus("t1", "em_analise", { uid: "admin", displayName: "Suporte" });

            // One message inserted (the auto-ack).
            expect(insertOne).toHaveBeenCalledTimes(1);
            const ackDoc = (insertOne as Mock).mock.calls[0][0];
            expect(ackDoc.authorType).toBe("administracao");
            expect(ackDoc.ticketId).toBe("t1");

            // Two dispatches to the requester: status_changed + the ack message.
            expect(dispatchNotification).toHaveBeenCalledTimes(2);
            const types = mockDispatch.mock.calls.map((c) => c[0].type);
            expect(types).toContain("ticket_status_changed");
            expect(types).toContain("ticket_message");
            mockDispatch.mock.calls.forEach((c) => expect(c[0].userId).toBe("user-123"));
            expect(update_setResolvedNull((updateOne as Mock).mock.calls[0][1])).toBe(true);
        });

        it("null resolvedAt for non-terminal status", async () => {
            findOne.mockResolvedValueOnce({ _id: "t1", requesterId: "user-123", status: "aberto", title: "x" });
            await updateTicketStatus("t1", "aguardando_usuario", { uid: "admin" });
            const [, update] = (updateOne as Mock).mock.calls[0];
            expect(update.$set.resolvedAt).toBeNull();
        });
    });
});

function update_setResolvedNull(update: { $set: Record<string, unknown> }): boolean {
    return update.$set.resolvedAt === null;
}
