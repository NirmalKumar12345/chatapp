import { User } from "./user";

export interface Message {
  _id: string;
  conversation: string;
  sender: Pick<User, "_id" | "name"> & {
    profilePic?: string | null;
  };
  receiver: string;
  text: string;
  read: boolean;
  edited: boolean;
  deleted: boolean;
  delivered: boolean;
  replyTo?: {
    _id: string;
    text: string;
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