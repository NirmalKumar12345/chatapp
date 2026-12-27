import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
    },
    publicId: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    resourceType: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      enum: ["image", "video", "document"],
      required: true,
    },
  },
  { _id: false }
);

const messageSchema = mongoose.Schema({
    conversation:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Conversation",
        required: true
    },
    sender:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    receiver:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    text:{
        type: String,
        trim: true,
        default: "",
    },
    attachment: {
      type: attachmentSchema,
      default: null,
    },
    delivered: {
      type: Boolean,
      default: false,
    },
    read:{
        type: Boolean,
        default: false
    },
    edited: {
        type: Boolean,
        default: false,
     },
    deleted: {
       type: Boolean,
       default: false,
    },
    replyTo: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Message",
  default: null,
}
},{timestamps: true,});
messageSchema.index({text: "text"});

export default mongoose.model("Message",messageSchema);