import { useMemo, useState } from "react";
import { UserPlus, Users } from "lucide-react";
import { Member, PageProps, Team } from "../types";

const createId = (prefix: string) => `${prefix}-${Math.random().toString(16).slice(2, 10)}`;

export default function AdminPanel({ state, setState, notify }: Readonly<PageProps>) {
  const [searchTerm, setSearchTerm] = useState("");
  const [teamFilter, setTeamFilter] = useState<"All" | Team>("All");
  const [newName, setNewName] = useState("");
  const [newTeam, setNewTeam] = useState<Team>(Team.Product);
  const [newRole, setNewRole] = useState("Engineer");

  const filteredMembers = useMemo(() => {
    return state.members.filter((member) => {
      const matchesSearch = member.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesTeam = teamFilter === "All" || member.team === teamFilter;
      return matchesSearch && matchesTeam;
    });
  }, [searchTerm, state.members, teamFilter]);

  const addMember = () => {
    if (!newName.trim()) {
      notify("error", "Member name is required");
      return;
    }

    const member: Member = {
      id: createId("mem"),
      name: newName,
      team: newTeam,
      role: newRole,
      active: true
    };

    setState((prev) => ({
      ...prev,
      members: [member, ...prev.members]
    }));

    setNewName("");
    setNewRole("Engineer");
    notify("success", "Member added");
  };

  const updateMember = (memberId: string, updates: Partial<Member>) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.map((member) =>
        member.id === memberId ? { ...member, ...updates } : member
      )
    }));
  };

  const removeMember = (memberId: string) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.filter((member) => member.id !== memberId)
    }));
    notify("success", "Member removed");
  };

  const totalTeams = new Set(state.members.map((member) => member.team)).size;

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-white p-6 shadow-card">
          <p className="text-xs uppercase text-slate-500">Total members</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{state.members.length}</p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-card">
          <p className="text-xs uppercase text-slate-500">Active teams</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{totalTeams}</p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-card">
          <p className="text-xs uppercase text-slate-500">Admins</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {state.members.filter((member) => member.team === Team.AdminPM).length}
          </p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-2xl bg-white p-6 shadow-card">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-slate-500" />
            <h3 className="text-lg font-semibold text-slate-900">Members</h3>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <input
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
            <select
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={teamFilter}
              onChange={(event) => setTeamFilter(event.target.value as "All" | Team)}
            >
              <option value="All">All teams</option>
              {Object.values(Team).map((team) => (
                <option key={team} value={team}>
                  {team}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-4 space-y-3">
            {filteredMembers.map((member) => (
              <div
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{member.name}</p>
                  <p className="text-xs text-slate-500">{member.team}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    className="rounded-lg border border-slate-200 px-3 py-1 text-xs"
                    value={member.role}
                    onChange={(event) => updateMember(member.id, { role: event.target.value })}
                  />
                  <button
                    className="rounded-full bg-rose-100 px-3 py-1 text-xs text-rose-700"
                    onClick={() => removeMember(member.id)}
                    type="button"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-card">
          <div className="flex items-center gap-2">
            <UserPlus size={18} className="text-slate-500" />
            <h3 className="text-lg font-semibold text-slate-900">Add member</h3>
          </div>
          <div className="mt-4 space-y-3">
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Member name"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
            />
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={newTeam}
              onChange={(event) => setNewTeam(event.target.value as Team)}
            >
              {Object.values(Team).map((team) => (
                <option key={team} value={team}>
                  {team}
                </option>
              ))}
            </select>
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Role"
              value={newRole}
              onChange={(event) => setNewRole(event.target.value)}
            />
            <button
              className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
              onClick={addMember}
              type="button"
            >
              Add member
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
