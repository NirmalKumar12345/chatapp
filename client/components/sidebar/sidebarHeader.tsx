"use client";

import NewConversationDialog from "../chat/newConversationDialog";
import DesktopNotificationSettings from "../notifications/desktopNotificationSettings";
import NotificationDialog from "../notifications/notificationDialog";
import ProfileDialog from "./profileDialog";

export default function SidebarHeader() {
  return (
    <div className="flex items-center justify-between border-b px-4 py-1.5">
      <ProfileDialog />
      <div className="flex items-center gap-1">
        <DesktopNotificationSettings/>
        <NotificationDialog />
        <NewConversationDialog />
      </div>
    </div>
  );
}