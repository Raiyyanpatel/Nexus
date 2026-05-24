import {
  AppState,
  ApprovalEntry,
  BusinessCall,
  BusinessComponent,
  DocumentItem,
  ImpactItem,
  JiraBug,
  Member,
  NotificationItem,
  ProductProposal,
  Release,
  Sprint,
  Team,
  Ticket,
  WorkState
} from "./types";

export const TEAM_OPTIONS: Team[] = [
  Team.AdminPM,
  Team.Product,
  Team.UIUX,
  Team.Backend,
  Team.FEAndroid,
  Team.FEIOS,
  Team.FEWeb,
  Team.QABackend,
  Team.QAAndroid,
  Team.QAIOS,
  Team.QAWeb
];

export const STAKEHOLDERS = [
  "Business",
  "Tech",
  "Accounts",
  "Finance",
  "Legal",
  "Compliance"
] as const;

export const IMPACT_APPROVAL_RULES: Record<string, Team[]> = {
  Feature: [Team.Product, Team.Backend, Team.QAWeb],
  "Tech Debt": [Team.Backend, Team.QABackend],
  Risk: [Team.AdminPM, Team.QAWeb],
  Compliance: [Team.AdminPM, Team.QAWeb, Team.QABackend]
};

const baseApprovals = (teams: Team[]): ApprovalEntry[] =>
  teams.map((team) => ({ team, status: "Pending" }));

const components: BusinessComponent[] = [
  {
    id: "cmp-core",
    name: "Nexus Core",
    description: "Shared business services and orchestration layer.",
    owner: Team.Backend,
    techStack: ["Node", "Postgres", "Kafka"],
    dependencies: ["cmp-pay"],
    docUrl: ""
  },
  {
    id: "cmp-pay",
    name: "Payments Gateway",
    description: "Payment routing and reconciliation.",
    owner: Team.Backend,
    parentId: "cmp-core",
    techStack: ["Java", "Redis"],
    dependencies: []
  },
  {
    id: "cmp-mobile",
    name: "Mobile App",
    description: "Android and iOS experience for Nexus.",
    owner: Team.FEAndroid,
    techStack: ["Kotlin", "Swift"],
    dependencies: ["cmp-core"]
  },
  {
    id: "cmp-admin",
    name: "Admin Console",
    description: "Operations and admin workflows.",
    owner: Team.FEWeb,
    techStack: ["React", "TypeScript"],
    dependencies: ["cmp-core"]
  }
];

const proposals: ProductProposal[] = [
  {
    id: "prop-1",
    title: "Unified Customer Timeline",
    description: "Single view of customer interactions and billing.",
    prdLink: "PRD-001",
    impacts: [
      {
        componentId: "cmp-core",
        devApproach: "Expose new timeline query API.",
        emApproved: true,
        qaApproved: false
      },
      {
        componentId: "cmp-admin",
        devApproach: "Create timeline UI widgets.",
        emApproved: true,
        qaApproved: true
      }
    ],
    createdBy: Team.Product,
    createdAt: "2026-05-10T10:05:00.000Z"
  }
];

const impacts: ImpactItem[] = [
  {
    id: "imp-1",
    title: "Ledger migration risk",
    description: "Payment ledger migration may impact reconciliation accuracy.",
    type: "Risk",
    severity: "High",
    raisedBy: Team.Backend,
    status: "In Review",
    approvals: baseApprovals(IMPACT_APPROVAL_RULES.Risk),
    requiredApprovals: IMPACT_APPROVAL_RULES.Risk,
    affectedComponentIds: ["cmp-pay"],
    createdAt: "2026-05-11T09:20:00.000Z"
  }
];

const documents: DocumentItem[] = [
  {
    id: "doc-1",
    title: "Gateway Runbook",
    category: "Operations",
    content: "Steps for monitoring and responding to gateway alerts.",
    lastUpdated: "2026-05-12T08:00:00.000Z",
    authorTeam: Team.Backend,
    tags: ["runbook", "payments"],
    linkedComponentId: "cmp-pay",
    figmaUrl: ""
  },
  {
    id: "doc-2",
    title: "Admin Console IA",
    category: "Design",
    content: "Navigation hierarchy and page layout notes.",
    lastUpdated: "2026-05-14T11:30:00.000Z",
    authorTeam: Team.UIUX,
    tags: ["ia", "ux"],
    linkedComponentId: "cmp-admin",
    figmaUrl: ""
  }
];

const releases: Release[] = [
  {
    id: "rel-1",
    version: "v2.4.0",
    title: "Payments Observability",
    description: "Adds tracing and alerting for payment flows.",
    componentId: "cmp-pay",
    linkedDocIds: ["doc-1"],
    status: "In QA",
    releaseDate: "2026-05-21",
    qaChecklist: [
      { id: "qa-1", label: "Regression suite passed", done: true },
      { id: "qa-2", label: "Smoke test in staging", done: false },
      { id: "qa-3", label: "Rollback plan verified", done: false }
    ]
  }
];

const businessCalls: BusinessCall[] = [
  {
    id: "bc-1",
    title: "Gateway Region Expansion",
    description: "Approve expansion to two additional regions.",
    componentIds: ["cmp-pay", "cmp-core"],
    approvals: STAKEHOLDERS.map((stakeholder) => ({
      stakeholder,
      status: stakeholder === "Business" ? "Approved" : "Pending"
    })),
    createdAt: "2026-05-16T14:00:00.000Z",
    status: "Pending"
  }
];

const jiraBugs: JiraBug[] = [
  {
    id: "bug-1",
    jiraKey: "NEX-1423",
    title: "Payment retry loop on timeout",
    url: "https://jira/internal/NEX-1423",
    status: "Open",
    priority: "P1",
    affectedComponentId: "cmp-pay"
  },
  {
    id: "bug-2",
    jiraKey: "NEX-1441",
    title: "Admin console search lag",
    url: "https://jira/internal/NEX-1441",
    status: "In Progress",
    priority: "P2",
    affectedComponentId: "cmp-admin"
  }
];

const epics = [
  {
    id: "epic-1",
    title: "Timeline Experience",
    description: "Deliver unified customer timeline across products.",
    progress: 0.6,
    owner: Team.Product,
    status: "Active"
  },
  {
    id: "epic-2",
    title: "Payments Reliability",
    description: "Reduce payment latency and retries.",
    progress: 0.35,
    owner: Team.Backend,
    status: "Active"
  }
];

const sprints: Sprint[] = [
  {
    id: "spr-1",
    title: "Sprint 24.5",
    goal: "Timeline API and admin UI updates.",
    status: "Active",
    startDate: "2026-05-13",
    endDate: "2026-05-27"
  },
  {
    id: "spr-2",
    title: "Sprint 24.6",
    goal: "Reliability cleanup and QA automation.",
    status: "Planned",
    startDate: "2026-05-28",
    endDate: "2026-06-10"
  }
];

const tickets: Ticket[] = [
  {
    id: "tic-1",
    title: "Expose timeline query endpoints",
    description: "Create APIs for timeline data with caching.",
    status: "In Progress",
    type: "Story",
    priority: "P1",
    componentId: "cmp-core",
    epicId: "epic-1",
    proposalId: "prop-1",
    sprintId: "spr-1",
    assignee: "A. Rivera",
    comments: [
      {
        id: "com-1",
        author: "N. Chen",
        message: "Need to confirm payload contract.",
        createdAt: "2026-05-18T12:00:00.000Z"
      }
    ],
    subTasks: [
      {
        id: "sub-1",
        title: "Add cache invalidation hooks",
        status: "Todo",
        assignee: "A. Rivera",
        createdAt: "2026-05-18T12:05:00.000Z"
      }
    ],
    createdAt: "2026-05-17T09:30:00.000Z"
  },
  {
    id: "tic-2",
    title: "Admin timeline widget",
    description: "Build timeline widgets for admin console.",
    status: "Todo",
    type: "Task",
    priority: "P2",
    componentId: "cmp-admin",
    epicId: "epic-1",
    sprintId: "spr-1",
    assignee: "K. Patel",
    comments: [],
    subTasks: [],
    createdAt: "2026-05-19T10:10:00.000Z"
  }
];

const work: WorkState = {
  epics,
  sprints,
  tickets
};

const members: Member[] = [
  { id: "mem-1", name: "K. Patel", team: Team.FEWeb, role: "Engineer", active: true },
  { id: "mem-2", name: "A. Rivera", team: Team.Backend, role: "Engineer", active: true },
  { id: "mem-3", name: "M. Lewis", team: Team.Product, role: "Product Manager", active: true },
  { id: "mem-4", name: "S. Okafor", team: Team.QAWeb, role: "QA Lead", active: true }
];

const notifications: NotificationItem[] = [
  {
    id: "not-1",
    title: "Release pending QA",
    body: "Payments Observability needs QA checklist updates.",
    createdAt: "2026-05-21T10:30:00.000Z",
    read: false
  },
  {
    id: "not-2",
    title: "New business call",
    body: "Gateway Region Expansion requires approvals.",
    createdAt: "2026-05-16T14:00:00.000Z",
    read: false
  }
];

export const SEED_DATA: AppState = {
  currentTeam: Team.Product,
  notifications,
  components,
  iterations: [],
  impacts,
  proposals,
  documents,
  releases,
  businessCalls,
  jiraBugs,
  work,
  members
};
