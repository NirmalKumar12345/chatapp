"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMarkMessageAsRead } from "@/hooks/messages/useMarkMessageAsRead";
import { useClearConversationNotifications } from "@/hooks/notifications/useNotifications";
import { useMessages } from "@/hooks/messages/useMessages";
import { useSearchMessages } from "@/hooks/messages/useSearchMessages";
import { useDebounce } from "@/hooks/common/useDebounce";
import { useChatStore } from "@/store/chatStore";
import { Message } from "@/types/message";
import MessageBubble from "./messageBubble";
import { useAutoScroll } from "@/hooks/messages/useAutoScroll";
import { format, isToday, isYesterday } from "date-fns";
import { AlertCircle, ChevronDown, ChevronUp, MessageCircle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { getMessage } from "@/services/message.service";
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
  const { mutate: clearConversationNotifications } =
    useClearConversationNotifications();
  const queryClient = useQueryClient();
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
  } = useMessages(selectedConversation?._id);
  const normalizedSearchQuery = searchQuery.trim();
  const debouncedSearchQuery = useDebounce(normalizedSearchQuery, 350);
  const isSearching = normalizedSearchQuery.length > 0;
  const {
    data: searchData,
    isLoading: isSearchLoading,
    fetchNextPage: fetchNextSearchPage,
    hasNextPage: hasMoreSearchResults,
    isFetchingNextPage: isFetchingNextSearchPage,
  } = useSearchMessages(debouncedSearchQuery, selectedConversation?._id);
  const isSearchDebouncePending = normalizedSearchQuery !== debouncedSearchQuery;
  const isLoading = isHistoryLoading;
  const isError = isHistoryError;
  const fetchNextPage = fetchNextHistoryPage;
  const hasNextPage = hasMoreHistory;
  const isFetchingNextPage = isFetchingNextHistoryPage;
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
    clearConversationNotifications(conversationId);
  }, [
    selectedConversation?._id,
    markMessagesAsRead,
    clearConversationNotifications,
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
  // Merge all history pages (always — search is an overlay, not a replacement)
  const messages = useMemo<Message[]>(() => {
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
  }, [historyData]);

  // Flat list of search matches (desc order from server: newest match first)
  const matchesFlat = useMemo(
    () => searchData?.pages.flatMap((page) => page.results) ?? [],
    [searchData]
  );
  const matchIds = useMemo(
    () => new Set(matchesFlat.map((match) => match._id)),
    [matchesFlat]
  );
  const hasScrolledInitially = useRef(false);
  const lastSearchKeyRef = useRef<string | null>(null);
  const [matchIndex, setMatchIndex] = useState(0);

  useEffect(() => {
    if (!isSearching) {
      lastSearchKeyRef.current = null;
      return;
    }
    const key = `${selectedConversation?._id}:${debouncedSearchQuery}`;
    if (lastSearchKeyRef.current === key || !matchesFlat.length) return;
    lastSearchKeyRef.current = key;
    setMatchIndex(0);
  }, [
    isSearching,
    debouncedSearchQuery,
    selectedConversation?._id,
    matchesFlat.length,
  ]);

  useEffect(() => {
    if (!isSearching || !matchesFlat.length) return;
    const target = matchesFlat[matchIndex];
    if (!target) return;
    requestAnimationFrame(() => {
      const el = document.querySelector(
        `[data-message-id="${target._id}"]`
      );
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("message-highlight");
        setTimeout(() => el.classList.remove("message-highlight"), 1500);
      } else {
        const before = new Date(
          new Date(target.createdAt).getTime() + 1
        ).toISOString();
        queryClient
          .fetchQuery({
            queryKey: ["messages", selectedConversation?._id, "jump", target._id],
            queryFn: () =>
              getMessage(selectedConversation!._id, 1, before),
          })
          .then((seedPage) => {
            queryClient.setQueryData(
              ["messages", selectedConversation?._id],
              {
                pages: [seedPage],
                pageParams: [
                  { direction: "older", cursor: before },
                ],
              }
            );
            setHighlightedMessageId(target._id);
          })
          .catch(() => {});
      }
    });
  }, [
    matchIndex,
    isSearching,
    matchesFlat,
    selectedConversation,
    setHighlightedMessageId,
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
    hasNewerHistory,
    isFetchingPreviousHistoryPage,
    fetchPreviousHistoryPage,
  ]);

  useEffect(() => {
    userScrolledDownRef.current = false;
  }, [selectedConversation?._id, highlightedMessageId]);

  useEffect(() => {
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

  const totalMatches = searchData?.pages[0]?.totalResults ?? matchesFlat.length;
  const hasMoreOlderMatches = Boolean(hasMoreSearchResults);
  const handlePrevMatch = () => {
    if (matchIndex < matchesFlat.length - 1) {
      setMatchIndex((i) => i + 1);
      return;
    }
    if (hasMoreOlderMatches && !isFetchingNextSearchPage) {
      const previousLength = matchesFlat.length;
      fetchNextSearchPage().then((result) => {
        if (result.isError) return;
        const nextLength =
          result.data?.pages.flatMap((p) => p.results).length ?? 0;
        if (nextLength > previousLength) setMatchIndex(previousLength);
      });
    }
  };
  const handleNextMatch = () => {
    if (matchIndex > 0) setMatchIndex((i) => i - 1);
  };

  return (
    <MessageScrollerProvider autoScroll={false}>
      <MessageScroller className="min-h-0 flex-1 bg-muted/15">
        {isSearching &&
          matchesFlat.length === 0 &&
          !isSearchLoading &&
          !isSearchDebouncePending && (
            <div className="pointer-events-none absolute left-1/2 top-3 z-40 -translate-x-1/2">
              <div className="pointer-events-auto rounded-full border border-border/70 bg-background/95 px-3 py-1 text-xs font-medium text-muted-foreground shadow-md backdrop-blur-md">
                No matches for &ldquo;{debouncedSearchQuery}&rdquo;
              </div>
            </div>
          )}
        {isSearching && matchesFlat.length > 0 && (
          <div className="pointer-events-none absolute left-1/2 top-3 z-40 -translate-x-1/2">
            <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-border/70 bg-background/95 px-2 py-1 text-xs font-medium shadow-md backdrop-blur-md">
              <button
                type="button"
                onClick={handlePrevMatch}
                disabled={
                  matchIndex >= matchesFlat.length - 1 && !hasMoreOlderMatches
                }
                aria-label="Previous (older) match"
                className="flex size-6 cursor-pointer items-center justify-center rounded-full hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronUp className="size-4" />
              </button>
              <span className="min-w-[56px] text-center tabular-nums">
                {matchIndex + 1} of {totalMatches}
              </span>
              <button
                type="button"
                onClick={handleNextMatch}
                disabled={matchIndex === 0}
                aria-label="Next (newer) match"
                className="flex size-6 cursor-pointer items-center justify-center rounded-full hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronDown className="size-4" />
              </button>
            </div>
          </div>
        )}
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

            {isFetchingNextPage && (
              <Marker variant="separator" className="py-2">
                <MarkerContent>Loading older messages...</MarkerContent>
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
                  <MessageBubble
                    message={message}
                    highlight={
                      isSearching && matchIds.has(message._id)
                        ? debouncedSearchQuery
                        : undefined
                    }
                  />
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