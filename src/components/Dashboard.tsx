import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { Calendar, CheckCircle2, ChevronRight, Sparkles } from "lucide-react";
import { PageProps } from "../types";

export default function Dashboard({ state }: Readonly<PageProps>) {
  const currentDate = new Date().toLocaleDateString();

  const pendingImpactApprovals = state.impacts.filter((impact) =>
    impact.approvals.some((approval) => approval.status === "Pending")
  ).length;

  const pendingBusinessCalls = state.businessCalls.filter(
    (call) => call.status === "Pending"
  ).length;

  const activeSprint = state.work.sprints.find((sprint) => sprint.status === "Active");
  const sprintTickets = state.work.tickets.filter(
    (ticket) => ticket.sprintId === activeSprint?.id
  );
  const sprintDone = sprintTickets.filter((ticket) => ticket.status === "Done").length;
  const sprintProgress = sprintTickets.length
    ? Math.round((sprintDone / sprintTickets.length) * 100)
    : 0;

  const proposalReadiness = state.proposals.reduce(
    (acc, proposal) => {
      const ready = proposal.impacts.every(
        (impact) => impact.emApproved && impact.qaApproved
      );
      if (ready) {
        acc.ready += 1;
      } else {
        acc.inReview += 1;
      }
      return acc;
    },
    { ready: 0, inReview: 0 }
  );

  const defectsByPriority = ["P0", "P1", "P2", "P3"].map((priority) => ({
    priority,
    count: state.jiraBugs.filter(
      (bug) => bug.priority === priority && bug.status !== "Closed"
    ).length
  }));

  const recentReleases = [...state.releases]
    .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate))
    .slice(0, 3);

  const readinessData = [
    { name: "Ready", value: proposalReadiness.ready },
    { name: "In Review", value: proposalReadiness.inReview }
  ];

  const readinessColors = ["#0f766e", "#f97316"];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white p-6 shadow-card">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">Welcome back</h2>
            <p className="text-sm text-slate-500">
              Team {state.currentTeam} - {currentDate}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {["Sync roadmap", "Draft proposal", "Open release"].map((label) => (
              <button
                key={label}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                type="button"
              >
                <Sparkles size={16} />
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs uppercase text-slate-500">Pending approvals</p>
            <div className="mt-2 text-2xl font-semibold text-slate-900">
              {pendingImpactApprovals}
            </div>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs uppercase text-slate-500">Sprint progress</p>
            <div className="mt-2 text-2xl font-semibold text-slate-900">{sprintProgress}%</div>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs uppercase text-slate-500">Pending business calls</p>
            <div className="mt-2 text-2xl font-semibold text-slate-900">
              {pendingBusinessCalls}
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-white p-6 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900">Proposal readiness</h3>
            <CheckCircle2 className="text-emerald-600" size={18} />
          </div>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={readinessData} dataKey="value" innerRadius={50} outerRadius={80}>
                  {readinessData.map((entry, index) => (
                    <Cell key={entry.name} fill={readinessColors[index]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900">Open defects</h3>
            <Calendar className="text-slate-500" size={18} />
          </div>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={defectsByPriority} margin={{ left: 0, right: 0 }}>
                <XAxis dataKey="priority" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#0f172a" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-card">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Recent releases</h3>
          <button className="flex items-center gap-1 text-sm text-slate-500" type="button">
            View all <ChevronRight size={14} />
          </button>
        </div>
        <div className="mt-4 space-y-3">
          {recentReleases.map((release) => (
            <div
              key={release.id}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">{release.title}</p>
                <p className="text-xs text-slate-500">{release.version}</p>
              </div>
              <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                {release.status}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
