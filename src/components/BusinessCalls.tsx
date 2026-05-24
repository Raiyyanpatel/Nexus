import { useMemo, useState } from "react";
import { Handshake, Users } from "lucide-react";
import { STAKEHOLDERS } from "../constants";
import { BusinessCall, PageProps } from "../types";

export default function BusinessCalls({ state, setState, notify }: Readonly<PageProps>) {
  const [componentFilter, setComponentFilter] = useState("");
  const [selectedCallId, setSelectedCallId] = useState(state.businessCalls[0]?.id ?? "");

  const filteredCalls = useMemo(() => {
    if (!componentFilter) {
      return state.businessCalls;
    }
    return state.businessCalls.filter((call) =>
      call.componentIds.includes(componentFilter)
    );
  }, [componentFilter, state.businessCalls]);

  const selectedCall = filteredCalls.find((call) => call.id === selectedCallId) ?? null;

  const updateCall = (callId: string, updates: Partial<BusinessCall>) => {
    setState((prev) => ({
      ...prev,
      businessCalls: prev.businessCalls.map((call) =>
        call.id === callId ? { ...call, ...updates } : call
      )
    }));
  };

  const setApproval = (callId: string, stakeholder: string, status: "Approved" | "Rejected") => {
    const call = state.businessCalls.find((item) => item.id === callId);
    if (!call) {
      return;
    }

    const approvals = call.approvals.map((approval) =>
      approval.stakeholder === stakeholder ? { ...approval, status } : approval
    );

    const hasRejected = approvals.some((approval) => approval.status === "Rejected");
    const allApproved = approvals.every((approval) => approval.status === "Approved");
    let statusValue: BusinessCall["status"] = "Pending";
    if (hasRejected) {
      statusValue = "Rejected";
    } else if (allApproved) {
      statusValue = "Approved";
    }

    updateCall(callId, { approvals, status: statusValue });
    notify("success", `Approval updated for ${stakeholder}`);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <section className="rounded-2xl bg-white p-6 shadow-card">
        <div className="flex items-center gap-2">
          <Handshake size={18} className="text-slate-500" />
          <h3 className="text-lg font-semibold text-slate-900">Business calls</h3>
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
          {filteredCalls.map((call) => (
            <button
              key={call.id}
              className={`flex w-full flex-col gap-1 rounded-xl border border-slate-100 px-4 py-3 text-left ${
                selectedCallId === call.id ? "bg-slate-900 text-white" : "bg-slate-50"
              }`}
              onClick={() => setSelectedCallId(call.id)}
              type="button"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{call.title}</span>
                <span className="text-xs">{call.status}</span>
              </div>
              <span className="text-xs opacity-70">{call.createdAt}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-card">
        <div className="flex items-center gap-2">
          <Users size={18} className="text-slate-500" />
          <h3 className="text-lg font-semibold text-slate-900">Stakeholder approvals</h3>
        </div>
        {selectedCall ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-slate-700">{selectedCall.description}</p>
            {STAKEHOLDERS.map((stakeholder) => {
              const approval = selectedCall.approvals.find(
                (item) => item.stakeholder === stakeholder
              );
              return (
                <div
                  key={stakeholder}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{stakeholder}</p>
                    <p className="text-xs text-slate-500">
                      Status: {approval?.status ?? "Pending"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      className="rounded-full bg-emerald-100 px-3 py-1 text-xs text-emerald-700"
                      onClick={() => setApproval(selectedCall.id, stakeholder, "Approved")}
                      type="button"
                    >
                      Approve
                    </button>
                    <button
                      className="rounded-full bg-rose-100 px-3 py-1 text-xs text-rose-700"
                      onClick={() => setApproval(selectedCall.id, stakeholder, "Rejected")}
                      type="button"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">Select a business call to view approvals.</p>
        )}
      </section>
    </div>
  );
}
