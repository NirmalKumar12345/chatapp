"use client";

import { format } from "date-fns";
import { SearchX } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useDebounce } from "@/hooks/common/useDebounce";
import { useSearchMessages } from "@/hooks/messages/useSearchMessages";
import { useConversations } from "@/hooks/conversations/useConversations";
import { useAuthStore } from "@/store/authStore";
import { useChatStore } from "@/store/chatStore";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getMessage } from "@/services/message.service";
import { MessageSearchResult, MessagesResponse } from "@/types/message";
import { useQueryClient } from "@tanstack/react-query";

export default function MessageSearch() {
  const [search, setSearch] = useState("");
  const query = search.trim();
  const debouncedQuery = useDebounce(query, 350);
  const {
    data,
    isError,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useSearchMessages(debouncedQuery);
  const { data: conversationsData } = useConversations();
  const userId = useAuthStore((state) => state.user?._id);
  const setSelectedConversation = useChatStore(
    (state) => state.setSelectedConversation
  );
  const queryClient = useQueryClient();
  const results = data?.pages.flatMap((page) => page.results) ?? [];
  const totalResults = data?.pages[0]?.totalResults ?? 0;
  const waitingForSearch = query !== debouncedQuery;

  const openMessage = async (result: MessageSearchResult) => {
    const conversation = conversationsData?.conversations.find(
      (item) => item._id === result.conversation._id
    );

    if (!conversation) {
      toast.error("Could not open that conversation. Please try again.");
      return;
    }

    const before = new Date(
      new Date(result.createdAt).getTime() + 1
    ).toISOString();

    try {
      const seedPage = await queryClient.fetchQuery<MessagesResponse>({
        queryKey: ["messages", conversation._id, "jump", result._id],
        queryFn: () => getMessage(conversation._id, 1, before),
      });

      queryClient.setQueryData(["messages", conversation._id], {
        pages: [seedPage],
        pageParams: [{ direction: "older", cursor: before }],
      });
    } catch {
      toast.error("Could not load that message.");
      return;
    }

    setSelectedConversation(conversation, result._id);
    setSearch("");
  };

  return (
    <div className="relative z-40">
      <Input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search all messages..."
        aria-label="Search all messages"
      />

      {query && (
        <div
          className="absolute left-0 right-0 top-full mt-1 max-h-80 overflow-y-auto rounded-lg border bg-popover text-popover-foreground shadow-lg"
          role="region"
          aria-label="Message search results"
        >
          {waitingForSearch || isLoading ? (
            <div
              className="space-y-3 p-3"
              role="status"
              aria-label="Searching messages"
            >
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Skeleton className="h-3 w-32" />
                    <Skeleton className="h-2.5 w-14" />
                  </div>
                  <Skeleton className="h-3.5 w-full" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <p className="p-3 text-sm text-destructive" role="alert">
              Could not search messages.
            </p>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center gap-1.5 px-4 py-6 text-center">
              <SearchX className="size-6 text-muted-foreground" />
              <p className="text-sm font-medium">No matching messages</p>
              <p className="text-xs text-muted-foreground">
                Try another word or phrase.
              </p>
            </div>
          ) : (
            <>
              <p className="border-b px-3 py-2 text-xs text-muted-foreground">
                {totalResults} result{totalResults === 1 ? "" : "s"}
              </p>
              {results.map((result) => {
                const otherParticipant =
                  result.conversation.participants.find(
                    (participant) => participant._id !== userId
                  );

                return (
                  <button
                    key={result._id}
                    type="button"
                    onClick={() => openMessage(result)}
                    className="block w-full border-b px-3 py-2 text-left last:border-b-0 hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium">
                        {result.sender.name} ·{" "}
                        {otherParticipant?.name ?? "Conversation"}
                      </span>
                      <time
                        dateTime={result.createdAt}
                        className="shrink-0 text-[10px] text-muted-foreground"
                      >
                        {format(
                          new Date(result.createdAt),
                          "MMM d, yyyy h:mm a"
                        )}
                      </time>
                    </span>
                    <span className="mt-1 block line-clamp-2 text-sm text-muted-foreground">
                      {result.text}
                    </span>
                  </button>
                );
              })}
              {hasNextPage && (
                <button
                  type="button"
                  onClick={() => fetchNextPage()}
                  disabled={isFetchingNextPage}
                  className="w-full px-3 py-2 text-sm font-medium text-primary hover:bg-accent disabled:opacity-60"
                >
                  {isFetchingNextPage ? "Loading more..." : "Load more"}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
