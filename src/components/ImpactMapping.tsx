import { useMemo, useState } from "react";
import { Brain, CheckCircle2, Plus, Wand2 } from "lucide-react";
import { IMPACT_APPROVAL_RULES } from "../constants";
import { suggestImpacts } from "../services/geminiService";
import { ImpactItem, PageProps, ProposalComponentImpact, Team } from "../types";

const tabs = ["Product Proposals", "Ad-hoc Impacts"] as const;

const createId = (prefix: string) => `${prefix}-${Math.random().toString(16).slice(2, 10)}`;

export default function ImpactMapping({ state, setState, notify }: Readonly<PageProps>) {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>("Product Proposals");
  const [selectedProposalId, setSelectedProposalId] = useState(
    state.proposals[0]?.id ?? ""
  );
  const [newProposalTitle, setNewProposalTitle] = useState("");
  const [newProposalDesc, setNewProposalDesc] = useState("");
  const [newProposalPrd, setNewProposalPrd] = useState("");

  const [mappingComponent, setMappingComponent] = useState("");
  const [mappingApproach, setMappingApproach] = useState("");

  const [impactTitle, setImpactTitle] = useState("");
  const [impactDescription, setImpactDescription] = useState("");
  const [impactType, setImpactType] = useState<ImpactItem["type"]>("Feature");
  const [impactSeverity, setImpactSeverity] = useState<ImpactItem["severity"]>("Low");
  const [impactComponents, setImpactComponents] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<
    { title: string; description: string; type: ImpactItem["type"]; severity: ImpactItem["severity"] }[]
  >([]);

  const selectedProposal = useMemo(
    () => state.proposals.find((proposal) => proposal.id === selectedProposalId),
    [selectedProposalId, state.proposals]
  );

  const createProposal = () => {
    if (!newProposalTitle.trim()) {
      notify("error", "Proposal title is required");
      return;
    }

    const proposalId = createId("prop");
    setState((prev) => ({
      ...prev,
      proposals: [
        ...prev.proposals,
        {
          id: proposalId,
          title: newProposalTitle,
          description: newProposalDesc,
          prdLink: newProposalPrd || "PRD-NEW",
          impacts: [],
          createdBy: prev.currentTeam,
          createdAt: new Date().toISOString()
        }
      ]
    }));

    setSelectedProposalId(proposalId);
    setNewProposalTitle("");
    setNewProposalDesc("");
    setNewProposalPrd("");
    notify("success", "Proposal created");
  };

  const addProposalMapping = () => {
    if (!selectedProposal) {
      return;
    }
    if (!mappingComponent || !mappingApproach.trim()) {
      notify("error", "Component and approach are required");
      return;
    }

    const mapping: ProposalComponentImpact = {
      componentId: mappingComponent,
      devApproach: mappingApproach,
      emApproved: false,
      qaApproved: false
    };

    setState((prev) => ({
      ...prev,
      proposals: prev.proposals.map((proposal) =>
        proposal.id === selectedProposal.id
          ? { ...proposal, impacts: [...proposal.impacts, mapping] }
          : proposal
      )
    }));

    setMappingComponent("");
    setMappingApproach("");
    notify("success", "Component mapped");
  };

  const toggleMappingApproval = (index: number, field: "emApproved" | "qaApproved") => {
    if (!selectedProposal) {
      return;
    }
    setState((prev) => ({
      ...prev,
      proposals: prev.proposals.map((proposal) => {
        if (proposal.id !== selectedProposal.id) {
          return proposal;
        }
        const impacts = proposal.impacts.map((impact, idx) =>
          idx === index ? { ...impact, [field]: !impact[field] } : impact
        );
        return { ...proposal, impacts };
      })
    }));
  };

  const addImpact = () => {
    if (!impactTitle.trim()) {
      notify("error", "Impact title is required");
      return;
    }
    if (!impactComponents.length) {
      notify("error", "Select at least one component");
      return;
    }

    const required = IMPACT_APPROVAL_RULES[impactType] ?? [Team.AdminPM];
    const impact: ImpactItem = {
      id: createId("imp"),
      title: impactTitle,
      description: impactDescription,
      type: impactType,
      severity: impactSeverity,
      raisedBy: state.currentTeam,
      status: "In Review",
      approvals: required.map((team) => ({ team, status: "Pending" })),
      requiredApprovals: required,
      affectedComponentIds: impactComponents,
      createdAt: new Date().toISOString()
    };

    setState((prev) => ({
      ...prev,
      impacts: [impact, ...prev.impacts]
    }));

    setImpactTitle("");
    setImpactDescription("");
    setImpactComponents([]);
    notify("success", "Impact logged");
  };

  const handleApproval = (impactId: string, team: Team, status: "Approved" | "Rejected") => {
    setState((prev) => ({
      ...prev,
      impacts: prev.impacts.map((impact) => {
        if (impact.id !== impactId) {
          return impact;
        }
        const approvals = impact.approvals.map((approval) =>
          approval.team === team
            ? { ...approval, status, decidedAt: new Date().toISOString() }
            : approval
        );

        const hasRejected = approvals.some((approval) => approval.status === "Rejected");
        const allApproved = approvals.every((approval) => approval.status === "Approved");
        let statusValue: ImpactItem["status"] = "In Review";
        if (hasRejected) {
          statusValue = "Rejected";
        } else if (allApproved) {
          statusValue = "Approved";
        }

        return { ...impact, approvals, status: statusValue };
      })
    }));
  };

  const runAiSuggest = async () => {
    const result = await suggestImpacts(impactDescription || impactTitle || "New impact");
    setSuggestions(result);
    notify("success", "AI suggestions ready");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={`rounded-full px-4 py-2 text-sm font-medium ${
              tab === activeTab ? "bg-slate-900 text-white" : "bg-white text-slate-600"
            }`}
            onClick={() => setActiveTab(tab)}
            type="button"
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Product Proposals" && (
        <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="rounded-2xl bg-white p-6 shadow-card">
            <h3 className="text-lg font-semibold text-slate-900">Create proposal</h3>
            <div className="mt-4 space-y-3">
              <input
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="Proposal title"
                value={newProposalTitle}
                onChange={(event) => setNewProposalTitle(event.target.value)}
              />
              <textarea
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="Proposal description"
                rows={3}
                value={newProposalDesc}
                onChange={(event) => setNewProposalDesc(event.target.value)}
              />
              <input
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="PRD reference"
                value={newProposalPrd}
                onChange={(event) => setNewProposalPrd(event.target.value)}
              />
              <button
                className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
                onClick={createProposal}
                type="button"
              >
                Create proposal
              </button>
            </div>

            <div className="mt-6">
              <h4 className="text-sm font-semibold text-slate-900">Select proposal</h4>
              <select
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={selectedProposalId}
                onChange={(event) => setSelectedProposalId(event.target.value)}
              >
                {state.proposals.map((proposal) => (
                  <option key={proposal.id} value={proposal.id}>
                    {proposal.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-card">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">Component impacts</h3>
              <CheckCircle2 size={18} className="text-emerald-600" />
            </div>
            {selectedProposal ? (
              <div className="mt-4 space-y-4">
                {selectedProposal.impacts.map((impact, index) => {
                  const component = state.components.find(
                    (item) => item.id === impact.componentId
                  );
                  return (
                    <div
                      key={`${impact.componentId}-${index}`}
                      className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {component?.name ?? "Component"}
                          </p>
                          <p className="text-xs text-slate-500">{impact.devApproach}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            className={`rounded-full px-3 py-1 text-xs ${
                              impact.emApproved
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-slate-200 text-slate-600"
                            }`}
                            onClick={() => toggleMappingApproval(index, "emApproved")}
                            type="button"
                          >
                            EM
                          </button>
                          <button
                            className={`rounded-full px-3 py-1 text-xs ${
                              impact.qaApproved
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-slate-200 text-slate-600"
                            }`}
                            onClick={() => toggleMappingApproval(index, "qaApproved")}
                            type="button"
                          >
                            QA
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div className="rounded-xl border border-dashed border-slate-200 p-4">
                  <h4 className="text-sm font-semibold text-slate-900">Add component mapping</h4>
                  <div className="mt-3 space-y-2">
                    <select
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      value={mappingComponent}
                      onChange={(event) => setMappingComponent(event.target.value)}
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
                      placeholder="Dev approach"
                      value={mappingApproach}
                      onChange={(event) => setMappingApproach(event.target.value)}
                    />
                    <button
                      className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
                      onClick={addProposalMapping}
                      type="button"
                    >
                      Add mapping
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">Select a proposal to view impacts.</p>
            )}
          </div>
        </section>
      )}

      {activeTab === "Ad-hoc Impacts" && (
        <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="rounded-2xl bg-white p-6 shadow-card">
            <div className="flex items-center gap-2">
              <Brain size={18} className="text-slate-500" />
              <h3 className="text-lg font-semibold text-slate-900">Log impact</h3>
            </div>
            <div className="mt-4 space-y-3">
              <input
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="Impact title"
                value={impactTitle}
                onChange={(event) => setImpactTitle(event.target.value)}
              />
              <textarea
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="Impact description"
                rows={3}
                value={impactDescription}
                onChange={(event) => setImpactDescription(event.target.value)}
              />
              <div className="grid gap-3 md:grid-cols-2">
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={impactType}
                  onChange={(event) => setImpactType(event.target.value as ImpactItem["type"])}
                >
                  {Object.keys(IMPACT_APPROVAL_RULES).map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={impactSeverity}
                  onChange={(event) =>
                    setImpactSeverity(event.target.value as ImpactItem["severity"])
                  }
                >
                  {"Low Medium High Critical".split(" ").map((severity) => (
                    <option key={severity} value={severity}>
                      {severity}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">Affected components</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {state.components.map((component) => {
                    const selected = impactComponents.includes(component.id);
                    return (
                      <button
                        key={component.id}
                        className={`rounded-full px-3 py-1 text-xs ${
                          selected
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                        onClick={() =>
                          setImpactComponents((prev) =>
                            selected
                              ? prev.filter((id) => id !== component.id)
                              : [...prev, component.id]
                          )
                        }
                        type="button"
                      >
                        {component.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
                onClick={addImpact}
                type="button"
              >
                Save impact
              </button>

              <button
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"
                onClick={runAiSuggest}
                type="button"
              >
                <Wand2 size={16} /> AI suggest impacts
              </button>

              {suggestions.length > 0 && (
                <div className="rounded-xl border border-dashed border-slate-200 p-4">
                  <p className="text-sm font-semibold text-slate-900">Suggestions</p>
                  <div className="mt-3 space-y-2">
                    {suggestions.map((suggestion, index) => (
                      <button
                        key={`${suggestion.title}-${index}`}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm"
                        onClick={() => {
                          setImpactTitle(suggestion.title);
                          setImpactDescription(suggestion.description);
                          setImpactType(suggestion.type);
                          setImpactSeverity(suggestion.severity);
                        }}
                        type="button"
                      >
                        {suggestion.title} - {suggestion.severity}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-card">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">Approval chain</h3>
              <Plus size={18} className="text-slate-500" />
            </div>
            <div className="mt-4 space-y-3">
              {state.impacts.map((impact) => (
                <div key={impact.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{impact.title}</p>
                      <p className="text-xs text-slate-500">{impact.type}</p>
                    </div>
                    <span className="rounded-full bg-slate-900 px-3 py-1 text-xs text-white">
                      {impact.status}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {impact.approvals.map((approval) => (
                      <div
                        key={approval.team}
                        className="rounded-full border border-slate-200 px-3 py-1 text-xs"
                      >
                        {approval.team}: {approval.status}
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {impact.requiredApprovals.map((team) => (
                      <div key={team} className="flex items-center gap-2 text-xs">
                        <button
                          className="rounded-full bg-emerald-100 px-2 py-1 text-emerald-700"
                          onClick={() => handleApproval(impact.id, team, "Approved")}
                          type="button"
                        >
                          Approve
                        </button>
                        <button
                          className="rounded-full bg-rose-100 px-2 py-1 text-rose-700"
                          onClick={() => handleApproval(impact.id, team, "Rejected")}
                          type="button"
                        >
                          Reject
                        </button>
                        <span>{team}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
