export enum Team {
  AdminPM = "Admin/PM",
  Product = "Product",
  UIUX = "UI/UX",
  Backend = "Backend",
  FEAndroid = "FE Android",
  FEIOS = "FE iOS",
  FEWeb = "FE Web",
  QABackend = "QA Backend",
  QAAndroid = "QA Android",
  QAIOS = "QA iOS",
  QAWeb = "QA Web"
}

export type ApprovalStatus = "Pending" | "Approved" | "Rejected";

export interface ApprovalEntry {
  team: Team;
  status: ApprovalStatus;
  decidedAt?: string;
}

export type ImpactType = "Feature" | "Tech Debt" | "Risk" | "Compliance";
export type ImpactSeverity = "Low" | "Medium" | "High" | "Critical";
export type ImpactStatus = "Open" | "In Review" | "Approved" | "Rejected" | "Mitigated";

export interface BusinessComponent {
  id: string;
  name: string;
  description: string;
  owner?: Team;
  parentId?: string;
  techStack?: string[];
  dependencies?: string[];
  docUrl?: string;
}

export type IterationStatus = "Planned" | "Active" | "Completed";

export interface Iteration {
  id: string;
  title: string;
  description: string;
  status: IterationStatus;
  impacts: string[];
  proposals: string[];
}

export interface ImpactItem {
  id: string;
  title: string;
  description: string;
  type: ImpactType;
  severity: ImpactSeverity;
  raisedBy: Team;
  status: ImpactStatus;
  approvals: ApprovalEntry[];
  requiredApprovals: Team[];
  affectedComponentIds: string[];
  createdAt: string;
}

export interface ProposalComponentImpact {
  componentId: string;
  devApproach: string;
  emApproved: boolean;
  qaApproved: boolean;
}

export interface ProductProposal {
  id: string;
  title: string;
  description: string;
  prdLink: string;
  impacts: ProposalComponentImpact[];
  createdBy: Team;
  createdAt: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  category: string;
  content: string;
  lastUpdated: string;
  authorTeam: Team;
  tags: string[];
  linkedComponentId?: string;
  figmaUrl?: string;
}

export type ReleaseStatus = "Planned" | "In QA" | "Released" | "Blocked";

export interface QACheckItem {
  id: string;
  label: string;
  done: boolean;
}

export interface Release {
  id: string;
  version: string;
  title: string;
  description: string;
  componentId: string;
  linkedDocIds: string[];
  status: ReleaseStatus;
  releaseDate: string;
  qaChecklist: QACheckItem[];
}

export type Stakeholder = "Business" | "Tech" | "Accounts" | "Finance" | "Legal" | "Compliance";

export interface StakeholderApproval {
  stakeholder: Stakeholder;
  status: ApprovalStatus;
}

export type BusinessCallStatus = "Pending" | "Approved" | "Rejected";

export interface BusinessCall {
  id: string;
  title: string;
  description: string;
  componentIds: string[];
  approvals: StakeholderApproval[];
  createdAt: string;
  status: BusinessCallStatus;
}

export type JiraBugStatus = "Open" | "In Progress" | "Resolved" | "Closed";
export type JiraPriority = "P0" | "P1" | "P2" | "P3";

export interface JiraBug {
  id: string;
  jiraKey: string;
  title: string;
  url: string;
  status: JiraBugStatus;
  priority: JiraPriority;
  affectedComponentId: string;
}

export type WorkItemStatus = "Backlog" | "Todo" | "In Progress" | "Review" | "Done";
export type WorkItemType = "Story" | "Task" | "Bug" | "Spike";

export interface Comment {
  id: string;
  author: string;
  message: string;
  createdAt: string;
}

export interface SubTask {
  id: string;
  title: string;
  status: WorkItemStatus;
  assignee?: string;
  createdAt: string;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: WorkItemStatus;
  type: WorkItemType;
  priority: JiraPriority;
  componentId: string;
  epicId: string;
  proposalId?: string;
  sprintId?: string;
  assignee?: string;
  comments: Comment[];
  subTasks: SubTask[];
  createdAt: string;
}

export interface Epic {
  id: string;
  title: string;
  description: string;
  progress: number;
  owner: Team;
  status: "Planned" | "Active" | "Completed";
}

export interface Sprint {
  id: string;
  title: string;
  goal: string;
  status: "Planned" | "Active" | "Completed";
  startDate: string;
  endDate: string;
}

export interface WorkState {
  epics: Epic[];
  sprints: Sprint[];
  tickets: Ticket[];
}

export interface Member {
  id: string;
  name: string;
  team: Team;
  role: string;
  active: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface AppState {
  currentTeam: Team;
  notifications: NotificationItem[];
  components: BusinessComponent[];
  iterations: Iteration[];
  impacts: ImpactItem[];
  proposals: ProductProposal[];
  documents: DocumentItem[];
  releases: Release[];
  businessCalls: BusinessCall[];
  jiraBugs: JiraBug[];
  work: WorkState;
  members: Member[];
}

export type ToastType = "success" | "error" | "info";

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}

export type AppStateSetter = (value: AppState | ((prev: AppState) => AppState)) => void;

export type PageProps = Readonly<{
  state: AppState;
  setState: AppStateSetter;
  notify: (type: ToastType, message: string) => void;
}>;
