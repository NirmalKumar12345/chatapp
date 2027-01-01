"use client";

import { useState } from "react";
import {
  Copy,
  Check,
  CheckCheck,
  Download,
  ExternalLink,
  FileText,
  LoaderCircle,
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  highlight?: string;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderWithHighlight(text: string, highlight?: string) {
  const term = highlight?.trim();
  if (!term) return text;
  const regex = new RegExp(`(${escapeRegExp(term)})`, "gi");
  const parts = text.split(regex);
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <mark
        key={index}
        className="rounded-sm bg-yellow-300/80 px-0.5 text-inherit dark:bg-yellow-500/60"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function MessageBubble({ message, highlight }: MessageBubbleProps) {
  const { user } = useAuthStore();
  const { setReplyingTo, setHighlightedMessageId } = useChatStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.text);
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const { mutate: editMessage, isPending: isEditingMessage } = useEditMessage();
  const { mutate: deleteMessage, isPending: isDeletingMessage } =
    useDeleteMessage();

  const currentUserId = user?._id?.toString();
  const senderId = message.sender._id;
  const isOwnMessage = senderId === currentUserId;
  const attachment = !message.deleted ? message.attachment : null;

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
    const copyText = message.text || attachment?.url || "";
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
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

  const handleDownloadAttachment = async () => {
    if (!attachment || isDownloading) return;

    try {
      setIsDownloading(true);
      const response = await fetch(attachment.url);
      if (!response.ok) {
        throw new Error("Download failed");
      }

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = attachment.originalName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(attachment.url, "_blank", "noopener,noreferrer");
    } finally {
      setIsDownloading(false);
    }
  };

  const formattedTime = format(new Date(message.createdAt), "hh:mm a");

  const replyPreviewText =
    message.replyTo?.text?.trim() ||
    (message.replyTo?.attachment
      ? `📎 ${message.replyTo.attachment.originalName}`
      : "Attachment");

  return (
    <>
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
                    className="absolute right-1 top-1 z-10 cursor-pointer rounded-full p-1 opacity-100 transition-opacity hover:bg-black/10 dark:hover:bg-white/15 sm:opacity-0 sm:group-hover/message:opacity-100 sm:focus-visible:opacity-100"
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

                    {(message.text || attachment?.url) && (
                      <DropdownMenuItem
                        onClick={handleCopy}
                        className="cursor-pointer"
                      >
                        <Copy className="size-4" />
                        Copy
                      </DropdownMenuItem>
                    )}

                    {isOwnMessage && message.text && (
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
                        {replyPreviewText}
                      </p>
                    </button>
                  )}

                  {/* Attachment Preview */}
                  {attachment && (
                    <div className={message.text ? "mb-2 pr-4" : "pr-5"}>
                      {attachment.fileType === "image" ? (
                        <button
                          type="button"
                          onClick={() => setIsImagePreviewOpen(true)}
                          className="block cursor-pointer overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          aria-label={`View image ${attachment.originalName}`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={attachment.url}
                            alt={attachment.originalName}
                            loading="lazy"
                            className="max-h-72 w-full max-w-xs rounded-xl object-cover transition-transform duration-200 hover:scale-[1.01] sm:max-w-sm"
                          />
                        </button>
                      ) : attachment.fileType === "video" ? (
                        <video
                          src={attachment.url}
                          controls
                          preload="metadata"
                          className="max-h-72 w-full max-w-xs rounded-xl bg-black sm:max-w-sm"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={handleDownloadAttachment}
                          disabled={isDownloading}
                          className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors disabled:opacity-70 ${
                            isOwnMessage
                              ? "border-primary-foreground/20 bg-primary-foreground/10 hover:bg-primary-foreground/18"
                              : "border-border/70 bg-muted/50 hover:bg-muted"
                          }`}
                        >
                          <div
                            className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                              isOwnMessage
                                ? "bg-primary-foreground/15 text-primary-foreground"
                                : "bg-primary/10 text-primary"
                            }`}
                          >
                            <FileText className="size-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold sm:text-sm">
                              {attachment.originalName}
                            </p>
                            <p className="text-[11px] opacity-75">
                              {formatFileSize(attachment.size)}
                            </p>
                          </div>
                          {isDownloading ? (
                            <LoaderCircle className="size-4 shrink-0 animate-spin opacity-75" />
                          ) : (
                            <Download className="size-4 shrink-0 opacity-75" />
                          )}
                        </button>
                      )}
                    </div>
                  )}

                  {message.text && (
                    <p className="whitespace-pre-wrap wrap-break-words pr-5 text-sm leading-5">
                      {renderWithHighlight(message.text, highlight)}
                    </p>
                  )}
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
                    <span
                      title="Read"
                      aria-label="Read"
                      className="inline-flex items-center text-cyan-300"
                    >
                      <CheckCheck className="size-3.5 stroke-[2.5]" />
                    </span>
                  ) : message.delivered ? (
                    <span
                      title="Delivered"
                      aria-label="Delivered"
                      className="inline-flex items-center text-primary-foreground/55"
                    >
                      <CheckCheck className="size-3.5" />
                    </span>
                  ) : (
                    <span
                      title="Sent"
                      aria-label="Sent"
                      className="inline-flex items-center text-primary-foreground/55"
                    >
                      <Check className="size-3.5" />
                    </span>
                  ))}
              </MessageFooter>
            </div>
          )}
        </MessageContent>
      </MessageRow>

      {/* Full-size Image Lightbox */}
      {attachment?.fileType === "image" && (
        <Dialog
          open={isImagePreviewOpen}
          onOpenChange={setIsImagePreviewOpen}
        >
          <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-[calc(100%-2rem)] overflow-hidden p-3 sm:max-w-3xl">
            <DialogHeader className="pr-8">
              <DialogTitle className="truncate text-sm">
                {attachment.originalName}
              </DialogTitle>
            </DialogHeader>
            <div className="flex max-h-[70dvh] items-center justify-center overflow-hidden rounded-xl bg-muted/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={attachment.url}
                alt={attachment.originalName}
                className="max-h-[70dvh] w-auto max-w-full object-contain"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadAttachment}
                disabled={isDownloading}
                className="cursor-pointer"
              >
                {isDownloading ? (
                  <LoaderCircle className="size-3.5 animate-spin" />
                ) : (
                  <Download className="size-3.5" />
                )}
                Download
              </Button>
              <a
                href={attachment.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium transition-colors hover:bg-muted"
              >
                <ExternalLink className="size-3.5" />
                Open original
              </a>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
