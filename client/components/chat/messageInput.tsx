"use client";

import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Film,
  LoaderCircle,
  Paperclip,
  Reply,
  SendHorizontal,
  Smile,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useChatStore } from "@/store/chatStore";
import { useAuthStore } from "@/store/authStore";
import { useSendMessage } from "@/hooks/messages/useSendMessage";
import { useSendAttachmentMessage } from "@/hooks/messages/useSendAttachmentMessage";
import { socket } from "@/lib/socket";

const QUICK_EMOJIS = [
  "😀", "😂", "🥰", "😍", "🤔", "🙌",
  "👍", "👏", "🔥", "✨", "🎉", "❤️",
  "💯", "🙏", "😎", "🥳", "😅", "🤝",
];

const MAX_ATTACHMENT_SIZE = 25 * 1024 * 1024; // 25 MB
const ACCEPTED_ATTACHMENT_TYPES =
  ".jpg,.jpeg,.png,.webp,.mp4,.webm,.pdf,.docx,.xlsx,.pptx,.txt";

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function MessageInput() {
  const [text, setText] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { selectedConversation, replyingTo, setReplyingTo } = useChatStore();
  const { user } = useAuthStore();
  const { mutate: sendTextMessage, isPending: isSendingText } = useSendMessage();
  const { mutate: sendAttachment, isPending: isSendingAttachment } =
    useSendAttachmentMessage();

  const isPending = isSendingText || isSendingAttachment;

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }

    if (
      selectedFile.type.startsWith("image/") ||
      selectedFile.type.startsWith("video/")
    ) {
      const objectUrl = URL.createObjectURL(selectedFile);
      setPreviewUrl(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    }

    setPreviewUrl(null);
  }, [selectedFile]);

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

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (file.size === 0) {
      toast.error("Cannot attach an empty file.");
      return;
    }

    if (file.size > MAX_ATTACHMENT_SIZE) {
      toast.error("File size exceeds the 25 MB limit.");
      return;
    }

    setSelectedFile(file);
    setUploadProgress(0);
    textareaRef.current?.focus();
  };

  const clearSelectedFile = () => {
    if (isSendingAttachment) return;
    setSelectedFile(null);
    setUploadProgress(0);
  };

  const handleInsertEmoji = (emoji: string) => {
    const nextValue = `${text}${emoji}`;
    handleTyping(nextValue);
    setEmojiOpen(false);
    textareaRef.current?.focus();
  };

  const handleSend = () => {
    if (isPending || !receiver) return;

    if (selectedFile) {
      setUploadProgress(0);
      sendAttachment(
        {
          conversationId: selectedConversation._id,
          receiverId: receiver._id,
          file: selectedFile,
          text: text.trim() || undefined,
          replyTo: replyingTo?._id ?? null,
          onUploadProgress: setUploadProgress,
        },
        {
          onSuccess: () => {
            setText("");
            setSelectedFile(null);
            setUploadProgress(0);
            setReplyingTo(null);

            socket.emit("stopTyping", {
              receiverId: receiver._id,
              conversationId: selectedConversation._id,
            });
          },
          onError: () => {
            setUploadProgress(0);
          },
        }
      );
      return;
    }

    if (!text.trim()) return;

    sendTextMessage(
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

  const canSend = Boolean(selectedFile || text.trim()) && !isPending;
  const replyPreviewText =
    replyingTo?.text?.trim() ||
    (replyingTo?.attachment
      ? `📎 ${replyingTo.attachment.originalName}`
      : "");

  return (
    <div className="flex min-h-[60px] shrink-0 flex-col justify-center border-t border-border/80 bg-background/90 px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-md md:px-5">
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
              {replyPreviewText}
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

      {/* Selected Attachment Preview */}
      {selectedFile && (
        <div className="mb-2.5 rounded-xl border border-border/80 bg-muted/45 p-2.5">
          <div className="flex items-center gap-3">
            {previewUrl && selectedFile.type.startsWith("image/") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt={selectedFile.name}
                className="size-12 shrink-0 rounded-lg object-cover ring-1 ring-border/60"
              />
            ) : selectedFile.type.startsWith("video/") ? (
              <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Film className="size-5" />
              </div>
            ) : (
              <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <FileText className="size-5" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground sm:text-sm">
                {selectedFile.name}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {formatFileSize(selectedFile.size)}
                {isSendingAttachment && uploadProgress > 0
                  ? ` · Uploading ${uploadProgress}%`
                  : ""}
              </p>
            </div>

            <button
              type="button"
              onClick={clearSelectedFile}
              disabled={isSendingAttachment}
              className="shrink-0 cursor-pointer rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Remove attachment"
            >
              <X className="size-4" />
            </button>
          </div>

          {isSendingAttachment && (
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-150"
                style={{ width: `${Math.max(uploadProgress, 8)}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_ATTACHMENT_TYPES}
        className="sr-only"
        aria-label="Choose an attachment"
        onChange={handleFileChange}
      />

      {/* Composer */}
      <div className="flex items-end gap-1.5 sm:gap-2">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={isPending}
                onClick={() => fileInputRef.current?.click()}
                className="size-9 shrink-0 cursor-pointer rounded-xl text-muted-foreground hover:text-foreground"
                aria-label="Attach file"
              >
                <Paperclip className="size-5" />
              </Button>
            }
          />
          <TooltipContent>
            <p>Attach image, video, or document (max 25 MB)</p>
          </TooltipContent>
        </Tooltip>

        <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={isPending}
              className="size-9 shrink-0 cursor-pointer rounded-xl text-muted-foreground hover:text-foreground"
              aria-label="Insert emoji"
            >
              <Smile className="size-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            side="top"
            className="w-64 max-w-[calc(100vw-1.5rem)] p-2.5"
          >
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
          disabled={isSendingAttachment}
          placeholder={
            selectedFile
              ? "Add a caption (optional)..."
              : replyingTo
                ? "Reply to message..."
                : "Type a message..."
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
          disabled={!canSend}
          aria-label={isPending ? "Sending message" : "Send message"}
        >
          {isPending ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <SendHorizontal className="size-4" />
          )}
        </Button>
      </div>
    </div>
  );
}
