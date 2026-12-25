import ConversationList from "./conversationList";
import LogoutButton from "./logoutButton";
import SidebarHeader from "./sidebarHeader";
import UnifiedSearch from "./unifiedSearch";

export default function Sidebar() {
  return (
    <aside className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <SidebarHeader />

      <div className="border-b border-sidebar-border px-3 py-2.5">
        <UnifiedSearch />
      </div>

      <div className="flex-1 overflow-y-auto px-1">
        <ConversationList />
      </div>

      <div className="flex min-h-[60px] shrink-0 items-center border-t border-border/80 bg-sidebar/80 px-3 py-2.5">
        <LogoutButton />
      </div>
    </aside>
  );
}
