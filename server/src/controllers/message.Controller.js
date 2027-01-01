import path from "node:path";
import crypto from "node:crypto";
import mongoose from "mongoose";
import Conversation from "../models/conversation.js";
import Message from "../models/message.js";
import { getReceiverSocketId } from "../socket/socket.js";
import { io } from "../server.js";
import cloudinary from "../config/cloudinary.js";
import { sendPushNotificationToUser } from "../utils/sendPushNotification.js";
import Notification from "../models/notification.js";

export const sendMessage = async (req,res,next)=>{
    try{const senderId = req.user._id;
    const {conversationId,receiverId,text,replyTo}=req.body;
    const conversation = await Conversation.findById(conversationId);
    const isParticipant = conversation.participants.some(
        (participant)=>
            participant.toString()===senderId.toString()
    );
    const isReciverParticipant = conversation.participants.some(
        (participant)=>
            participant.toString()===receiverId?.toString()
    )
    if (!isParticipant || !isReciverParticipant){
        return res.status(403).json({
            success: false,
            message: "Unauthorized conversation access"
        })
    }
    if (senderId.toString()===receiverId.toString()){
        return res.status(400).json({
            success: false,
            message: "you cannot send message yourself"
        })
    }
    if(!conversation){
        return res.status(404).json({
            success: false,
            message: "Coversation not found"
        })
    }
    const message = await Message.create({
        conversation: conversationId,
        sender: senderId,
        receiver: receiverId,
        text,
        replyTo: replyTo || null
    });
    //update conversation
    conversation.lastMessage= text;
    conversation.lastMessageAt = new Date();
    await conversation.save();
    await message.populate([
  {
    path: "sender",
    select: "name profilePic",
  },
  {
    path: "replyTo",
    populate: {
      path: "sender",
      select: "name profilePic",
    },
  },
]);
try {
    const notification = await Notification.create({
        recipient: receiverId,
        sender: senderId,
        conversation: conversationId,
        message: message._id,
        type: 'new_message',
        title: `${message.sender.name} send you a message`,
        body: text
    });
    await notification.populate([
        {
            path: "sender",
            select: "name profilePic"
        },
        {
            path: "conversation"
        },
        {
            path: "message",
            select: "text createdAt"
        }
    ])
    // 7. Send real-time notification if receiver is online
    const receiverSocketId = getReceiverSocketId(receiverId.toString());
    if(receiverSocketId){
        io.to(receiverSocketId).emit(
            "newNotification",
            notification
        )
    }
    if(!receiverSocketId){
        await sendPushNotificationToUser(receiverId,{
            title: notification.title,
            body: notification.body,
            notificationId: notification._id.toString(),
            conversationId: conversationId.toString(),
            url: '/chat'
        })
    }
}catch(notificationError){
    console.error('Notification creation error:',notificationError)
}
    const receiverSocketId = getReceiverSocketId(receiverId.toString());
    if(receiverSocketId){
        io.to(receiverSocketId).emit("newMessage",message,async()=>{
            try {
              const updateMessage = await Message.findByIdAndUpdate(
                message._id,
                {
                    delivered: true
                },
                {
                    new: true
                }
              );
                            if (!updateMessage) return;
                            const senderSocketId = getReceiverSocketId(
                                senderId.toString()
                            );
                            if (senderSocketId) {
                                io.to(senderSocketId).emit("messageDelivered", {
                                    messageId: message._id.toString(),
                                    conversationId: conversationId.toString(),
                                });
                            }
            }
           catch(error){
            console.error("Delivery acknowledgement error:",error);
           }
        });
    }
    return res.status(201).json({
        success: true,
        message
    })}
    catch(error){
        next(error)
    }
    
}
export const editMessage = async(req,res,next)=>{
    try {
     const {messageId}= req.params;
     const {text} = req.body;
     const userId = req.user._id;
     if (!text?.trim()){
        return res.status(400).json({
            success: false,
            message: "Message cannot be empty"
        })
     }
     const message = await Message.findById(messageId);
     if (!message){
        return res.status(404).json({
            success: false,
            message: "Message not found"
        })
     }
     if (message.sender.toString()!== userId.toString()){
        return res.status(403).json({
            success: false,
            message: "only edit your own message"
        })
     }
     if(message.deleted){
        return res.status(400).json({
            success: false,
            message: "Deleted message cannot be edited"
        })
     }
     message.text= text.trim()
     message.edited=true
     await message.save()
     await message.populate("sender", "name profilePic");
     const receiverSocketId= getReceiverSocketId(message.receiver.toString());
     if(receiverSocketId){
        io.to(receiverSocketId).emit("messageEdited",message)
     }
     return res.status(200).json({
        success:true,
        message
     })

    }catch(error){
        next(error)
    }
}
export const deleteMessage = async(req,res,next)=>{
    try{
     const {messageId}= req.params;
     const userId = req.user._id;
     const message = await Message.findById(messageId);
     if (!message){
        return res.status(404).json({
            success: false,
            message: "Message not found"
        })
     }
     if (message.sender.toString()!==userId.toString()){
        return res.status(400).json({
            success: false,
            message: "You can delete your own messages"
        })
     }
     if (message.deleted) {
      return res.status(400).json({
        success: false,
        message: "Message already deleted",
      });
    }
     message.deleted= true;
     message.text= "This message was deleted"
     if (message.attachment?.publicId) {
       try {
         await cloudinary.uploader.destroy(message.attachment.publicId, {
           resource_type: message.attachment.resourceType || "raw",
         });
       } catch (cleanupError) {
         console.error("Cloudinary attachment delete error:", cleanupError);
       }
       message.attachment = null;
     }
     await message.save();
     const receiverSocketId = getReceiverSocketId(message.receiver.toString());
     if(receiverSocketId){
        io.to(receiverSocketId).emit("messageDeleted",{
            messageId:  message._id.toString(),
            conversationId: message.conversation.toString()
        }
        )
     }
     return res.status(200).json({
        success: true,
        message
     })
    }
    catch(error){
        next(error)
    }
}
export const getMessages = async(req,res,next)=>{
    try{
     const page = Number(req.query.page) || 1;
     const parseDate = (value) => {
         if (!value) return null;
         const parsed = new Date(value);
         return Number.isNaN(parsed.getTime()) ? null : parsed;
     };
     const before = parseDate(req.query.before);
     const after = parseDate(req.query.after);
     const limit = 20;
     const conversation = await Conversation.findById(req.params.conversationId);
     if(!conversation){
        return res.status(404).json({
            success: false,
            message: "Conversation not found"
        })
     }
     const isParticipants = conversation.participants.some((participant)=>participant.toString()===req.user._id.toString());
     if(!isParticipants){
        return res.status(403).json({
            success: false,
            message: "Unauthorized to access this conversation"
        })
     }
     const baseFilter = { conversation: req.params.conversationId };
     let queryFilter = baseFilter;
     let sortDirection = -1;
     if (after) {
         queryFilter = { ...baseFilter, createdAt: { $gt: after } };
         sortDirection = 1;
     } else if (before) {
         queryFilter = { ...baseFilter, createdAt: { $lt: before } };
         sortDirection = -1;
     }
     const usePageSkip = !after && !before;
     const [messages,totalMessages]=await Promise.all([
        Message.find(queryFilter)
        .populate("sender","name profilePic")
        .populate({
            path: "replyTo",
            select: "text attachment deleted sender",
            populate: {
                path: "sender",
                select: "name profilePic"
            }
        })
        .sort({createdAt:sortDirection})
        .skip(usePageSkip ? (page-1)*limit : 0)
        .limit(limit),
        Message.countDocuments(baseFilter)
     ])
      const orderedMessages = sortDirection === -1 ? messages.slice().reverse() : messages;
      let hasOlder = false;
      let hasNewer = false;
      if (orderedMessages.length > 0) {
          const oldestTs = orderedMessages[0].createdAt;
          const newestTs = orderedMessages[orderedMessages.length - 1].createdAt;
          const [olderCount, newerCount] = await Promise.all([
              Message.countDocuments({ ...baseFilter, createdAt: { $lt: oldestTs } }),
              Message.countDocuments({ ...baseFilter, createdAt: { $gt: newestTs } }),
          ]);
          hasOlder = olderCount > 0;
          hasNewer = newerCount > 0;
      }
     return res.status(200).json({
        success: true,
        page,
        limit,
        totalMessages,
        totalPages: Math.ceil(totalMessages / limit),
        hasOlder,
        hasNewer,
        messages: orderedMessages
     })

    }catch(error){
        next(error)
    }
}

export const markMessagesAsRead = async(req,res,next)=>{
    try{
    const { conversationId } = req.params;
    const userId = req.user._id;
    const conversation = await Conversation.findById(conversationId);
    if(!conversation){
        return res.status(404).json({status: false,
            message: "Conversation not found"
        })
    };
    const isParticipants = conversation.participants.some((participant)=>participant.toString()===userId.toString());
    if(!isParticipants){
        return res.status(403).json({
            status: false,
            message: "Unauthorized to access this conversations"
        })
    }
    const result = await Message.updateMany({
        conversation: conversationId,
        receiver: userId,
        read: false
    },{
        $set:{
            read: true
        },
    }
);
if(result.modifiedCount===0){
        return res.status(200).json({
            success: true,
            modifiedCount: 0
        })
    }
    const otherParticipants = conversation.participants.find((participant)=>participant.toString()!==userId.toString())
    if(otherParticipants){
        const receiverSocketId=getReceiverSocketId(
            otherParticipants.toString()
        );
        if(receiverSocketId){
            io.to(receiverSocketId).emit('messagesRead',{
                conversationId,
                receiverId: userId.toString()
            })
        }
    }
 return res.status(200).json({
    success: true,
    modifiedCount: result.modifiedCount
 });
    }catch(error){
        next(error)
    }
}

export const searchMessages= async(req,res,next)=>{
    try{
    const query = typeof  req.query.q === "string"
    ? req.query.q.trim()
    : "";    
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    if (!Number.isInteger(page) || page < 1) {
  return res.status(400).json({
    success: false,
    message: "Page must be a positive integer",
  });
}
    const limit = 20;  
    if(!query || query.length > 100){
        return res.status(400).json({
            success: false,
            message: "Search query must be between 1 and 100 characters"
        })
    }
    const conversationIds = await Conversation.distinct("_id",{
        participants: req.user._id,
    });
    const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const requestedConversationId = typeof req.query.conversationId === "string"
    ? req.query.conversationId
    : null;
    if (requestedConversationId && !conversationIds.some(
        (id)=>id.toString()===requestedConversationId
    )){
        return res.status(400).json({
            success: false,
            message: "Invalid conversation ID"
        })
    }
    const conversationFilter = requestedConversationId
    ? {conversation: requestedConversationId}
    : {conversation: {$in: conversationIds}};
    const filter = {
        ...conversationFilter,
        deleted: {$ne: true},
        text: {
            $regex: `\\b${escapeRegex(query)}`,
            $options: "i"
        },
    }
    const [results,totalResults]= await Promise.all([
        Message.find(filter)
        .populate("sender","name profilePic")
        .populate({
            path: "conversation",
            select: "participants",
            populate: {
                path: "participants",
                select: "name profilePic"
            }
        })
        .sort({createdAt:-1})
        .skip((page-1)*limit)
        .limit(limit),
        Message.countDocuments(filter),
    ])
    return res.status(200).json({
        success: true,
        page,
        limit,
        totalResults,
        totalPages: Math.ceil(totalResults / limit),
        results
    })

}catch(error){
    next(error)
}

}


const uploadToCloudinaryStorage = (buffer,options)=>{
  return new Promise((resolve,reject)=>{
    const uploadStream = cloudinary.uploader.upload_stream(
      options,
      (error,result)=>{
        if(error){
          return reject(error);
        }
        if(!result?.public_id || !result?.secure_url){
          return reject(new Error("Cloudinary upload returned an invalid response"));
        }
        resolve(result);
      }
    );
    uploadStream.end(buffer)
  })
}
export const sendAttachmentMessage = async (req, res, next) => {
  let messageCreated = false;
  let uploadedAsset = null;

  try {
    const senderId = req.user._id;
    const conversation= req.conversation;
    const conversationId = conversation._id;
    const receiverId = req.receiverId;
    const {text, replyTo } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        success: false,
        message: "Attachment is required",
      });
    }

    const rawReplyTo = typeof replyTo === "string" ? replyTo.trim() : "";
    const normalizedReplyTo =
      rawReplyTo && rawReplyTo !== "null" && rawReplyTo !== "undefined"
        ? rawReplyTo
        : null;

    if (normalizedReplyTo) {
      if (!mongoose.Types.ObjectId.isValid(normalizedReplyTo)) {
        return res.status(400).json({
          success: false,
          message: "Invalid replyTo message ID",
        });
      }

      const repliedMessage = await Message.findOne({
        _id: normalizedReplyTo,
        conversation: conversationId,
      }).select("_id");

      if (!repliedMessage) {
        return res.status(404).json({
          success: false,
          message: "Replied message not found in this conversation",
        });
      }
    }

   const { mimeType,fileType,resourceType} = req.validatedAttachment;
   const extension = path.extname(file.originalname).toLowerCase();
   const baseName = path
     .basename(file.originalname, extension)
     .replace(/[^a-zA-Z0-9_-]+/g, "_")
     .slice(0, 50) || "attachment";
   const uniqueSuffix = crypto.randomBytes(6).toString("hex");
   const rawPublicId =
     resourceType === "raw"
       ? `${baseName}_${uniqueSuffix}${extension}`
       : undefined;

   // Upload validated buffer to Cloudinary
   const cloudinaryResult = await uploadToCloudinaryStorage(
    file.buffer,
    {
      folder: "chatapp/attachments",
      resource_type: resourceType,
      ...(rawPublicId ? { public_id: rawPublicId } : {}),
      filename_override: file.originalname,
      use_filename: true,
      unique_filename: true,
    }
   );
   uploadedAsset = {
    publicId: cloudinaryResult.public_id,
    resourceType: cloudinaryResult.resource_type,
   };
   //prepare attachment metadata
    const attachment = {
      url: cloudinaryResult.secure_url,
      publicId: cloudinaryResult.public_id,
      originalName: file.originalname,
      mimeType,
      size: file.size,
      resourceType,
      fileType,
    };
    
    const message = await Message.create({
      conversation: conversationId,
      sender: senderId,
      receiver: receiverId,
      text: typeof text === "string" ? text.trim() : "",
      attachment,
      replyTo: normalizedReplyTo,
    });

    messageCreated = true;

    const lastMessage = text?.trim() || `Sent ${fileType === "image" ? "an image" : `a ${fileType}`}`;

    conversation.lastMessage = lastMessage;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    await message.populate([
      {
        path: "sender",
        select: "name profilePic",
      },
      {
        path: "replyTo",
        populate: {
          path: "sender",
          select: "name profilePic",
        },
      },
    ]);

    const notificationBody = text?.trim() || 
    `Sent ${fileType === "image" ? "an image" : `a ${fileType}`}`;

    try {
      const notification = await Notification.create({
        recipient: receiverId,
        sender: senderId,
        conversation: conversationId,
        message: message._id,
        type: "new_message",
        title: `${message.sender.name} sent you a message`,
        body: notificationBody,
      });

      await notification.populate([
        {
          path: "sender",
          select: "name profilePic",
        },
        {
          path: "conversation",
        },
        {
          path: "message",
          select: "text attachment createdAt",
        },
      ]);

      const receiverSocketId = getReceiverSocketId(receiverId.toString());

      if (receiverSocketId) {
        io.to(receiverSocketId).emit("newNotification", notification);
      } else {
        await sendPushNotificationToUser(receiverId, {
          title: notification.title,
          body: notification.body,
          notificationId: notification._id.toString(),
          conversationId: conversationId.toString(),
          url: "/chat",
        });
      }
    } catch (notificationError) {
      console.error("Notification creation error:", notificationError);
    }

    const receiverSocketId = getReceiverSocketId(receiverId.toString());

    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", message, async () => {
        try {
          const updatedMessage = await Message.findByIdAndUpdate(
            message._id,
            { delivered: true },
            { new: true }
          );

          if (!updatedMessage) return;

          const senderSocketId = getReceiverSocketId(senderId.toString());

          if (senderSocketId) {
            io.to(senderSocketId).emit("messageDelivered", {
              messageId: message._id.toString(),
              conversationId: conversationId.toString(),
            });
          }
        } catch (error) {
          console.error("Delivery acknowledgement error:", error);
        }
      });
    }

    return res.status(201).json({
      success: true,
      message,
    });
  } catch (error) {
    // Delete uploaded Cloudinary asset if message creation failed
    if (uploadedAsset && !messageCreated) {
      try {
        await cloudinary.uploader.destroy(uploadedAsset.publicId, {
          resource_type: uploadedAsset.resourceType,
        });
      } catch (cleanupError) {
        console.error("Cloudinary cleanup error:", cleanupError);
      }
    }

    next(error);
  }
};
