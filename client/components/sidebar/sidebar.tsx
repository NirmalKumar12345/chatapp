import ConversationList from "./conversationList";
import LogoutButton from "./logoutButton";
import SidebarHeader from "./sidebarHeader";
import UnifiedSearch from "./unifiedSearch";

export default function Sidebar() {
  return (
    <aside className="flex h-full flex-col">
      <SidebarHeader />

      <div className="border-b px-3 py-2.5">
        <UnifiedSearch />
      </div>

      <div className="flex-1 overflow-y-auto">
        <ConversationList />
      </div>

      <div className="border-t px-4 py-3">
        <LogoutButton />
      </div>
    </aside>
  );
}
