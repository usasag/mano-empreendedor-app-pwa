import { AppLocale, MessageCatalog } from "../../types";

export const adminDashboardMessages: Record<AppLocale, MessageCatalog> = {
    "pt-BR": {
        dashboard: {
            title: "Painel Administrativo",
            subtitle: "Gerencie aprovações, conteúdo, suporte e comunidade da plataforma.",

            searchPlaceholder: "Buscar...",
            refresh: "Atualizar",
            navTitle: "Navegação do admin",

            // Revision comment modal
            commentModalTitle: "Solicitar Revisão — Comentário para o {recipient}",
            recipientSeller: "vendedor",
            recipientInstructor: "instrutor",
            commentPlaceholder: "Descreva o que precisa ser alterado ou melhorado...",
            cancel: "Cancelar",
            sendRevision: "Enviar Revisão",

            // Navigation tabs
            tabRegistrations: "Solicitações",
            tabReviews: "Revisões",
            tabStores: "Lojas",
            tabCourses: "Cursos",
            tabProducts: "Produtos",
            tabTickets: "Tickets",
            tabEvents: "Eventos",
            tabResources: "Recursos",
            tabTutorials: "Tutoriais",
            tabPlatforms: "Plataformas",
            tabMentorships: "Mentorias",
            tabRecentActivity: "Atividade Recente",
            tabUsers: "Usuários",

            // Status labels (stores & courses)
            status: {
                pending_registration: "Aguardando aprovação",
                draft: "Rascunho",
                pending_review: "Em Revisão",
                approved: "Aprovado",
                revision: "Revisão Solicitada",
                rejected: "Rejeitado",
            },
            productStatus: {
                pending: "Pendente",
                approved: "Aprovado",
                rejected: "Rejeitado",
            },

            // Role display labels
            roleSeller: "Vendedor",
            roleInstructor: "Instrutor",

            // Rejection modal item types
            itemTypeStore: "loja",
            itemTypeCourse: "curso",
            itemTypeProduct: "produto",

            // Mentor toggle states
            mentorActivated: "ativado",
            mentorDeactivated: "desativado",

            // Toasts
            errorLoadingData: "Erro ao carregar dados.",
            storeStatusUpdated: "Loja {status}.",
            errorUpdatingStore: "Erro ao atualizar status da loja.",
            courseStatusUpdated: "Curso {status}.",
            errorUpdatingCourse: "Erro ao atualizar status do curso.",
            productStatusUpdated: "Produto {status}.",
            errorUpdatingProduct: "Erro ao atualizar status do produto.",
            productRejected: "Produto rejeitado.",
            roleAddedToInterests: "{role} adicionado aos interesses do usuário.",
            userRoleUpdated: "Papel do usuário atualizado para {role}.",
            errorUpdatingUserRole: "Erro ao atualizar papel do usuário.",
            ticketStatusUpdated: "Status do ticket atualizado.",
            errorUpdatingTicket: "Erro ao atualizar ticket.",
            replySent: "Resposta enviada com sucesso.",
            errorSendingReply: "Erro ao enviar resposta do ticket.",
            eventCreated: "Evento criado com sucesso.",
            errorCreatingEvent: "Erro ao criar evento.",
            eventUpdated: "Evento atualizado com sucesso.",
            errorUpdatingEvent: "Erro ao atualizar evento.",
            eventDeleted: "Evento excluído com sucesso.",
            errorDeletingEvent: "Erro ao excluir evento.",
            errorLoadingRegistrations: "Erro ao carregar inscritos do evento.",
            resourceCreated: "Recurso criado com sucesso.",
            errorCreatingResource: "Erro ao criar recurso.",
            resourceUpdated: "Recurso atualizado com sucesso.",
            errorUpdatingResource: "Erro ao atualizar recurso.",
            resourceDeleted: "Recurso excluído com sucesso.",
            errorDeletingResource: "Erro ao excluir recurso.",
            tutorialCreated: "Tutorial criado com sucesso.",
            errorCreatingTutorial: "Erro ao criar tutorial.",
            tutorialUpdated: "Tutorial atualizado com sucesso.",
            errorUpdatingTutorial: "Erro ao atualizar tutorial.",
            tutorialDeleted: "Tutorial excluído com sucesso.",
            errorDeletingTutorial: "Erro ao excluir tutorial.",
            platformCreated: "Plataforma criada com sucesso.",
            errorCreatingPlatform: "Erro ao criar plataforma.",
            platformUpdated: "Plataforma atualizada com sucesso.",
            errorUpdatingPlatform: "Erro ao atualizar plataforma.",
            platformDeleted: "Plataforma excluída com sucesso.",
            errorDeletingPlatform: "Erro ao excluir plataforma.",
            mentorToggled: "Mentor {state} com sucesso.",
            errorUpdatingMentor: "Erro ao atualizar status do mentor.",
        },
    },
    "en-US": {
        dashboard: {
            title: "Admin Panel",
            subtitle: "Manage approvals, content, support, and the platform community.",

            searchPlaceholder: "Search...",
            refresh: "Refresh",
            navTitle: "Admin navigation",

            // Revision comment modal
            commentModalTitle: "Request Revision — Comment for the {recipient}",
            recipientSeller: "seller",
            recipientInstructor: "instructor",
            commentPlaceholder: "Describe what needs to be changed or improved...",
            cancel: "Cancel",
            sendRevision: "Send Revision",

            // Navigation tabs
            tabRegistrations: "Requests",
            tabReviews: "Reviews",
            tabStores: "Stores",
            tabCourses: "Courses",
            tabProducts: "Products",
            tabTickets: "Tickets",
            tabEvents: "Events",
            tabResources: "Resources",
            tabTutorials: "Tutorials",
            tabPlatforms: "Platforms",
            tabMentorships: "Mentorships",
            tabRecentActivity: "Recent Activity",
            tabUsers: "Users",

            // Status labels (stores & courses)
            status: {
                pending_registration: "Awaiting approval",
                draft: "Draft",
                pending_review: "Under Review",
                approved: "Approved",
                revision: "Revision Requested",
                rejected: "Rejected",
            },
            productStatus: {
                pending: "Pending",
                approved: "Approved",
                rejected: "Rejected",
            },

            // Role display labels
            roleSeller: "Seller",
            roleInstructor: "Instructor",

            // Rejection modal item types
            itemTypeStore: "store",
            itemTypeCourse: "course",
            itemTypeProduct: "product",

            // Mentor toggle states
            mentorActivated: "activated",
            mentorDeactivated: "deactivated",

            // Toasts
            errorLoadingData: "Error loading data.",
            storeStatusUpdated: "Store {status}.",
            errorUpdatingStore: "Error updating store status.",
            courseStatusUpdated: "Course {status}.",
            errorUpdatingCourse: "Error updating course status.",
            productStatusUpdated: "Product {status}.",
            errorUpdatingProduct: "Error updating product status.",
            productRejected: "Product rejected.",
            roleAddedToInterests: "{role} added to the user's interests.",
            userRoleUpdated: "User role updated to {role}.",
            errorUpdatingUserRole: "Error updating user role.",
            ticketStatusUpdated: "Ticket status updated.",
            errorUpdatingTicket: "Error updating ticket.",
            replySent: "Reply sent successfully.",
            errorSendingReply: "Error sending ticket reply.",
            eventCreated: "Event created successfully.",
            errorCreatingEvent: "Error creating event.",
            eventUpdated: "Event updated successfully.",
            errorUpdatingEvent: "Error updating event.",
            eventDeleted: "Event deleted successfully.",
            errorDeletingEvent: "Error deleting event.",
            errorLoadingRegistrations: "Error loading event registrations.",
            resourceCreated: "Resource created successfully.",
            errorCreatingResource: "Error creating resource.",
            resourceUpdated: "Resource updated successfully.",
            errorUpdatingResource: "Error updating resource.",
            resourceDeleted: "Resource deleted successfully.",
            errorDeletingResource: "Error deleting resource.",
            tutorialCreated: "Tutorial created successfully.",
            errorCreatingTutorial: "Error creating tutorial.",
            tutorialUpdated: "Tutorial updated successfully.",
            errorUpdatingTutorial: "Error updating tutorial.",
            tutorialDeleted: "Tutorial deleted successfully.",
            errorDeletingTutorial: "Error deleting tutorial.",
            platformCreated: "Platform created successfully.",
            errorCreatingPlatform: "Error creating platform.",
            platformUpdated: "Platform updated successfully.",
            errorUpdatingPlatform: "Error updating platform.",
            platformDeleted: "Platform deleted successfully.",
            errorDeletingPlatform: "Error deleting platform.",
            mentorToggled: "Mentor {state} successfully.",
            errorUpdatingMentor: "Error updating mentor status.",
        },
    },
};
