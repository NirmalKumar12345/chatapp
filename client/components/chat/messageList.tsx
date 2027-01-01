"use client";

import { useEffect, useMemo, useRef } from "react";
import { useMarkMessageAsRead } from "@/hooks/messages/useMarkMessageAsRead";
import { useMessages } from "@/hooks/messages/useMessages";
import { useSearchMessages } from "@/hooks/messages/useSearchMessages";
import { useDebounce } from "@/hooks/common/useDebounce";
import { useChatStore } from "@/store/chatStore";
import { Message } from "@/types/message";
import MessageBubble from "./messageBubble";
import { useAutoScroll } from "@/hooks/messages/useAutoScroll";
import { format, isToday, isYesterday } from "date-fns";
import { AlertCircle, MessageCircle, SearchX } from "lucide-react";
import DateSeparator from "./dateSeparator";
import NewMessageIndicator from "./newMessageIndicator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Marker, MarkerContent } from "@/components/ui/marker";

interface MessageListProps {
  searchQuery: string;
}

export default function MessageList({
  searchQuery,
}: MessageListProps) {
  const {
    selectedConversation,
    shouldScrollToBottom,
    resetScrollToBottom,
    newMessagesCount,
    resetNewMessagesCount,
    setIsAtBottom,
    triggerScrollToBottom,
    highlightedMessageId,
    setHighlightedMessageId,
  } = useChatStore();
  const {
    mutate: markMessagesAsRead,
  } = useMarkMessageAsRead();
  const {
    data: historyData,
    isLoading: isHistoryLoading,
    isError: isHistoryError,
    fetchNextPage: fetchNextHistoryPage,
    hasNextPage: hasMoreHistory,
    isFetchingNextPage: isFetchingNextHistoryPage,
    fetchPreviousPage: fetchPreviousHistoryPage,
    hasPreviousPage: hasNewerHistory,
    isFetchingPreviousPage: isFetchingPreviousHistoryPage,
  } = useMessages(selectedConversation?._id, !searchQuery.trim());
  const normalizedSearchQuery = searchQuery.trim();
  const debouncedSearchQuery = useDebounce(normalizedSearchQuery, 350);
  const isSearching = normalizedSearchQuery.length > 0;
  const isWaitingForSearch = normalizedSearchQuery !== debouncedSearchQuery;
  const {
    data: searchData,
    isLoading: isSearchLoading,
    isError: isSearchError,
    fetchNextPage: fetchNextSearchPage,
    hasNextPage: hasMoreSearchResults,
    isFetchingNextPage: isFetchingNextSearchPage,
  } = useSearchMessages(debouncedSearchQuery, selectedConversation?._id);
  const isLoading = isSearching
    ? isWaitingForSearch || isSearchLoading
    : isHistoryLoading;
  const isError = isSearching ? isSearchError : isHistoryError;
  const fetchNextPage = isSearching
    ? fetchNextSearchPage
    : fetchNextHistoryPage;
  const hasNextPage = isSearching ? hasMoreSearchResults : hasMoreHistory;
  const isFetchingNextPage = isSearching
    ? isFetchingNextSearchPage
    : isFetchingNextHistoryPage;
  const {
    containerRef,
    topRef,
    bottomRef,
    scrollToBottom,
  } = useAutoScroll(
    shouldScrollToBottom,
    resetScrollToBottom
  );
  const previousConversationIdRef = useRef<string | null>(null);
  const jumpingToMessageRef = useRef(false);
  const loadingOlderRef = useRef(false);
  const loadingNewerRef = useRef(false);
  const userScrolledDownRef = useRef(false);
  useEffect(() => {
    const conversationId = selectedConversation?._id;

    if (!conversationId) return;

    if (
      previousConversationIdRef.current === conversationId
    ) {
      return;
    }

    previousConversationIdRef.current = conversationId;

    markMessagesAsRead(conversationId);
  }, [
    selectedConversation?._id,
    markMessagesAsRead,
  ]);
useEffect(() => {
  if (!highlightedMessageId || isLoading || isFetchingNextPage) return;

  const findAndScrollToMessage = () => {
    const messageElement = document.querySelector(
      `[data-message-id="${highlightedMessageId}"]`
    );

    if (messageElement) {
      messageElement.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });

      messageElement.classList.add("message-highlight");

      const timeout = setTimeout(() => {
        messageElement.classList.remove("message-highlight");
        setHighlightedMessageId(null);
        jumpingToMessageRef.current = false;
      }, 1500);

      return () => {
        clearTimeout(timeout);
        messageElement.classList.remove("message-highlight");
      };
    }

    if (hasNextPage) {
      jumpingToMessageRef.current = true;
      fetchNextPage().then((result) => {
        if (result.isError) {
          setHighlightedMessageId(null);
          jumpingToMessageRef.current = false;
        }
      });
    } else if (!hasNextPage) {
      setHighlightedMessageId(null);
      jumpingToMessageRef.current = false;
    }
  };

  const frame = requestAnimationFrame(findAndScrollToMessage);

  return () => {
    cancelAnimationFrame(frame);
  };
}, [
  highlightedMessageId,
  isLoading,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  setHighlightedMessageId,
]);
  // Merge all pages
  const messages = useMemo<Message[]>(() => {
    if (isSearching) {
      return (
        searchData?.pages
          .flatMap((page) => page.results)
          .slice()
          .reverse()
          .map(({ conversation, ...message }) => ({
            ...message,
            conversation: conversation._id,
            replyTo: null,
          })) ?? []
      );
    }

    const seen = new Set<string>();

    return (
      historyData?.pages
        .slice()
        .reverse()
        .flatMap((page) => page.messages)
        .filter((message) => {
          if (!message?._id) return false;
          if (seen.has(message._id)) return false;
          seen.add(message._id);
          return true;
        }) ?? []
    );
  }, [historyData, isSearching, searchData]);
  const hasScrolledInitially = useRef(false);
  const lastScrolledSearchQueryRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isSearching) {
      lastScrolledSearchQueryRef.current = null;
      return;
    }

    if (
      isLoading ||
      !messages.length ||
      lastScrolledSearchQueryRef.current === debouncedSearchQuery
    ) {
      return;
    }

    lastScrolledSearchQueryRef.current = debouncedSearchQuery;
    requestAnimationFrame(() => scrollToBottom("auto"));
  }, [
    debouncedSearchQuery,
    isLoading,
    isSearching,
    messages.length,
    scrollToBottom,
  ]);

  /**
   * Infinite Scroll
   */

  useEffect(() => {
    if (!selectedConversation) return;

    if (isLoading) return;

    if (!messages.length) return;

    if (hasScrolledInitially.current) return;

    if (highlightedMessageId) {
      hasScrolledInitially.current = true;
      return;
    }

    requestAnimationFrame(() => {
      scrollToBottom("auto");
      hasScrolledInitially.current = true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedConversation?._id,
    isLoading,
    messages.length,
    scrollToBottom,
    highlightedMessageId,
  ]);
  useEffect(() => {
    const viewport = containerRef.current;
    const topSentinel = topRef.current;

    if (!viewport || !topSentinel || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
          if (!entry.isIntersecting) {
            loadingOlderRef.current = false;
            return;
          }

        if (
          hasNextPage &&
            !isFetchingNextPage &&
          !loadingOlderRef.current
        ) {
          loadingOlderRef.current = true;
          const viewportTop = viewport.getBoundingClientRect().top;
          const visibleAnchor = Array.from(
            viewport.querySelectorAll<HTMLElement>("[data-message-id]")
          ).find((message) => {
            return message.getBoundingClientRect().bottom > viewportTop;
          });
          const anchorId = visibleAnchor?.dataset.messageId;
          const anchorTop = visibleAnchor?.getBoundingClientRect().top;

          fetchNextPage().then((result) => {
            if (result.isError) {
              loadingOlderRef.current = false;
              return;
            }

            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                const currentViewport = containerRef.current;
                if (currentViewport && anchorId && anchorTop !== undefined) {
                  const currentAnchor = Array.from(
                    currentViewport.querySelectorAll<HTMLElement>(
                      "[data-message-id]"
                    )
                  ).find((message) => message.dataset.messageId === anchorId);

                  if (currentAnchor) {
                    currentViewport.scrollTop +=
                      currentAnchor.getBoundingClientRect().top - anchorTop;
                  }
                }
                loadingOlderRef.current = false;
              });
            });
          });
        }
      },
      {
        root: viewport,
        rootMargin: "100px 0px 0px 0px",
      }
    );

    observer.observe(topSentinel);

    return () => observer.disconnect();
  }, [
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    containerRef,
    topRef,
  ]);

  useEffect(() => {
    const viewport = containerRef.current;
    if (!viewport) return;
    const onUserIntent = () => {
      userScrolledDownRef.current = true;
      if (
        isSearching ||
        !hasNewerHistory ||
        isFetchingPreviousHistoryPage ||
        loadingNewerRef.current
      ) {
        return;
      }
      const distanceFromBottom =
        viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
      if (distanceFromBottom < 100) {
        loadingNewerRef.current = true;
        fetchPreviousHistoryPage().then((result) => {
          if (result.isError) {
            loadingNewerRef.current = false;
            return;
          }
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              loadingNewerRef.current = false;
            });
          });
        });
      }
    };
    viewport.addEventListener("wheel", onUserIntent, { passive: true });
    viewport.addEventListener("touchmove", onUserIntent, { passive: true });
    return () => {
      viewport.removeEventListener("wheel", onUserIntent);
      viewport.removeEventListener("touchmove", onUserIntent);
    };
  }, [
    containerRef,
    isSearching,
    hasNewerHistory,
    isFetchingPreviousHistoryPage,
    fetchPreviousHistoryPage,
  ]);

  useEffect(() => {
    userScrolledDownRef.current = false;
  }, [selectedConversation?._id, highlightedMessageId]);

  useEffect(() => {
    if (isSearching) return;
    const viewport = containerRef.current;
    const bottomSentinel = bottomRef.current;

    if (!viewport || !bottomSentinel || isFetchingPreviousHistoryPage) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          loadingNewerRef.current = false;
          return;
        }

        if (!userScrolledDownRef.current) return;

        if (
          hasNewerHistory &&
          !isFetchingPreviousHistoryPage &&
          !loadingNewerRef.current
        ) {
          loadingNewerRef.current = true;
          fetchPreviousHistoryPage().then((result) => {
            if (result.isError) {
              loadingNewerRef.current = false;
              return;
            }
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                loadingNewerRef.current = false;
              });
            });
          });
        }
      },
      {
        root: viewport,
        rootMargin: "0px 0px 100px 0px",
      }
    );

    observer.observe(bottomSentinel);

    return () => observer.disconnect();
  }, [
    isSearching,
    fetchPreviousHistoryPage,
    hasNewerHistory,
    isFetchingPreviousHistoryPage,
    containerRef,
    bottomRef,
  ]);

  /**
   * Scroll to bottom when conversation changes
   */

  useEffect(() => {
    hasScrolledInitially.current = false;
    loadingOlderRef.current = false;
    loadingNewerRef.current = false;
  }, [selectedConversation?._id]);
  const getMessageDateLabel = (date: string) => {
    const messageDate = new Date(date);
    if (isToday(messageDate)) {
      return "Today";
    }
    if (isYesterday(messageDate)) {
      return "Yesterday";
    }
    return format(messageDate, "dd MMMM yyyy");
  }
  if (!selectedConversation) return null;

  if (isLoading) {
    const bubbleSkeletons = [
      { own: false, width: "w-48 sm:w-64" },
      { own: true, width: "w-40 sm:w-56" },
      { own: false, width: "w-56 sm:w-72" },
      { own: false, width: "w-36 sm:w-44" },
      { own: true, width: "w-52 sm:w-64" },
      { own: true, width: "w-32 sm:w-40" },
    ];

    return (
      <div
        className="flex min-h-0 flex-1 flex-col justify-end gap-3 overflow-hidden bg-muted/15 px-4 py-5 md:px-6"
        role="status"
        aria-label="Loading messages"
      >
        {bubbleSkeletons.map((item, index) => (
          <div
            key={index}
            className={`flex ${item.own ? "justify-end" : "justify-start"}`}
          >
            <Skeleton
              className={`h-11 rounded-2xl ${item.width} ${
                item.own ? "rounded-br-sm" : "rounded-bl-sm"
              }`}
            />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className="flex min-h-0 flex-1 items-center justify-center bg-muted/15 px-4"
        role="alert"
      >
        <div className="flex max-w-xs flex-col items-center gap-2 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertCircle className="size-6" />
          </div>
          <p className="text-sm font-medium text-destructive">
            Unable to load messages
          </p>
          <p className="text-xs text-muted-foreground">
            Something went wrong while fetching this conversation.
          </p>
        </div>
      </div>
    );
  }

  if (isSearching && !messages.length) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center bg-muted/15 px-4">
        <div className="flex max-w-xs flex-col items-center gap-2 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <SearchX className="size-6" />
          </div>
          <p className="text-sm font-medium">No matching messages</p>
          <p className="text-xs text-muted-foreground">
            Try a different keyword or clear your search.
          </p>
        </div>
      </div>
    );
  }

  if (!messages.length) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center bg-muted/15 px-4">
        <div className="flex max-w-xs flex-col items-center gap-2 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <MessageCircle className="size-6" />
          </div>
          <p className="text-sm font-medium">No messages yet</p>
          <p className="text-xs text-muted-foreground">
            Send a message below to start the conversation.
          </p>
        </div>
      </div>
    );
  }

  return (
    <MessageScrollerProvider autoScroll={false}>
      <MessageScroller className="min-h-0 flex-1 bg-muted/15">
        <MessageScrollerViewport
          ref={containerRef}
          className="scrollbar-thin"
          onScroll={(event) => {
            const viewport = event.currentTarget;
            const isAtBottom =
              viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < 120;
            setIsAtBottom(isAtBottom);

            if (isAtBottom) {
              resetNewMessagesCount();
            }
          }}
        >
          <MessageScrollerContent
            className="gap-3 px-4 py-5 md:px-6"
            spacerClassName="flex-1"
          >
            <div
              ref={topRef}
              className="h-px w-full shrink-0"
              aria-hidden="true"
            />

            {isSearching && (
              <p className="text-center text-xs text-muted-foreground">
                {searchData?.pages[0]?.totalResults ?? 0} matching message
                {(searchData?.pages[0]?.totalResults ?? 0) === 1 ? "" : "s"}
              </p>
            )}

            {isFetchingNextPage && (
              <Marker variant="separator" className="py-2">
                <MarkerContent>
                  {isSearching
                    ? "Loading more matching messages..."
                    : "Loading older messages..."}
                </MarkerContent>
              </Marker>
            )}

            {messages.map((message, index) => {
              const currentDate = new Date(message.createdAt);
              const previousMessage = messages[index - 1];
              const previousDate = previousMessage
                ? new Date(previousMessage.createdAt)
                : null;
              const isNewDate =
                !previousDate ||
                currentDate.toDateString() !== previousDate.toDateString();

              return (
                <MessageScrollerItem
                  key={message._id}
                  messageId={message._id}
                  className="w-full"
                >
                  {isNewDate && (
                    <DateSeparator
                      label={getMessageDateLabel(message.createdAt)}
                    />
                  )}
                  <MessageBubble message={message} />
                </MessageScrollerItem>
              );
            })}

            {isFetchingPreviousHistoryPage && !isSearching && (
              <Marker variant="separator" className="py-2">
                <MarkerContent>Loading newer messages...</MarkerContent>
              </Marker>
            )}

            <div
              ref={bottomRef}
              className="h-px w-full shrink-0"
              aria-hidden="true"
            />
          </MessageScrollerContent>
        </MessageScrollerViewport>
        {newMessagesCount === 0 && (
          <MessageScrollerButton
            direction="end"
            aria-label="Scroll to latest message"
          />
        )}
        <NewMessageIndicator
          count={newMessagesCount}
          onClick={() => {
            resetNewMessagesCount();
            triggerScrollToBottom();
          }}
        />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}