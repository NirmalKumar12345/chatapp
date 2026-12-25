"use client";

import NewConversationDialog from "../chat/newConversationDialog";
import DesktopNotificationSettings from "../notifications/desktopNotificationSettings";
import NotificationDialog from "../notifications/notificationDialog";
import ThemeToggle from "../theme/themeToggle";
import ProfileDialog from "./profileDialog";

export default function SidebarHeader() {
  return (
    <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-sidebar/95 px-3.5 backdrop-blur-sm">
      <ProfileDialog />
      <div className="flex shrink-0 items-center gap-0.5">
        <ThemeToggle />
        <DesktopNotificationSettings />
        <NotificationDialog />
        <NewConversationDialog />
      </div>
    </div>
  );
}
