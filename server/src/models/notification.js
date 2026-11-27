import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        sender:{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        conversation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Conversation",
            required: true,
        },
        message: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Message",
            required: true,
        },
        type:{
            type: String,
            enum: ['new_message'],
            default: 'new_message'
        },
      title: {
        type: String,
        required: true
      },
      body: {
        type: String,
        required: true,
        maxlength: 200,
      },
      isRead: {
        type: Boolean,
        deafult: false
      },
    },
    {timestamps: true }
);

// Quickly find unread notifications for a user
notificationSchema.index({recipient: 1, isRead: 1, createdAt: -1});

const Notification = mongoose.model("Notification",notificationSchema)
 export default Notification