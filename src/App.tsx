import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Boxes,
  Bug,
  FileText,
  GitBranch,
  LayoutDashboard,
  LineChart,
  Settings,
  ShieldCheck,
  Users,
  Workflow
} from "lucide-react";
import Dashboard from "./components/Dashboard";
import WorkManagement from "./components/WorkManagement";
import ImpactMapping from "./components/ImpactMapping";
import ComponentsRegistry from "./components/ComponentsRegistry";
import ReleaseLog from "./components/ReleaseLog";
import DocRepository from "./components/DocRepository";
import BugTracker from "./components/BugTracker";
import TraceabilityDashboard from "./components/TraceabilityDashboard";
import BusinessCalls from "./components/BusinessCalls";
import AdminPanel from "./components/AdminPanel";
import ToastHost from "./ui/ToastHost";
import { TEAM_OPTIONS } from "./constants";
import { storageService } from "./services/storage";
import { AppState, PageProps, Team, ToastMessage, ToastType } from "./types";

const navItems = [
  { key: "Dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "WorkManagement", label: "Work Management", icon: Workflow },
  { key: "ImpactMapping", label: "Impact Mapping", icon: GitBranch },
  { key: "ComponentsRegistry", label: "Components Registry", icon: Boxes },
  { key: "ReleaseLog", label: "Release Log", icon: ShieldCheck },
  { key: "DocRepository", label: "Doc Repository", icon: FileText },
  { key: "BugTracker", label: "Bug Tracker", icon: Bug },
  { key: "TraceabilityDashboard", label: "Traceability", icon: LineChart },
  { key: "BusinessCalls", label: "Business Calls", icon: Users },
  { key: "AdminPanel", label: "Admin Panel", icon: Settings }
] as const;

type PageKey = (typeof navItems)[number]["key"];

const pageMap: Record<PageKey, (props: PageProps) => JSX.Element> = {
  Dashboard,
  WorkManagement,
  ImpactMapping,
  ComponentsRegistry,
  ReleaseLog,
  DocRepository,
  BugTracker,
  TraceabilityDashboard,
  BusinessCalls,
  AdminPanel
};

export default function App() {
  const [state, setState] = useState<AppState>(() => storageService.load());
  const [activePage, setActivePage] = useState<PageKey>("Dashboard");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = (type: ToastType, message: string) => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    globalThis.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 4000);
  };

  const visibleNavItems = useMemo(() => {
    if (state.currentTeam === Team.AdminPM) {
      return navItems;
    }
    return navItems.filter((item) => item.key !== "AdminPanel");
  }, [state.currentTeam]);

  useEffect(() => {
    if (state.currentTeam !== Team.AdminPM && activePage === "AdminPanel") {
      setActivePage("Dashboard");
    }
  }, [activePage, state.currentTeam]);

  const Page = pageMap[activePage];

  const unreadCount = state.notifications.filter((item) => !item.read).length;

  const markAllRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((item) => ({ ...item, read: true }))
    }));
  };

  const updateTeam = (team: Team) => {
    setState((prev) => ({ ...prev, currentTeam: team }));
    notify("success", `Active team updated to ${team}`);
  };

  useEffect(() => {
    storageService.save(state);
  }, [state]);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <ToastHost toasts={toasts} onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))} />
      <aside className="fixed left-0 top-0 flex h-full w-60 flex-col border-r border-slate-200 bg-white p-6 shadow-soft md:w-64">
        <div className="mb-6">
          <div className="text-xl font-semibold tracking-tight text-slate-900">Nexus</div>
          <p className="text-xs text-slate-500">Product flow command center</p>
        </div>
        <nav className="flex-1 space-y-2">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.key;
            return (
              <button
                key={item.key}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                  isActive
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
                onClick={() => setActivePage(item.key)}
                type="button"
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="text-xs font-semibold uppercase text-slate-500">Team Selection</div>
          <select
            className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            value={state.currentTeam}
            onChange={(event) => updateTeam(event.target.value as Team)}
          >
            {TEAM_OPTIONS.map((team) => (
              <option key={team} value={team}>
                {team}
              </option>
            ))}
          </select>
        </div>
      </aside>

      <div className="ml-60 md:ml-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 shadow-soft">
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">Nexus Workspace</div>
            <h1 className="text-lg font-semibold text-slate-900">
              {visibleNavItems.find((item) => item.key === activePage)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600 md:block">
              Active team: {state.currentTeam}
            </div>
            <div className="relative">
              <button
                className="relative rounded-full border border-slate-200 p-2 text-slate-600 hover:text-slate-900"
                onClick={() => setNotificationsOpen((prev) => !prev)}
                type="button"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-semibold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 mt-3 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-card">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
                    <button
                      className="text-xs text-slate-500 hover:text-slate-700"
                      onClick={markAllRead}
                      type="button"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="mt-3 space-y-3">
                    {state.notifications.map((item) => (
                      <div key={item.id} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                        <div className="text-sm font-semibold text-slate-800">{item.title}</div>
                        <p className="text-xs text-slate-500">{item.body}</p>
                        <p className="mt-2 text-[10px] uppercase text-slate-400">{item.createdAt}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="p-6">
          <div className="mx-auto max-w-6xl animate-fade-in">
            <Page state={state} setState={setState} notify={notify} />
          </div>
        </main>
      </div>
    </div>
  );
}
