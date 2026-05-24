import { useMemo, useState } from "react";
import { ClipboardCheck, ShieldCheck } from "lucide-react";
import { PageProps, QACheckItem, Release } from "../types";

export default function ReleaseLog({ state, setState, notify }: Readonly<PageProps>) {
  const [componentFilter, setComponentFilter] = useState("");
  const [selectedReleaseId, setSelectedReleaseId] = useState(state.releases[0]?.id ?? "");

  const releases = useMemo(() => {
    if (!componentFilter) {
      return state.releases;
    }
    return state.releases.filter((release) => release.componentId === componentFilter);
  }, [componentFilter, state.releases]);

  const selectedRelease = releases.find((release) => release.id === selectedReleaseId) ?? null;
  const selectedComponent = selectedRelease
    ? state.components.find((component) => component.id === selectedRelease.componentId)
    : null;
  const linkedDocs = selectedRelease
    ? state.documents.filter((doc) => selectedRelease.linkedDocIds.includes(doc.id))
    : [];

  const updateRelease = (releaseId: string, updates: Partial<Release>) => {
    setState((prev) => ({
      ...prev,
      releases: prev.releases.map((release) =>
        release.id === releaseId ? { ...release, ...updates } : release
      )
    }));
  };

  const toggleChecklist = (item: QACheckItem) => {
    if (!selectedRelease) {
      return;
    }
    const updatedChecklist = selectedRelease.qaChecklist.map((check) =>
      check.id === item.id ? { ...check, done: !check.done } : check
    );
    updateRelease(selectedRelease.id, { qaChecklist: updatedChecklist });
  };

  const promoteRelease = () => {
    if (!selectedRelease) {
      return;
    }
    const allDone = selectedRelease.qaChecklist.every((item) => item.done);
    if (!allDone) {
      notify("error", "Complete QA checklist before release");
      return;
    }
    updateRelease(selectedRelease.id, { status: "Released" });
    notify("success", "Release promoted to Released");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <section className="rounded-2xl bg-white p-6 shadow-card">
        <div className="flex items-center gap-2">
          <ShieldCheck size={18} className="text-slate-500" />
          <h3 className="text-lg font-semibold text-slate-900">Release log</h3>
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
          {releases.map((release) => (
            <button
              key={release.id}
              className={`flex w-full flex-col gap-1 rounded-xl border border-slate-100 px-4 py-3 text-left ${
                selectedReleaseId === release.id ? "bg-slate-900 text-white" : "bg-slate-50"
              }`}
              onClick={() => setSelectedReleaseId(release.id)}
              type="button"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{release.title}</span>
                <span className="text-xs">{release.status}</span>
              </div>
              <span className="text-xs opacity-70">{release.version}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-card">
        <div className="flex items-center gap-2">
          <ClipboardCheck size={18} className="text-slate-500" />
          <h3 className="text-lg font-semibold text-slate-900">Release detail</h3>
        </div>
        {selectedRelease ? (
          <div className="mt-4 space-y-4">
            <div>
              <p className="text-xs uppercase text-slate-500">Component</p>
              <p className="text-sm text-slate-700">{selectedComponent?.name ?? "Unknown"}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500">Linked docs</p>
              <p className="text-sm text-slate-700">
                {linkedDocs.length
                  ? linkedDocs.map((doc) => doc.title).join(", ")
                  : "No docs linked"}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500">Description</p>
              <p className="text-sm text-slate-700">{selectedRelease.description}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500">QA checklist</p>
              <div className="mt-2 space-y-2">
                {selectedRelease.qaChecklist.map((item) => (
                  <button
                    key={item.id}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-sm ${
                      item.done
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-white text-slate-700"
                    }`}
                    onClick={() => toggleChecklist(item)}
                    type="button"
                  >
                    <span>{item.label}</span>
                    <span>{item.done ? "Done" : "Pending"}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">
              Release promotion rule: all QA checklist items must be complete.
            </div>
            <button
              className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
              onClick={promoteRelease}
              type="button"
            >
              Promote to Released
            </button>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">Select a release to see details.</p>
        )}
      </section>
    </div>
  );
}
