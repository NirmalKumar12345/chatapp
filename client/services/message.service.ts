import axiosInstance from "@/lib/axios";
import {
  MessageSearchResponse,
  MessagesResponse,
  SendAttachmentPayload,
  SendMessagePayload,
} from "@/types/message";

export const getMessage = async(
    conversationId: string,
    page = 1,
    before?: string,
    after?: string
): Promise<MessagesResponse>=>{
    const params = new URLSearchParams();
    if (after) {
        params.set("after", after);
    } else if (before) {
        params.set("before", before);
    } else {
        params.set("page", String(page));
    }
    const response = await axiosInstance.get(`/messages/${conversationId}?${params.toString()}`)
    return response.data
}

export const searchMessages = async (
  query: string,
  page = 1,
  conversationId?: string,
  signal?: AbortSignal
): Promise<MessageSearchResponse> => {
  const response = await axiosInstance.get("/messages/search", {
    params: { q: query, page, conversationId },
    signal,
  });
  return response.data;
};

export const sendMessage = async(payload: SendMessagePayload)=>{
    const response = await axiosInstance.post("/messages",payload);
    return response.data
}

export const sendAttachmentMessage = async ({
  conversationId,
  receiverId,
  file,
  text,
  replyTo,
  onUploadProgress,
}: SendAttachmentPayload) => {
  const formData = new FormData();
  formData.append("attachment", file);

  if (text?.trim()) {
    formData.append("text", text.trim());
  }

  if (replyTo) {
    formData.append("replyTo", replyTo);
  }

  const response = await axiosInstance.post("/messages/attachment", formData, {
    headers: {
      "x-conversation-id": conversationId,
      "x-receiver-id": receiverId,
    },
    onUploadProgress: (progressEvent) => {
      if (!onUploadProgress || !progressEvent.total) return;
      const percent = Math.round(
        (progressEvent.loaded * 100) / progressEvent.total
      );
      onUploadProgress(percent);
    },
  });

  return response.data;
};

export const markMessagesAsRead = async (
  conversationId: string
) => {
  const response = await axiosInstance.patch(
    `/messages/${conversationId}/read`
  );
  return response.data;
};

export interface EditMessagePayload {
  messageId: string;
  text: string;
}

export const editMessage = async ({
  messageId,
  text,
}: EditMessagePayload)=>{
  const response = await axiosInstance.patch(`/messages/${messageId}`, { text });
  return response.data;
}

export const deleteMessage = async (messageId: string)=>{
  const response = await axiosInstance.delete(`/messages/${messageId}`);
  return response.data;
}