import { create } from "zustand";
import { Conversation } from "@/types/conversation";
import { Message } from "@/types/message";

interface ChatStore {
  selectedConversation: Conversation | null;
  highlightedMessageId: string | null;
  shouldScrollToBottom: boolean;
  isAtBottom: boolean;
  replyingTo: Message | null;
  newMessagesCount: number;
  isTyping: boolean;

  setSelectedConversation: (
    conversation: Conversation | null,
    highlightedMessageId?: string | null
  ) => void;
  setReplyingTo: (message: Message | null) => void;
  triggerScrollToBottom: () => void;
  setIsAtBottom: (isAtBottom: boolean) => void;

  resetScrollToBottom: () => void;
  setHighlightedMessageId: (messageId: string | null) => void;
  incrementNewMessagesCount: () => void;
  resetNewMessagesCount: () => void;
  setIsTyping: (typing: boolean) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  selectedConversation: null,
  highlightedMessageId: null,
  shouldScrollToBottom: false,
  isAtBottom: true,

  newMessagesCount: 0,
  isTyping: false,
  replyingTo: null,
setHighlightedMessageId: (messageId) =>
  set({
    highlightedMessageId: messageId,
  }),
setReplyingTo: (message) =>
  set({
    replyingTo: message,
  }),
  setIsTyping: (typing) =>
    set({
      isTyping: typing,
    }),
  setSelectedConversation: (conversation, highlightedMessageId = null) =>
    set({
      selectedConversation: conversation,
      shouldScrollToBottom: !highlightedMessageId,
      isAtBottom: !highlightedMessageId,
      replyingTo: null,
      highlightedMessageId,
      newMessagesCount: 0,
    }),

  triggerScrollToBottom: () =>
    set({
      shouldScrollToBottom: true,
    }),

  setIsAtBottom: (isAtBottom) =>
    set({ isAtBottom }),

  resetScrollToBottom: () =>
    set({
      shouldScrollToBottom: false,
    }),

  incrementNewMessagesCount: () =>
    set((state) => ({
      newMessagesCount: state.newMessagesCount + 1,
    })),

  resetNewMessagesCount: () =>
    set({
      newMessagesCount: 0,
    }),
}));
