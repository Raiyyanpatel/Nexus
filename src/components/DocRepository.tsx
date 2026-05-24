import { useMemo, useState } from "react";
import { FileText, Plus } from "lucide-react";
import { DocumentItem, PageProps, Team } from "../types";

const createId = (prefix: string) => `${prefix}-${Math.random().toString(16).slice(2, 10)}`;

export default function DocRepository({ state, setState, notify }: Readonly<PageProps>) {
  const [componentFilter, setComponentFilter] = useState("");
  const [selectedDocId, setSelectedDocId] = useState(state.documents[0]?.id ?? "");

  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newTags, setNewTags] = useState("");
  const [newComponent, setNewComponent] = useState("");
  const [newFigmaUrl, setNewFigmaUrl] = useState("");

  const filteredDocs = useMemo(() => {
    if (!componentFilter) {
      return state.documents;
    }
    return state.documents.filter((doc) => doc.linkedComponentId === componentFilter);
  }, [componentFilter, state.documents]);

  const selectedDoc = state.documents.find((doc) => doc.id === selectedDocId) ?? null;

  const updateDoc = (docId: string, updates: Partial<DocumentItem>) => {
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((doc) =>
        doc.id === docId
          ? { ...doc, ...updates, lastUpdated: new Date().toISOString() }
          : doc
      )
    }));
  };

  const createDoc = () => {
    if (!newTitle.trim()) {
      notify("error", "Document title is required");
      return;
    }
    if (!newComponent) {
      notify("error", "Document must link to a component");
      return;
    }

    const doc: DocumentItem = {
      id: createId("doc"),
      title: newTitle,
      category: newCategory || "General",
      content: "New document content.",
      lastUpdated: new Date().toISOString(),
      authorTeam: state.currentTeam,
      tags: newTags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      linkedComponentId: newComponent,
      figmaUrl: newFigmaUrl
    };

    setState((prev) => ({
      ...prev,
      documents: [doc, ...prev.documents]
    }));

    setSelectedDocId(doc.id);
    setNewTitle("");
    setNewCategory("");
    setNewTags("");
    setNewComponent("");
    setNewFigmaUrl("");
    notify("success", "Document created");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
      <section className="rounded-2xl bg-white p-6 shadow-card">
        <div className="flex items-center gap-2">
          <FileText size={18} className="text-slate-500" />
          <h3 className="text-lg font-semibold text-slate-900">Documents</h3>
        </div>
        <div className="mt-4">
          <select
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            value={componentFilter}
            onChange={(event) => setComponentFilter(event.target.value)}
          >
            <option value="">All components</option>
            {state.components.map((component) => (
              <option key={component.id} value={component.id}>
                {component.name}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-4 space-y-3">
          {filteredDocs.map((doc) => (
            <button
              key={doc.id}
              className={`w-full rounded-xl border border-slate-100 px-4 py-3 text-left ${
                selectedDocId === doc.id ? "bg-slate-900 text-white" : "bg-slate-50"
              }`}
              onClick={() => setSelectedDocId(doc.id)}
              type="button"
            >
              <p className="text-sm font-semibold">{doc.title}</p>
              <p className="text-xs opacity-70">{doc.category}</p>
            </button>
          ))}
        </div>

        <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-4">
          <div className="flex items-center gap-2">
            <Plus size={16} className="text-slate-500" />
            <h4 className="text-sm font-semibold text-slate-900">New document</h4>
          </div>
          <div className="mt-3 space-y-2">
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Title"
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
            />
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Category"
              value={newCategory}
              onChange={(event) => setNewCategory(event.target.value)}
            />
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Tags (comma separated)"
              value={newTags}
              onChange={(event) => setNewTags(event.target.value)}
            />
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={newComponent}
              onChange={(event) => setNewComponent(event.target.value)}
            >
              <option value="">Select component</option>
              {state.components.map((component) => (
                <option key={component.id} value={component.id}>
                  {component.name}
                </option>
              ))}
            </select>
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Figma URL (optional)"
              value={newFigmaUrl}
              onChange={(event) => setNewFigmaUrl(event.target.value)}
            />
            <button
              className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
              onClick={createDoc}
              type="button"
            >
              Create document
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-card">
        <h3 className="text-lg font-semibold text-slate-900">Viewer / Editor</h3>
        {selectedDoc ? (
          <div className="mt-4 space-y-4">
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={selectedDoc.title}
              onChange={(event) => updateDoc(selectedDoc.id, { title: event.target.value })}
            />
            <textarea
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              rows={8}
              value={selectedDoc.content}
              onChange={(event) => updateDoc(selectedDoc.id, { content: event.target.value })}
            />
            <div className="grid gap-3 md:grid-cols-2">
              <select
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={selectedDoc.linkedComponentId ?? ""}
                onChange={(event) =>
                  updateDoc(selectedDoc.id, {
                    linkedComponentId: event.target.value || undefined
                  })
                }
              >
                {state.components.map((component) => (
                  <option key={component.id} value={component.id}>
                    {component.name}
                  </option>
                ))}
              </select>
              <select
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={selectedDoc.authorTeam}
                onChange={(event) => updateDoc(selectedDoc.id, { authorTeam: event.target.value as Team })}
              >
                {Object.values(Team).map((team) => (
                  <option key={team} value={team}>
                    {team}
                  </option>
                ))}
              </select>
              <input
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={selectedDoc.tags.join(", ")}
                onChange={(event) =>
                  updateDoc(selectedDoc.id, {
                    tags: event.target.value
                      .split(",")
                      .map((tag) => tag.trim())
                      .filter(Boolean)
                  })
                }
              />
              <input
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={selectedDoc.figmaUrl ?? ""}
                onChange={(event) => updateDoc(selectedDoc.id, { figmaUrl: event.target.value })}
                placeholder="Figma URL"
              />
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">Select a document to view details.</p>
        )}
      </section>
    </div>
  );
}
