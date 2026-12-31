import { useCallback, useEffect, useRef } from "react";

export const useAutoScroll = (
  shouldScrollToBottom: boolean,
  resetScrollToBottom: () => void
) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(
    (behavior: ScrollBehavior = "smooth") => {
      bottomRef.current?.scrollIntoView({ behavior });
    },
    []
  );

  useEffect(() => {
    if (!shouldScrollToBottom) return;

    requestAnimationFrame(() => {
      scrollToBottom("smooth");
      resetScrollToBottom();
    });
  }, [shouldScrollToBottom, resetScrollToBottom, scrollToBottom]);

  return { containerRef, topRef, bottomRef, scrollToBottom };
};
