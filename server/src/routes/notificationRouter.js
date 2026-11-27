import express from "express";
import protect from "../middleware/auth.middleware.js";
import { getNotifications, getUnreadCount, markAllNotificationAsRead, markNotificationAsRead } from "../controllers/notification.Controller.js";

const router = express.Router();

router.get("/",protect,getNotifications);
router.get("/unread-count",protect,getUnreadCount);
router.patch("/read-all",protect,markAllNotificationAsRead);
router.patch("/:notificationId/read",protect,markNotificationAsRead);

export default router;