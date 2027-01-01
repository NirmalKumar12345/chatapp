import { getMessage } from "@/services/message.service"
import { useInfiniteQuery } from "@tanstack/react-query"

export type MessagesPageParam =
    | { direction: "initial" }
    | { direction: "older"; cursor: string }
    | { direction: "newer"; cursor: string };

const INITIAL_PAGE_PARAM: MessagesPageParam = { direction: "initial" };

export const useMessages = (
    conversationId?: string,
    enabled = true
)=>{
    return useInfiniteQuery({
        queryKey: ['messages',conversationId],
        queryFn: ({pageParam}) => {
            const p = pageParam as MessagesPageParam;
            if (p.direction === "older") return getMessage(conversationId!, 1, p.cursor);
            if (p.direction === "newer") return getMessage(conversationId!, 1, undefined, p.cursor);
            return getMessage(conversationId!, 1);
        },
        enabled: !!conversationId && enabled,
        initialPageParam: INITIAL_PAGE_PARAM,
        staleTime: Infinity,
        refetchOnMount: false,
        refetchOnWindowFocus: false,
        getNextPageParam: (lastPage): MessagesPageParam | undefined => {
            if (!lastPage.hasOlder) return undefined;
            const oldestTs = lastPage.messages[0]?.createdAt;
            return oldestTs ? { direction: "older", cursor: oldestTs } : undefined;
        },
        getPreviousPageParam: (firstPage): MessagesPageParam | undefined => {
            if (!firstPage.hasNewer) return undefined;
            const newestTs = firstPage.messages[firstPage.messages.length - 1]?.createdAt;
            return newestTs ? { direction: "newer", cursor: newestTs } : undefined;
        },
    })
}
