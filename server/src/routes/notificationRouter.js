import express from "express";
import protect from "../middleware/auth.middleware.js";
import { clearAllNotifications, clearConversationNotifications, deleteNotification, getNotifications, getUnreadCount, markAllNotificationAsRead, markNotificationAsRead, subscribeToPushNotifications, unSubscribeFromPushNotifications } from "../controllers/notification.Controller.js";

const router = express.Router();

router.get("/",protect,getNotifications);
router.get("/unread-count",protect,getUnreadCount);
router.patch("/read-all",protect,markAllNotificationAsRead);
router.patch("/:notificationId/read",protect,markNotificationAsRead);
router.delete("/clear-all",protect,clearAllNotifications);
router.delete("/conversation/:conversationId",protect,clearConversationNotifications);
router.post("/subscribe",protect,subscribeToPushNotifications);
router.delete("/unsubscribe",protect,unSubscribeFromPushNotifications);
router.delete("/:notificationId",protect,deleteNotification);

export default router;