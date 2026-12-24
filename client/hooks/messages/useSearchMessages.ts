import { useInfiniteQuery } from "@tanstack/react-query";

import { searchMessages } from "@/services/message.service";

export const useSearchMessages = (
  query: string,
  conversationId?: string
) =>
  useInfiniteQuery({
    queryKey: ["messageSearch", conversationId ?? "all", query],
    queryFn: ({ pageParam = 1, signal }) =>
      searchMessages(query, pageParam, conversationId, signal),
    enabled: query.length > 0,
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
  });
