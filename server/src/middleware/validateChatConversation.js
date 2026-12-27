import mongoose from "mongoose";
import Conversation from "../models/conversation.js";

const validateChatConversation = async (req,res,next)=>{
    try{
     const senderId = req.user._id;
     //read ID from req headers
     const conversationId = req.get("x-conversation-id");
     const receiverId = req.get("x-receiver-id");

     if(!conversationId || !receiverId){
        return res.status(400).json({
            success: false,
            message:"conversationId and receiverId are required"})
     }

     //validate MongoDB ObjectIds
     if(!mongoose.Types.ObjectId.isValid(conversationId) || !mongoose.Types.ObjectId.isValid(receiverId)){
        return res.status(400).json({
            success: false,
            message:"Invalid conversationId or receiverId"
        })
     }

     //Prevent sending message to self
     if(senderId.toString() === receiverId.toString()){
        return res.status(400).json({
            success: false,
            message:"You cannot send a message to yourself"
        })
     }
     //Find conversation
     const conversation = await Conversation.findById(conversationId);

     if(!conversation){
        return res.status(404).json({
            success: false,
            message:"Conversation not found"
        })
     }
     
     //check conversation & receiverId participants

     const isParticipant = conversation.participants.some((participant)=> participant.toString()=== senderId.toString());

     const isReceiverParticipant = conversation.participants.some((participant)=> participant.toString()=== receiverId.toString());

     if(!isParticipant || !isReceiverParticipant){
        return res.status(403).json({
            success: false,
            message:"Unauthorized access"
        })
     }
    //store validated data for the controller
     req.conversation = conversation;
     req.receiverId = receiverId;
    next();
    }
    catch(err){
        next(err);
    }
}

export default validateChatConversation;