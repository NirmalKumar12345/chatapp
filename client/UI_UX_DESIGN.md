# ChatApp Frontend — UI/UX Design & Functionality

## 1. Tech Stack & Design System

- **Framework:** Next.js 16 (App Router) with React 19 and TypeScript
- **Styling:** Tailwind CSS v4 (`@import "tailwindcss"`, `@theme inline` tokens in `app/globals.css`), `tw-animate-css`, and `shadcn/ui` (`@base-ui/react` primitives)
- **Typography:** `Geist` (`--font-geist-sans`) and `Geist Mono` (`--font-geist-mono`) via `next/font/google`
- **Icons & Motion:** `lucide-react` icons, `framer-motion` transitions on user search cards
- **Theme Engine:** `next-themes` (`ThemeProvider` in `components/providers/theme-provider.tsx`) using `class`-based dark mode (`@custom-variant dark (&:is(.dark *))`), `defaultTheme="system"`, and `enableSystem`
- **Notifications / Toasts:** `sonner` (`Toaster` in `components/ui/sonner.tsx`) synced with the active theme
- **State & Data:**
  - **Zustand:** `useAuthStore` (auth session, online users) and `useChatStore` (selected conversation, reply state, typing indicator, scroll & message highlight state)
  - **TanStack React Query:** Server state, infinite pagination for messages/notifications/search, and `AbortSignal` request cancellation

---

## 2. Routing & Authentication Flow

- **`/` (`app/page.tsx`):** Redirects to `/login`.
- **`/login` & `/register` (`app/(auth)/`):** Authentication routes using `react-hook-form` + `zod` validation.
- **`/chat` (`app/chat/layout.tsx`, `app/chat/page.tsx`):**
  - Wrapped in `ProtectedRoute` (`components/auth/ProtectedRoute.tsx`).
  - While authentication is being verified (`isLoading || !hasCheckedAuth`), displays a full-screen (`h-dvh`) skeleton shell mimicking the sidebar and main chat pane.
  - Unauthenticated users are redirected to `/login` (preserving `returnTo` unless triggered by manual logout).

---

## 3. Responsive Layout Architecture

Implemented in `components/chat/chatLayout.tsx` using `h-dvh overflow-hidden`:

- **Mobile (`< md`):**
  - Single-pane navigation: displays **only the Sidebar** when `selectedConversation` is `null`, and **only the Chat Area** when a conversation is selected.
  - `ChatHeader` renders a mobile-only **Back** button (`ArrowLeft`, `md:hidden`) that clears `selectedConversation` to return to the conversation list.
- **Tablet & Desktop (`md+`):**
  - Split-pane view: fixed-width Sidebar (`md:w-80 lg:w-96`) alongside a flexible main Chat Area (`min-w-0 flex-1`).

---

## 4. Theme Settings

- **Provider (`components/providers/theme-provider.tsx`):** Wraps the app in `app/layout.tsx` with `suppressHydrationWarning` on `<html>`.
- **Theme Switcher (`components/theme/themeToggle.tsx`):**
  - Placed in `SidebarHeader` with a Sun/Moon icon button and tooltip (`Theme settings`).
  - Dropdown menu with **Light**, **Dark**, and **System** options and an active checkmark.
- **Color Tokens (`app/globals.css`):** OKLCH CSS custom properties for `--background`, `--foreground`, `--card`, `--popover`, `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive`, `--border`, `--input`, `--ring`, and `--sidebar-*` across `:root` and `.dark`.

---

## 5. Sidebar & Unified Search

### Sidebar Structure (`components/sidebar/sidebar.tsx`)
1. **Header (`sidebarHeader.tsx`):**
   - `ProfileDialog`: Avatar, name, `@username`, and modal to view/edit profile (`name`, `username`, `bio`) and upload a profile photo (`jpeg`, `png`, `webp`).
   - Quick action buttons: `ThemeToggle`, `DesktopNotificationSettings`, `NotificationDialog`, and `NewConversationDialog`.
2. **Unified Search (`unifiedSearch.tsx`):**
   - **Single Input:** Left `Search` icon, dynamic placeholder & `aria-label` based on the active tab (`"Search people or messages..."`, `"Search messages..."`, `"Search people..."`), right clear (`X`) button, and `Escape` key support.
   - **Category Tabs:** Segmented `tablist` with **All**, **Messages**, and **People** tabs.
   - **Debounced & Cancellable Queries:** `350ms` debounce via `useDebounce`, passing React Query's `AbortSignal` to `searchUsers` and `searchMessages` so outdated requests are cancelled.
   - **Results Dropdown:**
     - **All tab:** Grouped into **People** (with count) and **Messages** (with total count and `"Load more messages"` pagination).
     - **Messages tab:** Message results with deduplicated sender/conversation title (single participant name for 1-to-1 chats; `Sender Name · Group Name` when group metadata/multiple participants exist), relative timestamp, 2-line preview, and `<mark>` keyword highlighting. Clicking a result opens the conversation and highlights/scrolls to the message.
     - **People tab:** User results with avatar, name, and `@username`. Clicking a user creates/opens the conversation via `useCreateConversation` and clears the search.
3. **Conversation List (`conversationList.tsx` & `conversationItem.tsx`):**
   - Displays avatar, online status dot (`onlineUsers`), participant name, last message preview, formatted time (`Today` time, `Yesterday`, or `dd/MM/yy`), and unread count badge (`+999` cap).
   - Supports deep-linking via `?conversationId=` query parameter from notifications.
4. **Footer:** `LogoutButton`.

---

## 6. Chat Area & Messaging UX

1. **Chat Header (`components/chat/chatHeader.tsx`):**
   - Mobile Back button (`md:hidden`), clickable participant avatar/name/status opening a Contact Profile dialog, live status (`Typing...`, `Online`, or `Last seen ...`), and an expandable in-conversation message search input.
2. **Message List (`components/chat/messageList.tsx`):**
   - Infinite scroll upward (`IntersectionObserver` on top sentinel) preserving scroll position when loading older pages.
   - Auto-scrolls to bottom on initial load/new conversation, tracks `isAtBottom`, and provides a `MessageScrollerButton` to jump to the latest message.
   - Groups messages by day with `DateSeparator` (`Today`, `Yesterday`, `dd MMMM yyyy`).
   - Supports jumping to and animating a highlight (`.message-highlight`) on `highlightedMessageId` (fetching older pages if needed).
   - Supports in-conversation search filtering when `searchQuery` is entered in `ChatHeader`.
3. **Message Bubble (`components/chat/messageBubble.tsx`):**
   - Aligns own messages to the right (`end`) and incoming messages to the left (`start`).
   - Supports **Reply** (clickable quoted message preview that jumps to the original message), **Copy**, **Edit** (inline textarea), and **Delete** via a dropdown menu.
   - Displays delivery/read status (`Check` / `CheckCheck`) and timestamp.
4. **Message Input (`components/chat/messageInput.tsx`):**
   - Displays a dismissible **Replying to** banner when `replyingTo` is set.
   - Emits `typing` / `stopTyping` Socket.IO events with a `1000ms` inactivity timeout.
   - Sends on `Enter` (without `Shift`) or clicking the Send button.

---

## 7. Notifications & Push Settings

- **In-App Notifications (`components/notifications/notificationDialog.tsx`, `notificationList.tsx`, `notificationItem.tsx`, `clearAllNotificationsDialog.tsx`):**
  - Bell trigger with unread count badge (`99+` cap).
  - Listens to `newNotification` socket events; shows browser `Notification` when the tab is hidden and desktop notifications are enabled.
  - Supports **Mark all read**, **Clear** (per notification), **Clear all** (with confirmation dialog), unread/read badges, and `"Load older notifications"` pagination.
  - Clicking a notification marks it as read and opens the corresponding conversation.
- **Desktop Push Settings (`components/notifications/desktopNotificationSettings.tsx`):**
  - Checks browser support (`Notification`, `serviceWorker`, `PushManager`) and current subscription status.
  - Allows enabling/disabling Web Push (VAPID + `/sw.js`) and sending a test notification.

---

## 8. Loading Skeletons & Empty/Error States

- **Skeletons (`components/ui/skeleton.tsx`):**
  - `ProtectedRoute`: Full-screen sidebar + chat area shell skeleton.
  - `ProfileDialog`: Avatar + name/username skeleton while auth/profile loads.
  - `ConversationList`: 7-row conversation item skeleton.
  - `MessageList`: 6 alternating incoming/outgoing message bubble skeletons.
  - `ChatHeader` Profile Dialog: 3-card contact detail skeleton.
  - `UnifiedSearch` & `SearchUserSkeleton`: Compact search result row skeletons.
  - `NotificationList`: 4-row notification item skeleton.
- **Empty & Error States:**
  - Consistent icon-badge + title + helper-text pattern across `EmptyChat`, `ConversationList`, `MessageList` (empty chat & empty search), `UnifiedSearch` (All/Messages/People empty & error states), `NotificationList`, and `SearchUserList` / `SearchBar`.
