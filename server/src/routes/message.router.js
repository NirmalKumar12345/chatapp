import express from 'express';
import { chatUpload } from "../middleware/upload.middleware.js";
import protect from '../middleware/auth.middleware.js';
import validateChatConversation from '../middleware/validateChatConversation.js';
import validateAttachment from '../middleware/validateAttachment.js';
import { sendMessage ,getMessages, markMessagesAsRead, editMessage,deleteMessage,sendAttachmentMessage, searchMessages} from '../controllers/message.Controller.js';
 const router = express.Router();

 router.post("/",protect,sendMessage);
 router.get("/search",protect,searchMessages);
 router.get('/:conversationId',protect,getMessages);
 router.patch('/:conversationId/read',protect,markMessagesAsRead);
 router.patch('/:messageId',protect,editMessage);
 router.delete('/:messageId',protect,deleteMessage);
 router.post(
  "/attachment",
  protect,
  validateChatConversation,
  chatUpload.single("attachment"),
  validateAttachment,
  sendAttachmentMessage
);

 export default router;