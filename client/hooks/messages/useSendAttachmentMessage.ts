/* eslint-disable @typescript-eslint/no-explicit-any */
import { AxiosError } from "axios";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { sendAttachmentMessage } from "@/services/message.service";
import { useChatStore } from "@/store/chatStore";
import { Message, MessagesResponse } from "@/types/message";

const getLastMessagePreview = (message: Message) => {
  if (message.text?.trim()) return message.text;
  if (!message.attachment) return "";
  return message.attachment.fileType === "image"
    ? "Sent an image"
    : `Sent a ${message.attachment.fileType}`;
};

export const useSendAttachmentMessage = () => {
  const queryClient = useQueryClient();
  const { triggerScrollToBottom } = useChatStore();

  return useMutation({
    mutationFn: sendAttachmentMessage,
    onSuccess: (data) => {
      const newMessage: Message = data.message;

      const cachedMessages = queryClient.getQueryData<{
        pages: MessagesResponse[];
        pageParams: unknown[];
      }>(["messages", newMessage.conversation]);
      const firstPageHasNewer = cachedMessages?.pages?.[0]?.hasNewer === true;

      if (firstPageHasNewer) {
        queryClient.removeQueries({
          queryKey: ["messages", newMessage.conversation],
        });
      } else {
        queryClient.setQueryData(
          ["messages", newMessage.conversation],
          (
            oldData:
              | {
                  pages: MessagesResponse[];
                  pageParams: unknown[];
                }
              | undefined
          ) => {
            if (!oldData) return oldData;
            const pages = [...oldData.pages];
            const messageExists = pages.some((page) =>
              page.messages.some((message) => message._id === newMessage._id)
            );
            if (messageExists) return oldData;

            pages[0] = {
              ...pages[0],
              messages: [...pages[0].messages, newMessage],
            };

            return {
              ...oldData,
              pages,
            };
          }
        );
      }

      queryClient.setQueryData(["conversations"], (oldData: any) => {
        if (!oldData) return oldData;

        const conversations = oldData.conversations.map(
          (conversation: any) => {
            if (conversation._id !== newMessage.conversation) {
              return conversation;
            }
            return {
              ...conversation,
              lastMessage: getLastMessagePreview(newMessage),
              lastMessageAt: newMessage.createdAt,
            };
          }
        );

        conversations.sort(
          (a: any, b: any) =>
            new Date(b.lastMessageAt).getTime() -
            new Date(a.lastMessageAt).getTime()
        );

        return {
          ...oldData,
          conversations,
        };
      });

      triggerScrollToBottom();
    },
    onError: (error: AxiosError<{ message?: string; msg?: string }>) => {
      const message =
        error.response?.data?.message ||
        error.response?.data?.msg ||
        "Failed to send attachment";
      toast.error(message);
    },
  });
};
