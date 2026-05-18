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
exports.onReviewCreated = exports.onUserUpdated = exports.onResourceCreated = exports.onEventCreated = exports.onTicketMessageCreated = exports.onTicketUpdated = exports.onTicketCreated = exports.onMentorshipRequestUpdated = exports.onMentorshipRequestCreated = exports.onEnrollmentUpdated = exports.onEnrollmentCreated = exports.onCourseWrite = exports.onProductWrite = exports.onStoreWrite = void 0;
const admin = __importStar(require("firebase-admin"));
admin.initializeApp();
// Store triggers
var stores_1 = require("./triggers/stores");
Object.defineProperty(exports, "onStoreWrite", { enumerable: true, get: function () { return stores_1.onStoreWrite; } });
var products_1 = require("./triggers/products");
Object.defineProperty(exports, "onProductWrite", { enumerable: true, get: function () { return products_1.onProductWrite; } });
// Course triggers
var courses_1 = require("./triggers/courses");
Object.defineProperty(exports, "onCourseWrite", { enumerable: true, get: function () { return courses_1.onCourseWrite; } });
var enrollments_1 = require("./triggers/enrollments");
Object.defineProperty(exports, "onEnrollmentCreated", { enumerable: true, get: function () { return enrollments_1.onEnrollmentCreated; } });
Object.defineProperty(exports, "onEnrollmentUpdated", { enumerable: true, get: function () { return enrollments_1.onEnrollmentUpdated; } });
// Mentorship triggers
var mentorship_1 = require("./triggers/mentorship");
Object.defineProperty(exports, "onMentorshipRequestCreated", { enumerable: true, get: function () { return mentorship_1.onMentorshipRequestCreated; } });
Object.defineProperty(exports, "onMentorshipRequestUpdated", { enumerable: true, get: function () { return mentorship_1.onMentorshipRequestUpdated; } });
// Ticket triggers
var tickets_1 = require("./triggers/tickets");
Object.defineProperty(exports, "onTicketCreated", { enumerable: true, get: function () { return tickets_1.onTicketCreated; } });
Object.defineProperty(exports, "onTicketUpdated", { enumerable: true, get: function () { return tickets_1.onTicketUpdated; } });
Object.defineProperty(exports, "onTicketMessageCreated", { enumerable: true, get: function () { return tickets_1.onTicketMessageCreated; } });
// Event triggers
var events_1 = require("./triggers/events");
Object.defineProperty(exports, "onEventCreated", { enumerable: true, get: function () { return events_1.onEventCreated; } });
// Resource triggers
var resources_1 = require("./triggers/resources");
Object.defineProperty(exports, "onResourceCreated", { enumerable: true, get: function () { return resources_1.onResourceCreated; } });
// User triggers
var users_1 = require("./triggers/users");
Object.defineProperty(exports, "onUserUpdated", { enumerable: true, get: function () { return users_1.onUserUpdated; } });
// Review triggers
var reviews_1 = require("./triggers/reviews");
Object.defineProperty(exports, "onReviewCreated", { enumerable: true, get: function () { return reviews_1.onReviewCreated; } });
