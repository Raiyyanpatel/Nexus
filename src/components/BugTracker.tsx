import { useState } from "react";
import { Bug, ExternalLink, Plus } from "lucide-react";
import { JiraBug, PageProps } from "../types";

const createId = (prefix: string) => `${prefix}-${Math.random().toString(16).slice(2, 10)}`;

export default function BugTracker({ state, setState, notify }: Readonly<PageProps>) {
  const [newKey, setNewKey] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newPriority, setNewPriority] = useState<JiraBug["priority"]>("P2");
  const [newComponent, setNewComponent] = useState("");
  const [newUrl, setNewUrl] = useState("");

  const addBug = () => {
    if (!newKey.trim() || !newTitle.trim()) {
      notify("error", "Bug key and title are required");
      return;
    }
    if (!newComponent) {
      notify("error", "Select a component");
      return;
    }

    const bug: JiraBug = {
      id: createId("bug"),
      jiraKey: newKey,
      title: newTitle,
      url: newUrl || "https://jira.example.com/browse/" + newKey,
      status: "Open",
      priority: newPriority,
      affectedComponentId: newComponent
    };

    setState((prev) => ({
      ...prev,
      jiraBugs: [bug, ...prev.jiraBugs]
    }));

    setNewKey("");
    setNewTitle("");
    setNewComponent("");
    setNewUrl("");
    notify("success", "Bug linked");
  };

  const priorityColors: Record<string, string> = {
    P0: "bg-rose-100 text-rose-700",
    P1: "bg-orange-100 text-orange-700",
    P2: "bg-amber-100 text-amber-700",
    P3: "bg-slate-100 text-slate-600"
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white p-6 shadow-card">
        <div className="flex items-center gap-2">
          <Bug size={18} className="text-slate-500" />
          <h3 className="text-lg font-semibold text-slate-900">Bug tracker</h3>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-5">
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="Jira key"
            value={newKey}
            onChange={(event) => setNewKey(event.target.value)}
          />
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm md:col-span-2"
            placeholder="Bug title"
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
          />
          <select
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            value={newPriority}
            onChange={(event) => setNewPriority(event.target.value as JiraBug["priority"])}
          >
            {"P0 P1 P2 P3".split(" ").map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
          <select
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            value={newComponent}
            onChange={(event) => setNewComponent(event.target.value)}
          >
            <option value="">Component</option>
            {state.components.map((component) => (
              <option key={component.id} value={component.id}>
                {component.name}
              </option>
            ))}
          </select>
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm md:col-span-3"
            placeholder="External link (optional)"
            value={newUrl}
            onChange={(event) => setNewUrl(event.target.value)}
          />
          <button
            className="flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white md:col-span-2"
            onClick={addBug}
            type="button"
          >
            <Plus size={16} /> Link bug
          </button>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-card">
        <h3 className="text-lg font-semibold text-slate-900">Linked bugs</h3>
        <div className="mt-4 space-y-3">
          {state.jiraBugs.map((bug) => {
            const component = state.components.find(
              (component) => component.id === bug.affectedComponentId
            );
            return (
              <div
                key={bug.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{bug.title}</p>
                  <p className="text-xs text-slate-500">
                    {bug.jiraKey} - {component?.name ?? "Unknown"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      priorityColors[bug.priority]
                    }`}
                  >
                    {bug.priority}
                  </span>
                  <a
                    className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700"
                    href={bug.url}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Open <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
