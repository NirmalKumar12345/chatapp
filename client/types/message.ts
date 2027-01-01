import { User } from "./user";

export interface MessageAttachment {
  url: string;
  publicId: string;
  originalName: string;
  mimeType: string;
  size: number;
  resourceType: string;
  fileType: "image" | "video" | "document";
}

export interface Message {
  _id: string;
  conversation: string;
  sender: Pick<User, "_id" | "name"> & {
    profilePic?: string | null;
  };
  receiver: string;
  text: string;
  attachment?: MessageAttachment | null;
  read: boolean;
  edited: boolean;
  deleted: boolean;
  delivered: boolean;
  replyTo?: {
    _id: string;
    text: string;
    attachment?: MessageAttachment | null;
    deleted?: boolean;
    sender:
      | string
      | {
          _id: string;
          name: string;
          profilePic?: string;
        };
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface MessagesResponse {
  success: boolean;
  page: number;
  limit: number;
  totalMessages: number;
  totalPages: number;
  hasOlder?: boolean;
  hasNewer?: boolean;
  messages: Message[];
}

export interface MessageSearchUser {
  _id: string;
  name: string;
  profilePic?: string | null;
}

export interface MessageSearchResult
  extends Omit<Message, "conversation" | "replyTo"> {
  replyTo?: Message["replyTo"] | string;
  sender: MessageSearchUser;
  conversation: {
    _id: string;
    participants: MessageSearchUser[];
  };
}

export interface MessageSearchResponse {
  success: boolean;
  page: number;
  limit: number;
  totalResults: number;
  totalPages: number;
  results: MessageSearchResult[];
}

export interface SendMessagePayload {
  conversationId: string;
  receiverId: string;
  text: string;
  replyTo?: string | null;
}

export interface SendAttachmentPayload {
  conversationId: string;
  receiverId: string;
  file: File;
  text?: string;
  replyTo?: string | null;
  onUploadProgress?: (progress: number) => void;
}
