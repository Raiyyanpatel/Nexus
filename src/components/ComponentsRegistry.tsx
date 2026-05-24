import { useMemo, useState } from "react";
import { Layers, Plus } from "lucide-react";
import { BusinessComponent, PageProps, Team } from "../types";

const createId = (prefix: string) => `${prefix}-${Math.random().toString(16).slice(2, 10)}`;

function buildTree(components: BusinessComponent[], parentId?: string, depth = 0) {
  return components
    .filter((component) => component.parentId === parentId)
    .map((component) => ({
      component,
      depth,
      children: buildTree(components, component.id, depth + 1)
    }));
}

export default function ComponentsRegistry({ state, setState, notify }: Readonly<PageProps>) {
  const [selectedId, setSelectedId] = useState(state.components[0]?.id ?? "");
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newOwner, setNewOwner] = useState<Team>(state.currentTeam);
  const [newParent, setNewParent] = useState("");

  const tree = useMemo(() => buildTree(state.components), [state.components]);
  const selected = state.components.find((component) => component.id === selectedId) ?? null;

  const addComponent = () => {
    if (!newName.trim()) {
      notify("error", "Component name is required");
      return;
    }
    const component: BusinessComponent = {
      id: createId("cmp"),
      name: newName,
      description: newDescription,
      owner: newOwner,
      parentId: newParent || undefined,
      techStack: [],
      dependencies: []
    };
    setState((prev) => ({
      ...prev,
      components: [...prev.components, component]
    }));
    setNewName("");
    setNewDescription("");
    setNewParent("");
    notify("success", "Component added");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <section className="rounded-2xl bg-white p-6 shadow-card">
        <div className="flex items-center gap-2">
          <Layers size={18} className="text-slate-500" />
          <h3 className="text-lg font-semibold text-slate-900">Component tree</h3>
        </div>
        <div className="mt-4 space-y-2">
          {tree.map((node) => (
            <div key={node.component.id}>
              <button
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${
                  selectedId === node.component.id
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
                style={{ paddingLeft: `${node.depth * 16 + 12}px` }}
                onClick={() => setSelectedId(node.component.id)}
                type="button"
              >
                {node.component.name}
              </button>
              {node.children.map((child) => (
                <button
                  key={child.component.id}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${
                    selectedId === child.component.id
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                  style={{ paddingLeft: `${child.depth * 16 + 12}px` }}
                  onClick={() => setSelectedId(child.component.id)}
                  type="button"
                >
                  {child.component.name}
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-4">
          <div className="flex items-center gap-2">
            <Plus size={16} className="text-slate-500" />
            <h4 className="text-sm font-semibold text-slate-900">Add component</h4>
          </div>
          <div className="mt-3 space-y-2">
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Component name"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
            />
            <textarea
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Description"
              rows={3}
              value={newDescription}
              onChange={(event) => setNewDescription(event.target.value)}
            />
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={newOwner}
              onChange={(event) => setNewOwner(event.target.value as Team)}
            >
              {Object.values(Team).map((team) => (
                <option key={team} value={team}>
                  {team}
                </option>
              ))}
            </select>
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={newParent}
              onChange={(event) => setNewParent(event.target.value)}
            >
              <option value="">No parent</option>
              {state.components.map((component) => (
                <option key={component.id} value={component.id}>
                  {component.name}
                </option>
              ))}
            </select>
            <button
              className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
              onClick={addComponent}
              type="button"
            >
              Add component
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-card">
        <h3 className="text-lg font-semibold text-slate-900">Component detail</h3>
        {selected ? (
          <div className="mt-4 space-y-3 text-sm">
            <div>
              <p className="text-xs uppercase text-slate-500">Name</p>
              <p className="text-base font-semibold text-slate-900">{selected.name}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500">Description</p>
              <p className="text-sm text-slate-700">{selected.description}</p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <p className="text-xs uppercase text-slate-500">Owner</p>
                <p className="text-sm text-slate-700">{selected.owner ?? "Unassigned"}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-500">Tech stack</p>
                <p className="text-sm text-slate-700">
                  {selected.techStack?.join(", ") || "Not set"}
                </p>
              </div>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500">Dependencies</p>
              <p className="text-sm text-slate-700">
                {selected.dependencies?.length ? selected.dependencies.join(", ") : "None"}
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">Select a component to see details.</p>
        )}
      </section>
    </div>
  );
}
