"use client";

import NewConversationDialog from "../chat/newConversationDialog";
import DesktopNotificationSettings from "../notifications/desktopNotificationSettings";
import NotificationDialog from "../notifications/notificationDialog";
import ThemeToggle from "../theme/themeToggle";
import ProfileDialog from "./profileDialog";

export default function SidebarHeader() {
  return (
    <div className="flex items-center justify-between gap-2 border-b px-4 py-1.5">
      <ProfileDialog />
      <div className="flex shrink-0 items-center gap-1">
        <ThemeToggle />
        <DesktopNotificationSettings />
        <NotificationDialog />
        <NewConversationDialog />
      </div>
    </div>
  );
}