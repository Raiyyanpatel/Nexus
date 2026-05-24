import { useMemo, useState } from "react";
import { AlignLeft, KanbanSquare, Rocket, Search } from "lucide-react";
import Modal from "../ui/Modal";
import { PageProps, Ticket, WorkItemStatus, WorkItemType } from "../types";

const tabs = ["Roadmap", "Backlog", "Board"] as const;

const statuses: WorkItemStatus[] = ["Todo", "In Progress", "Review", "Done"];
const ticketTypes: WorkItemType[] = ["Story", "Task", "Bug", "Spike"];

const createId = (prefix: string) => `${prefix}-${Math.random().toString(16).slice(2, 10)}`;

export default function WorkManagement({ state, setState, notify }: Readonly<PageProps>) {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>("Roadmap");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<WorkItemStatus | "All">("All");
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  const [newSprintTitle, setNewSprintTitle] = useState("");
  const [newSprintGoal, setNewSprintGoal] = useState("");
  const [newTicketTitle, setNewTicketTitle] = useState("");
  const [newTicketType, setNewTicketType] = useState<WorkItemType>("Story");
  const [newTicketComponent, setNewTicketComponent] = useState("");
  const [newTicketEpic, setNewTicketEpic] = useState("");
  const [newTicketProposal, setNewTicketProposal] = useState("");

  const activeSprint = state.work.sprints.find((sprint) => sprint.status === "Active");

  const selectedTicket = state.work.tickets.find((ticket) => ticket.id === selectedTicketId) ?? null;

  const filteredTickets = useMemo(() => {
    return state.work.tickets.filter((ticket) => {
      const matchesSearch = ticket.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "All" || ticket.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [searchTerm, state.work.tickets, statusFilter]);

  const createSprint = () => {
    if (!newSprintTitle.trim()) {
      notify("error", "Sprint title is required");
      return;
    }
    setState((prev) => ({
      ...prev,
      work: {
        ...prev.work,
        sprints: [
          ...prev.work.sprints,
          {
            id: createId("spr"),
            title: newSprintTitle,
            goal: newSprintGoal || "New sprint goal",
            status: "Planned",
            startDate: new Date().toISOString().slice(0, 10),
            endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
              .toISOString()
              .slice(0, 10)
          }
        ]
      }
    }));
    setNewSprintTitle("");
    setNewSprintGoal("");
    notify("success", "Sprint created");
  };

  const validateTicket = (ticket: Partial<Ticket>) => {
    if (!ticket.componentId || !ticket.epicId) {
      notify("error", "Ticket must link a component and epic");
      return false;
    }
    if (ticket.type === "Story" && !ticket.proposalId) {
      notify("error", "Story must link to a proposal");
      return false;
    }
    return true;
  };

  const createTicket = () => {
    const draft: Partial<Ticket> = {
      title: newTicketTitle,
      type: newTicketType,
      componentId: newTicketComponent,
      epicId: newTicketEpic,
      proposalId: newTicketType === "Story" ? newTicketProposal : undefined
    };

    if (!draft.title?.trim()) {
      notify("error", "Ticket title is required");
      return;
    }

    if (!validateTicket(draft)) {
      return;
    }

    const ticket: Ticket = {
      id: createId("tic"),
      title: draft.title,
      description: "",
      status: "Backlog",
      type: draft.type ?? "Story",
      priority: "P2",
      componentId: draft.componentId ?? "",
      epicId: draft.epicId ?? "",
      proposalId: draft.proposalId,
      sprintId: undefined,
      assignee: "",
      comments: [],
      subTasks: [],
      createdAt: new Date().toISOString()
    };

    setState((prev) => ({
      ...prev,
      work: {
        ...prev.work,
        tickets: [...prev.work.tickets, ticket]
      }
    }));

    setNewTicketTitle("");
    setNewTicketComponent("");
    setNewTicketEpic("");
    setNewTicketProposal("");
    notify("success", "Ticket created");
  };

  const updateTicketById = (ticketId: string, updates: Partial<Ticket>) => {
    const current = state.work.tickets.find((ticket) => ticket.id === ticketId);
    if (!current) {
      return;
    }

    const draft = { ...current, ...updates };
    if (!validateTicket(draft)) {
      return;
    }

    setState((prev) => ({
      ...prev,
      work: {
        ...prev.work,
        tickets: prev.work.tickets.map((ticket) => (ticket.id === ticketId ? draft : ticket))
      }
    }));

    notify("success", "Ticket updated");
  };

  const promoteSubTask = (subTaskId: string) => {
    if (!selectedTicket) {
      return;
    }
    const subTask = selectedTicket.subTasks.find((item) => item.id === subTaskId);
    if (!subTask) {
      return;
    }
    const newTicket: Ticket = {
      id: createId("tic"),
      title: subTask.title,
      description: "Promoted from subtask",
      status: "Backlog",
      type: "Task",
      priority: "P3",
      componentId: selectedTicket.componentId,
      epicId: selectedTicket.epicId,
      proposalId: selectedTicket.proposalId,
      sprintId: selectedTicket.sprintId,
      assignee: subTask.assignee,
      comments: [],
      subTasks: [],
      createdAt: new Date().toISOString()
    };

    setState((prev) => ({
      ...prev,
      work: {
        ...prev.work,
        tickets: [
          ...prev.work.tickets.map((ticket) =>
            ticket.id === selectedTicket.id
              ? { ...ticket, subTasks: ticket.subTasks.filter((st) => st.id !== subTaskId) }
              : ticket
          ),
          newTicket
        ]
      }
    }));
    notify("success", "Subtask promoted to ticket");
  };

  const openTicketModal = (ticketId: string) => {
    setSelectedTicketId(ticketId);
    setTicketModalOpen(true);
  };

  const closeTicketModal = () => {
    setTicketModalOpen(false);
    setSelectedTicketId(null);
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

      {activeTab === "Roadmap" && (
        <section className="rounded-2xl bg-white p-6 shadow-card">
          <div className="flex items-center gap-2">
            <Rocket size={18} className="text-slate-500" />
            <h3 className="text-lg font-semibold text-slate-900">Epic timeline</h3>
          </div>
          <div className="mt-4 space-y-4">
            {state.work.epics.map((epic) => (
              <div key={epic.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{epic.title}</p>
                    <p className="text-xs text-slate-500">{epic.description}</p>
                  </div>
                  <span className="rounded-full bg-slate-900 px-3 py-1 text-xs text-white">
                    {Math.round(epic.progress * 100)}%
                  </span>
                </div>
                <div className="mt-3 h-2 rounded-full bg-slate-200">
                  <div
                    className="h-2 rounded-full bg-emerald-500"
                    style={{ width: `${Math.round(epic.progress * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTab === "Backlog" && (
        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-2xl bg-white p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-semibold text-slate-900">Backlog</h3>
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-2">
                <Search size={14} />
                <input
                  className="bg-transparent text-sm outline-none"
                  placeholder="Search tickets"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                />
              </div>
              <select
                className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as WorkItemStatus | "All")}
              >
                <option value="All">All</option>
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <div className="mt-4 space-y-3">
              {filteredTickets.map((ticket) => (
                <div key={ticket.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{ticket.title}</p>
                      <p className="text-xs text-slate-500">{ticket.type}</p>
                    </div>
                    <button
                      className="rounded-full border border-slate-200 px-3 py-1 text-xs"
                      onClick={() => openTicketModal(ticket.id)}
                      type="button"
                    >
                      Open
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>Status: {ticket.status}</span>
                    <span>Priority: {ticket.priority}</span>
                    <select
                      className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs"
                      value={ticket.sprintId ?? ""}
                      onChange={(event) =>
                        updateTicketById(ticket.id, {
                          sprintId: event.target.value || undefined,
                          status:
                            ticket.status === "Backlog" && event.target.value
                              ? "Todo"
                              : ticket.status
                        })
                      }
                    >
                      <option value="">Unassigned</option>
                      {state.work.sprints.map((sprint) => (
                        <option key={sprint.id} value={sprint.id}>
                          {sprint.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl bg-white p-6 shadow-card">
              <div className="flex items-center gap-2">
                <AlignLeft size={18} className="text-slate-500" />
                <h3 className="text-lg font-semibold text-slate-900">Create sprint</h3>
              </div>
              <div className="mt-4 space-y-3">
                <input
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  placeholder="Sprint title"
                  value={newSprintTitle}
                  onChange={(event) => setNewSprintTitle(event.target.value)}
                />
                <textarea
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  placeholder="Sprint goal"
                  rows={3}
                  value={newSprintGoal}
                  onChange={(event) => setNewSprintGoal(event.target.value)}
                />
                <button
                  className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
                  onClick={createSprint}
                  type="button"
                >
                  Create sprint
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-card">
              <div className="flex items-center gap-2">
                <KanbanSquare size={18} className="text-slate-500" />
                <h3 className="text-lg font-semibold text-slate-900">Create ticket</h3>
              </div>
              <div className="mt-4 space-y-3">
                <input
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  placeholder="Ticket title"
                  value={newTicketTitle}
                  onChange={(event) => setNewTicketTitle(event.target.value)}
                />
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={newTicketType}
                  onChange={(event) => setNewTicketType(event.target.value as WorkItemType)}
                >
                  {ticketTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={newTicketComponent}
                  onChange={(event) => setNewTicketComponent(event.target.value)}
                >
                  <option value="">Select component</option>
                  {state.components.map((component) => (
                    <option key={component.id} value={component.id}>
                      {component.name}
                    </option>
                  ))}
                </select>
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={newTicketEpic}
                  onChange={(event) => setNewTicketEpic(event.target.value)}
                >
                  <option value="">Select epic</option>
                  {state.work.epics.map((epic) => (
                    <option key={epic.id} value={epic.id}>
                      {epic.title}
                    </option>
                  ))}
                </select>
                {newTicketType === "Story" && (
                  <select
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    value={newTicketProposal}
                    onChange={(event) => setNewTicketProposal(event.target.value)}
                  >
                    <option value="">Select proposal</option>
                    {state.proposals.map((proposal) => (
                      <option key={proposal.id} value={proposal.id}>
                        {proposal.title}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
                  onClick={createTicket}
                  type="button"
                >
                  Create ticket
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {activeTab === "Board" && (
        <section className="rounded-2xl bg-white p-6 shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Active sprint board</h3>
              <p className="text-xs text-slate-500">{activeSprint?.title ?? "No active sprint"}</p>
            </div>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-4">
            {statuses.map((status) => (
              <div key={status} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase text-slate-500">{status}</p>
                <div className="mt-3 space-y-3">
                  {state.work.tickets
                    .filter(
                      (ticket) =>
                        ticket.sprintId === activeSprint?.id && ticket.status === status
                    )
                    .map((ticket) => (
                      <button
                        key={ticket.id}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm"
                        onClick={() => openTicketModal(ticket.id)}
                        type="button"
                      >
                        {ticket.title}
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <Modal
        open={ticketModalOpen}
        title={selectedTicket ? selectedTicket.title : "Ticket detail"}
        onClose={closeTicketModal}
      >
        {selectedTicket && (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <input
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={selectedTicket.title}
                onChange={(event) =>
                  updateTicketById(selectedTicket.id, { title: event.target.value })
                }
              />
              <select
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={selectedTicket.status}
                onChange={(event) =>
                  updateTicketById(selectedTicket.id, {
                    status: event.target.value as WorkItemStatus
                  })
                }
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              <select
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={selectedTicket.type}
                onChange={(event) =>
                  updateTicketById(selectedTicket.id, {
                    type: event.target.value as WorkItemType
                  })
                }
              >
                {ticketTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              <input
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="Assignee"
                value={selectedTicket.assignee ?? ""}
                onChange={(event) =>
                  updateTicketById(selectedTicket.id, { assignee: event.target.value })
                }
              />
              <select
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={selectedTicket.componentId}
                onChange={(event) =>
                  updateTicketById(selectedTicket.id, { componentId: event.target.value })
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
                value={selectedTicket.epicId}
                onChange={(event) =>
                  updateTicketById(selectedTicket.id, { epicId: event.target.value })
                }
              >
                {state.work.epics.map((epic) => (
                  <option key={epic.id} value={epic.id}>
                    {epic.title}
                  </option>
                ))}
              </select>
              {selectedTicket.type === "Story" && (
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={selectedTicket.proposalId ?? ""}
                  onChange={(event) =>
                    updateTicketById(selectedTicket.id, { proposalId: event.target.value })
                  }
                >
                  <option value="">Select proposal</option>
                  {state.proposals.map((proposal) => (
                    <option key={proposal.id} value={proposal.id}>
                      {proposal.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <textarea
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              rows={4}
              placeholder="Description"
              value={selectedTicket.description}
              onChange={(event) =>
                updateTicketById(selectedTicket.id, { description: event.target.value })
              }
            />

            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">Subtasks</h4>
                <div className="mt-3 space-y-2">
                  {selectedTicket.subTasks.map((subTask) => (
                    <div
                      key={subTask.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-800">{subTask.title}</p>
                        <p className="text-xs text-slate-500">{subTask.status}</p>
                      </div>
                      <button
                        className="text-xs text-slate-500 hover:text-slate-900"
                        onClick={() => promoteSubTask(subTask.id)}
                        type="button"
                      >
                        Promote
                      </button>
                    </div>
                  ))}
                  <button
                    className="w-full rounded-lg border border-dashed border-slate-300 py-2 text-xs text-slate-500"
                    onClick={() =>
                      updateTicketById(selectedTicket.id, {
                        subTasks: [
                          ...selectedTicket.subTasks,
                          {
                            id: createId("sub"),
                            title: "New subtask",
                            status: "Todo",
                            createdAt: new Date().toISOString()
                          }
                        ]
                      })
                    }
                    type="button"
                  >
                    Add subtask
                  </button>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-slate-900">Comments</h4>
                <div className="mt-3 space-y-2">
                  {selectedTicket.comments.map((comment) => (
                    <div key={comment.id} className="rounded-lg border border-slate-200 bg-white p-3">
                      <p className="text-xs text-slate-500">{comment.author}</p>
                      <p className="text-sm text-slate-800">{comment.message}</p>
                    </div>
                  ))}
                  <button
                    className="w-full rounded-lg border border-dashed border-slate-300 py-2 text-xs text-slate-500"
                    onClick={() =>
                      updateTicketById(selectedTicket.id, {
                        comments: [
                          ...selectedTicket.comments,
                          {
                            id: createId("com"),
                            author: "You",
                            message: "Added a quick update.",
                            createdAt: new Date().toISOString()
                          }
                        ]
                      })
                    }
                    type="button"
                  >
                    Add comment
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
