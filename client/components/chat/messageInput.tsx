"use client";

import { useEffect, useRef, useState } from "react";
import { Reply, SendHorizontal, Smile, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useChatStore } from "@/store/chatStore";
import { useAuthStore } from "@/store/authStore";
import { useSendMessage } from "@/hooks/messages/useSendMessage";
import { socket } from "@/lib/socket";

const QUICK_EMOJIS = [
  "😀", "😂", "🥰", "😍", "🤔", "🙌",
  "👍", "👏", "🔥", "✨", "🎉", "❤️",
  "💯", "🙏", "😎", "🥳", "😅", "🤝",
];

export default function MessageInput() {
  const [text, setText] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);

  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { selectedConversation, replyingTo, setReplyingTo } = useChatStore();
  const { user } = useAuthStore();
  const { mutate, isPending } = useSendMessage();

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  if (!selectedConversation) return null;

  const receiver = selectedConversation.participants.find(
    (participant) => participant._id !== user?._id
  );

  const handleTyping = (value: string) => {
    setText(value);

    if (!receiver) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    if (!value.trim()) {
      socket.emit("stopTyping", {
        receiverId: receiver._id,
        conversationId: selectedConversation._id,
      });

      return;
    }

    socket.emit("typing", {
      receiverId: receiver._id,
      conversationId: selectedConversation._id,
    });

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("stopTyping", {
        receiverId: receiver._id,
        conversationId: selectedConversation._id,
      });
    }, 1000);
  };

  const handleInsertEmoji = (emoji: string) => {
    const nextValue = `${text}${emoji}`;
    handleTyping(nextValue);
    setEmojiOpen(false);
    textareaRef.current?.focus();
  };

  const handleSend = () => {
    if (!text.trim() || !receiver) return;

    mutate(
      {
        conversationId: selectedConversation._id,
        receiverId: receiver._id,
        text: text.trim(),
        replyTo: replyingTo?._id ?? null,
      },
      {
        onSuccess: () => {
          setText("");
          setReplyingTo(null);

          socket.emit("stopTyping", {
            receiverId: receiver._id,
            conversationId: selectedConversation._id,
          });
        },
      }
    );
  };

  return (
    <div className="flex min-h-[60px] shrink-0 flex-col justify-center border-t border-border/80 bg-sidebar/95 px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-md md:px-5">
      {/* Reply Preview */}
      {replyingTo && (
        <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-3 py-2">
          <Reply className="size-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-primary">
              Replying to{" "}
              {typeof replyingTo.sender === "object"
                ? replyingTo.sender.name
                : "Message"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {replyingTo.text}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setReplyingTo(null)}
            className="ml-auto shrink-0 cursor-pointer rounded-md p-1 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
            aria-label="Cancel reply"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* Composer */}
      <div className="flex items-end gap-2">
        <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 shrink-0 cursor-pointer rounded-xl text-muted-foreground hover:text-foreground"
              aria-label="Insert emoji"
            >
              <Smile className="size-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" side="top" className="w-64 max-w-[calc(100vw-1.5rem)] p-2.5">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Quick reactions
            </p>
            <div className="grid grid-cols-6 gap-1">
              {QUICK_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleInsertEmoji(emoji)}
                  className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-lg transition-colors hover:bg-accent"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <Textarea
          ref={textareaRef}
          aria-label="Message text"
          rows={1}
          placeholder={
            replyingTo ? "Reply to message..." : "Type a message..."
          }
          value={text}
          className="max-h-32 min-h-9.5 flex-1 resize-none rounded-xl border-border/70 bg-muted/45 px-3.5 py-2 text-sm shadow-none transition-colors focus-visible:bg-background"
          onChange={(e) => handleTyping(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
        />

        <Button
          type="button"
          size="icon"
          className="size-9 shrink-0 cursor-pointer rounded-xl shadow-xs shadow-primary/20"
          onClick={handleSend}
          disabled={!text.trim() || isPending}
          aria-label={isPending ? "Sending message" : "Send message"}
        >
          <SendHorizontal className="size-4" />
        </Button>
      </div>
    </div>
  );
}
