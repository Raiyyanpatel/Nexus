import { Network, Rows } from "lucide-react";
import { PageProps } from "../types";

export default function TraceabilityDashboard({ state }: Readonly<PageProps>) {
  const bugCounts = state.components.reduce<Record<string, number>>((acc, component) => {
    acc[component.id] = state.jiraBugs.filter(
      (bug) => bug.affectedComponentId === component.id && bug.status !== "Closed"
    ).length;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white p-6 shadow-card">
        <div className="flex items-center gap-2">
          <Network size={18} className="text-slate-500" />
          <h3 className="text-lg font-semibold text-slate-900">Traceability matrix</h3>
        </div>
        <p className="mt-2 text-sm text-slate-500">
          Impact to component to bug mapping for active risks and proposals.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2">Impact</th>
                <th className="px-4 py-2">Components</th>
                <th className="px-4 py-2">Open bugs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.impacts.map((impact) => (
                <tr key={impact.id} className="bg-white">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{impact.title}</p>
                    <p className="text-xs text-slate-500">{impact.type}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {impact.affectedComponentIds.map((componentId) => {
                        const component = state.components.find(
                          (item) => item.id === componentId
                        );
                        return (
                          <span
                            key={componentId}
                            className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600"
                          >
                            {component?.name ?? "Component"}
                          </span>
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {impact.affectedComponentIds.map((componentId) => (
                        <span
                          key={componentId}
                          className="rounded-full bg-rose-100 px-3 py-1 text-xs text-rose-700"
                        >
                          {bugCounts[componentId] ?? 0}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-card">
        <div className="flex items-center gap-2">
          <Rows size={18} className="text-slate-500" />
          <h3 className="text-lg font-semibold text-slate-900">Component to bug overview</h3>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {state.components.map((component) => (
            <div key={component.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">{component.name}</p>
              <p className="text-xs text-slate-500">Open bugs: {bugCounts[component.id] ?? 0}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
