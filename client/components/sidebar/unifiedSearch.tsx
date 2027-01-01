"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { format } from "date-fns";
import {
  AlertCircle,
  LoaderCircle,
  MessageSquare,
  Search,
  SearchX,
  User,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDebounce } from "@/hooks/common/useDebounce";
import {
  useConversations,
  useCreateConversation,
} from "@/hooks/conversations/useConversations";
import { useSearchMessages } from "@/hooks/messages/useSearchMessages";
import { useSearchUsers } from "@/hooks/users/useSearchUsers";
import { useAuthStore } from "@/store/authStore";
import { useChatStore } from "@/store/chatStore";
import { getMessage } from "@/services/message.service";
import { MessageSearchResult, MessagesResponse } from "@/types/message";
import { User as UserType } from "@/types/user";
import { useQueryClient } from "@tanstack/react-query";

type SearchTab = "all" | "messages" | "people";

const SEARCH_TABS: { id: SearchTab; label: string; placeholder: string }[] = [
  { id: "all", label: "All", placeholder: "Search people or messages..." },
  { id: "messages", label: "Messages", placeholder: "Search messages..." },
  { id: "people", label: "People", placeholder: "Search people..." },
];

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function highlightMatch(text: string, query: string) {
  const trimmed = query.trim();
  if (!trimmed) return text;

  const regex = new RegExp(`(${escapeRegExp(trimmed)})`, "gi");
  const parts = text.split(regex);

  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <mark
        key={index}
        className="rounded-xs bg-primary/20 px-0.5 font-medium text-foreground dark:bg-primary/30"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

function getMessageResultTitle(
  result: MessageSearchResult,
  currentUserId?: string
) {
  const conversation = result.conversation as MessageSearchResult["conversation"] & {
    isGroup?: boolean;
    name?: string;
    groupName?: string;
  };

  const otherParticipants = conversation.participants.filter(
    (participant) => participant._id !== currentUserId
  );

  const isGroup =
    Boolean(conversation.isGroup) || conversation.participants.length > 2;

  if (isGroup) {
    const groupName =
      conversation.groupName ||
      conversation.name ||
      otherParticipants.map((p) => p.name).join(", ") ||
      "Group";

    return `${result.sender.name} · ${groupName}`;
  }

  return otherParticipants[0]?.name ?? result.sender.name;
}

function SearchResultsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2.5 p-3" role="status" aria-label="Searching">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-3">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3 w-44 max-w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function UnifiedSearch() {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<SearchTab>("all");
  const inputRef = useRef<HTMLInputElement>(null);

  const query = search.trim();
  const debouncedQuery = useDebounce(query, 350);
  const waitingForSearch = query.length > 0 && query !== debouncedQuery;

  const shouldSearchPeople = activeTab === "all" || activeTab === "people";
  const shouldSearchMessages = activeTab === "all" || activeTab === "messages";

  const {
    data: usersData,
    isLoading: isUsersLoading,
    isError: isUsersError,
  } = useSearchUsers(shouldSearchPeople ? debouncedQuery : "");

  const {
    data: messagesData,
    isLoading: isMessagesLoading,
    isError: isMessagesError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useSearchMessages(shouldSearchMessages ? debouncedQuery : "");

  const { data: conversationsData } = useConversations();
  const { mutate: createConversation, isPending: isCreatingConversation } =
    useCreateConversation();

  const userId = useAuthStore((state) => state.user?._id);
  const setSelectedConversation = useChatStore(
    (state) => state.setSelectedConversation
  );
  const queryClient = useQueryClient();

  const users = usersData?.users ?? [];
  const messages =
    messagesData?.pages.flatMap((page) => page.results) ?? [];
  const totalMessageResults = messagesData?.pages[0]?.totalResults ?? 0;

  const handleClear = () => {
    setSearch("");
    inputRef.current?.focus();
  };

  const handleSelectUser = (user: UserType) => {
    if (isCreatingConversation) return;
    createConversation(user._id, {
      onSuccess: () => {
        setSearch("");
      },
    });
  };

  const handleSelectMessage = async (result: MessageSearchResult) => {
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

  const isAllLoading =
    waitingForSearch || (isUsersLoading && isMessagesLoading);
  const isPeopleTabLoading = waitingForSearch || isUsersLoading;
  const isMessagesTabLoading = waitingForSearch || isMessagesLoading;

  const renderUserItem = (user: UserType) => (
    <button
      key={user._id}
      type="button"
      disabled={isCreatingConversation}
      onClick={() => handleSelectUser(user)}
      className="flex w-full cursor-pointer items-center gap-3 border-b border-border/50 px-3 py-2 text-left transition-colors last:border-b-0 hover:bg-accent focus-visible:bg-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
    >
      <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted ring-1 ring-border/50">
        {user.profilePic ? (
          <Image
            src={user.profilePic}
            alt={user.name}
            width={36}
            height={36}
            className="size-full object-cover"
          />
        ) : (
          <User className="size-4 text-muted-foreground" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{user.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          @{user.username}
        </p>
      </div>
    </button>
  );

  const renderMessageItem = (result: MessageSearchResult) => {
    const title = getMessageResultTitle(result, userId);

    return (
      <button
        key={result._id}
        type="button"
        onClick={() => handleSelectMessage(result)}
        className="block w-full cursor-pointer border-b border-border/50 px-3 py-2.5 text-left transition-colors last:border-b-0 hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
      >
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate text-sm font-medium text-foreground">
            {title}
          </span>
          <time
            dateTime={result.createdAt}
            className="shrink-0 text-[11px] text-muted-foreground/80"
          >
            {format(new Date(result.createdAt), "MMM d, h:mm a")}
          </time>
        </div>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {highlightMatch(result.text, debouncedQuery)}
        </p>
      </button>
    );
  };

  const renderLoadMoreMessages = () =>
    hasNextPage ? (
      <button
        type="button"
        onClick={() => fetchNextPage()}
        disabled={isFetchingNextPage}
        className="flex w-full cursor-pointer items-center justify-center gap-1.5 border-t border-border/50 px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none disabled:opacity-60"
      >
        {isFetchingNextPage ? (
          <>
            <LoaderCircle className="size-3.5 animate-spin" />
            Loading more...
          </>
        ) : (
          "Load more messages"
        )}
      </button>
    ) : null;

  return (
    <div className="relative z-40 space-y-2">
      {/* Single Search Input */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          ref={inputRef}
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && search) {
              event.preventDefault();
              handleClear();
            }
          }}
          placeholder={
            SEARCH_TABS.find((tab) => tab.id === activeTab)?.placeholder ??
            "Search people or messages..."
          }
          aria-label={
            SEARCH_TABS.find((tab) => tab.id === activeTab)?.placeholder ??
            "Search people or messages"
          }
          className="h-9 rounded-xl border-border/60 bg-background/70 pl-9 pr-8 text-sm shadow-none transition-colors hover:bg-background focus-visible:bg-background"
        />
        {search.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {/* Category Tabs using shadcn Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as SearchTab)}
      >
        <TabsList className="grid h-8 w-full grid-cols-3 bg-muted/60 p-0.5">
          {SEARCH_TABS.map((tab) => (
            <TabsTrigger key={tab.id} value={tab.id} className="h-7 text-xs">
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Search Results Dropdown */}
      {query.length > 0 && (
        <div
          role="region"
          aria-label={`${activeTab} search results`}
          className="absolute left-0 right-0 top-full mt-1.5 max-h-[min(26rem,calc(100dvh-11rem))] overflow-y-auto rounded-xl border border-border/80 bg-popover text-popover-foreground shadow-xl"
        >
          {activeTab === "all" && (
            <>
              {isAllLoading ? (
                <SearchResultsSkeleton rows={4} />
              ) : isUsersError && isMessagesError ? (
                <div
                  className="flex flex-col items-center gap-1.5 px-4 py-6 text-center"
                  role="alert"
                >
                  <AlertCircle className="size-5 text-destructive" />
                  <p className="text-sm font-medium text-destructive">
                    Search failed
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Could not load search results. Please try again.
                  </p>
                </div>
              ) : !isUsersLoading &&
                !isMessagesLoading &&
                users.length === 0 &&
                messages.length === 0 ? (
                <div className="flex flex-col items-center gap-1.5 px-4 py-6 text-center">
                  <SearchX className="size-6 text-muted-foreground" />
                  <p className="text-sm font-medium">No results found</p>
                  <p className="text-xs text-muted-foreground">
                    No people or messages matched &ldquo;{query}&rdquo;.
                  </p>
                </div>
              ) : (
                <>
                  {/* People Group */}
                  {(isUsersLoading || isUsersError || users.length > 0) && (
                    <div>
                      <div className="flex items-center justify-between border-b bg-muted/35 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <Users className="size-3.5" />
                          People
                        </span>
                        {!isUsersLoading && !isUsersError && (
                          <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                            {users.length}
                          </Badge>
                        )}
                      </div>
                      {isUsersLoading ? (
                        <SearchResultsSkeleton rows={2} />
                      ) : isUsersError ? (
                        <p
                          className="px-3 py-2 text-xs text-destructive"
                          role="alert"
                        >
                          Could not search people.
                        </p>
                      ) : (
                        users.map(renderUserItem)
                      )}
                    </div>
                  )}

                  {/* Messages Group */}
                  {(isMessagesLoading ||
                    isMessagesError ||
                    messages.length > 0) && (
                    <div>
                      <div className="flex items-center justify-between border-y bg-muted/35 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground first:border-t-0">
                        <span className="flex items-center gap-1.5">
                          <MessageSquare className="size-3.5" />
                          Messages
                        </span>
                        {!isMessagesLoading && !isMessagesError && (
                          <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                            {totalMessageResults}
                          </Badge>
                        )}
                      </div>
                      {isMessagesLoading ? (
                        <SearchResultsSkeleton rows={2} />
                      ) : isMessagesError ? (
                        <p
                          className="px-3 py-2 text-xs text-destructive"
                          role="alert"
                        >
                          Could not search messages.
                        </p>
                      ) : (
                        <>
                          {messages.map(renderMessageItem)}
                          {renderLoadMoreMessages()}
                        </>
                      )}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {activeTab === "messages" && (
            <>
              {isMessagesTabLoading ? (
                <SearchResultsSkeleton rows={3} />
              ) : isMessagesError ? (
                <p className="p-3 text-sm text-destructive" role="alert">
                  Could not search messages.
                </p>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center gap-1.5 px-4 py-6 text-center">
                  <SearchX className="size-6 text-muted-foreground" />
                  <p className="text-sm font-medium">No matching messages</p>
                  <p className="text-xs text-muted-foreground">
                    Try another word or phrase.
                  </p>
                </div>
              ) : (
                <>
                  <p className="border-b px-3 py-1.5 text-xs text-muted-foreground">
                    {totalMessageResults} result
                    {totalMessageResults === 1 ? "" : "s"}
                  </p>
                  {messages.map(renderMessageItem)}
                  {renderLoadMoreMessages()}
                </>
              )}
            </>
          )}

          {activeTab === "people" && (
            <>
              {isPeopleTabLoading ? (
                <SearchResultsSkeleton rows={3} />
              ) : isUsersError ? (
                <p className="p-3 text-sm text-destructive" role="alert">
                  Could not search people.
                </p>
              ) : users.length === 0 ? (
                <div className="flex flex-col items-center gap-1.5 px-4 py-6 text-center">
                  <SearchX className="size-6 text-muted-foreground" />
                  <p className="text-sm font-medium">No people found</p>
                  <p className="text-xs text-muted-foreground">
                    Try a different name or username.
                  </p>
                </div>
              ) : (
                <>
                  <p className="border-b px-3 py-1.5 text-xs text-muted-foreground">
                    {users.length} {users.length === 1 ? "person" : "people"}
                  </p>
                  {users.map(renderUserItem)}
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
