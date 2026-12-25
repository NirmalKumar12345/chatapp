"use client";

import { useState } from "react";
import {
  Copy,
  Check,
  CheckCheck,
  MoreVertical,
  Pencil,
  Trash2,
  Reply,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import { Message as ChatMessage } from "@/types/message";
import { useAuthStore } from "@/store/authStore";
import { useEditMessage } from "@/hooks/messages/useEditMessage";
import { useDeleteMessage } from "@/hooks/messages/useDeleteMessage";
import { useChatStore } from "@/store/chatStore";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Message as MessageRow,
  MessageContent,
  MessageFooter,
} from "@/components/ui/message";

interface MessageBubbleProps {
  message: ChatMessage;
}

export default function MessageBubble({ message }: MessageBubbleProps) {
  const { user } = useAuthStore();
  const { setReplyingTo, setHighlightedMessageId } = useChatStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.text);

  const { mutate: editMessage, isPending: isEditingMessage } = useEditMessage();
  const { mutate: deleteMessage, isPending: isDeletingMessage } =
    useDeleteMessage();

  const currentUserId = user?._id?.toString();
  const senderId = message.sender._id;
  const isOwnMessage = senderId === currentUserId;

  const handleEdit = () => {
    setEditText(message.text);
    setIsEditing(true);
  };

  const handleReplyMessageClick = () => {
    if (!message.replyTo?._id) return;
    setHighlightedMessageId(message.replyTo._id);
  };

  const handleCancelEdit = () => {
    setEditText(message.text);
    setIsEditing(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      toast.success("Copied to clipboard");
    } catch (error) {
      toast.error(`Failed to copy message: ${error}`);
    }
  };

  const handleReply = () => {
    setReplyingTo(message);
  };

  const handleSaveEdit = () => {
    const trimmedText = editText.trim();

    if (!trimmedText) return;

    if (trimmedText === message.text) {
      setIsEditing(false);
      return;
    }

    editMessage(
      {
        messageId: message._id,
        text: trimmedText,
      },
      {
        onSuccess: () => {
          setIsEditing(false);
        },
      }
    );
  };

  const handleDelete = () => {
    deleteMessage(message._id);
  };

  const formattedTime = format(new Date(message.createdAt), "hh:mm a");

  return (
    <MessageRow
      align={isOwnMessage ? "end" : "start"}
      className="items-end gap-2"
    >
      <MessageContent className="w-fit max-w-[min(82%,42rem)] gap-0">
        {isEditing ? (
          <div className="min-w-0 rounded-2xl bg-card p-2.5 shadow-md ring-1 ring-border sm:min-w-65">
            <Textarea
              value={editText}
              onChange={(event) => setEditText(event.target.value)}
              autoFocus
              rows={2}
              className="min-h-14 resize-none text-sm"
            />

            <div className="mt-2 flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCancelEdit}
                disabled={isEditingMessage}
                className="cursor-pointer"
              >
                Cancel
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={handleSaveEdit}
                disabled={isEditingMessage || !editText.trim()}
                className="cursor-pointer"
              >
                {isEditingMessage ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        ) : (
          <div
            className={`relative rounded-2xl px-3.5 py-2.5 transition-shadow ${
              message.deleted
                ? "border border-border/50 bg-muted/70 text-muted-foreground"
                : isOwnMessage
                  ? "rounded-br-sm bg-primary text-primary-foreground shadow-sm shadow-primary/15"
                  : "rounded-bl-sm border border-border/70 bg-card text-card-foreground shadow-xs"
            }`}
          >
            {!message.deleted && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  className="absolute right-1 top-1 cursor-pointer rounded-full p-1 opacity-100 transition-opacity hover:bg-black/10 dark:hover:bg-white/15 sm:opacity-0 sm:group-hover/message:opacity-100 sm:focus-visible:opacity-100"
                  aria-label="Message options"
                >
                  <MoreVertical className="size-4" />
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align={isOwnMessage ? "end" : "start"}
                  side="bottom"
                  className="w-36"
                >
                  <DropdownMenuItem
                    onClick={handleReply}
                    className="cursor-pointer"
                  >
                    <Reply className="size-4" />
                    Reply
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={handleCopy}
                    className="cursor-pointer"
                  >
                    <Copy className="size-4" />
                    Copy
                  </DropdownMenuItem>

                  {isOwnMessage && (
                    <DropdownMenuItem
                      onClick={handleEdit}
                      className="cursor-pointer"
                    >
                      <Pencil className="size-4" />
                      Edit
                    </DropdownMenuItem>
                  )}

                  {isOwnMessage && (
                    <DropdownMenuItem
                      onClick={handleDelete}
                      disabled={isDeletingMessage}
                      variant="destructive"
                      className="cursor-pointer"
                    >
                      <Trash2 className="size-4" />
                      {isDeletingMessage ? "Deleting..." : "Delete"}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {message.deleted ? (
              <p className="text-sm italic">{message.text}</p>
            ) : (
              <>
                {message.replyTo && (
                  <button
                    type="button"
                    onClick={handleReplyMessageClick}
                    className={`mb-2 block w-full max-w-full cursor-pointer rounded-r-lg border-l-2 px-3 py-1.5 text-left transition-colors ${
                      isOwnMessage
                        ? "border-primary-foreground/70 bg-primary-foreground/12 hover:bg-primary-foreground/20"
                        : "border-primary/70 bg-muted/60 hover:bg-muted"
                    }`}
                  >
                    <p className="line-clamp-2 whitespace-pre-wrap wrap-break-words text-xs leading-4 opacity-80">
                      {message.replyTo.text}
                    </p>
                  </button>
                )}

                <p className="whitespace-pre-wrap wrap-break-words pr-5 text-sm leading-5">
                  {message.text}
                </p>
              </>
            )}

            <MessageFooter
              className={`mt-1 gap-1 px-0 text-[10px] ${
                !message.deleted && isOwnMessage
                  ? "text-primary-foreground/80"
                  : ""
              }`}
            >
              {!message.deleted && message.edited && <span>edited</span>}
              <span>{formattedTime}</span>
              {!message.deleted &&
                isOwnMessage &&
                (message.read ? (
                  <CheckCheck className="size-3.5 text-sky-200 dark:text-sky-100" />
                ) : message.delivered ? (
                  <CheckCheck className="size-3.5" />
                ) : (
                  <Check className="size-3.5" />
                ))}
            </MessageFooter>
          </div>
        )}
      </MessageContent>
    </MessageRow>
  );
}
