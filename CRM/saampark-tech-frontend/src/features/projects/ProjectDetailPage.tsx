"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Eye,
  FolderKanban,
  Gift,
  Globe,
  ListChecks,
  Lock,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { apiClient, resolveUploadUrl } from "@/common/utility/apiClient";
import { formatDateDMY } from "@/common/utility/dateFormat";
import { QuotationPreviewModal } from "@/features/quotations/components/QuotationPreviewModal";
import { CertificatePrintModal } from "@/features/documents/components/CertificatePrintModal";
import { KpiCard } from "@/common/components/KpiCard";
import { DetailPageSkeleton } from "@/common/components/Skeleton";
import { SearchableSelect } from "@/common/components/SearchableSelect";
import { StatusBadge } from "@/common/components/StatusBadge";
import { AppPopup } from "@/common/components/AppPopup";
import { Tabs } from "@/common/components/Tabs";
import { UserAvatar } from "@/common/components/UserAvatar";
import { WorkTabsPanel } from "@/common/components/WorkTabsPanel";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import { useTenantStore, useModulePermission } from "@/store/useTenantStore";
import { CompleteProjectModal } from "./components/CompleteProjectModal";
import {
  useAddMilestone,
  useAssignProject,
  useCreateTask,
  useDeleteMilestone,
  useProjectById,
  useSetupProjectCommissions,
  useToggleMilestone,
  useUnassignProject,
  useCreateProjectAddon,
  useDeleteProjectAddon,
  useGenerateProjectAddonInvoice,
  useUpdateProjectStatus,
  useUpdateTaskStatus,
} from "./hooks/useProjects";

const TASK_FLOW: Record<string, string> = {
  TODO: "IN_PROGRESS",
  IN_PROGRESS: "REVIEW",
  REVIEW: "DONE",
};

export function ProjectDetailPage({ projectId }: { projectId: string }) {
  const qc = useQueryClient();
  const { user, activeRole } = useTenantStore();
  const projPerm = useModulePermission("PROJECTS");
  const taskPerm = useModulePermission("TASKS");
  const invPerm = useModulePermission("INVOICES");
  const [editingDeadline, setEditingDeadline] = useState(false);
  const [deadlineDraft, setDeadlineDraft] = useState("");
  const [savingDeadline, setSavingDeadline] = useState(false);
  const [previewQuotationId, setPreviewQuotationId] = useState<string | null>(null);
  const [printCertId, setPrintCertId] = useState<string | null>(null);
  const [editCommRow, setEditCommRow] = useState<{ id: string; userName: string; roleLabel: string; payoutType: "PERCENTAGE" | "FIXED_AMOUNT"; basis: string; rate: string } | null>(null);
  const [savingCommEdit, setSavingCommEdit] = useState(false);
  const [projTab, setProjTab] = useState("overview");
  const [addonTitle, setAddonTitle] = useState("");
  const [addonDesc, setAddonDesc] = useState("");
  const [addonAmount, setAddonAmount] = useState("");
  const [addonBillingType, setAddonBillingType] = useState<"GST" | "NON_GST">("GST");
  const [addonGstRate, setAddonGstRate] = useState("18");
  const [addonSendNow, setAddonSendNow] = useState(true);
  const createAddonMut = useCreateProjectAddon();
  const deleteAddonMut = useDeleteProjectAddon();
  const genAddonInvMut = useGenerateProjectAddonInvoice();
  const isClient = Boolean(user?.linkedClientId);
  const isAdmin =
    Boolean(user?.isSuperAdmin) ||
    activeRole?.slug === "super-admin" ||
    activeRole?.slug === "admin";

  const { data: project, isLoading, error } = useProjectById(projectId);
  const addMilestoneMut = useAddMilestone();
  const toggleMilestoneMut = useToggleMilestone();
  const deleteMilestoneMut = useDeleteMilestone();
  const createTaskMut = useCreateTask();
  const taskStatusMut = useUpdateTaskStatus();
  const assignMut = useAssignProject();
  const unassignMut = useUnassignProject();
  const commMut = useSetupProjectCommissions();
  const statusMut = useUpdateProjectStatus();

  const { data: users = [] } = useQuery({
    queryKey: ["rbac-users"],
    enabled: isAdmin,
    queryFn: async () => (await apiClient.get<Array<{ id: string; fullName: string; email: string; avatarUrl?: string | null; isSuperAdmin?: boolean; roleName?: string | null; employeeProfile?: { department?: { name: string } | null; designation?: { title: string } | null; documents?: Array<{ docType: string; fileUrl: string }> } | null }>>("/api/rbac/users", { all: "true" })).data,
  });
  const { data: teams = [] } = useQuery({
    queryKey: ["rbac-teams"],
    enabled: isAdmin,
    queryFn: async () => (await apiClient.get<Array<{ id: string; name: string }>>("/api/rbac/teams", { all: "true" })).data,
  });

  // Inline Milestone composer
  const [msTitle, setMsTitle] = useState("");
  const [msDue, setMsDue] = useState("");

  // Inline Task composer
  const [taskTitle, setTaskTitle] = useState("");
  const [taskAssignee, setTaskAssignee] = useState("");
  const [taskPriority, setTaskPriority] = useState("HIGH");

  // Inline Team assignment
  const [assignUserId, setAssignUserId] = useState("");
  const [assignTeamId, setAssignTeamId] = useState("");
  const [assignRole, setAssignRole] = useState("Developer");

  // Unassign with mandatory reason modal
  const [unassignId, setUnassignId] = useState<string | null>(null);
  const [unassignReason, setUnassignReason] = useState("");

  // Inline Commission setup
  const [showCommForm, setShowCommForm] = useState(false);
  const [commUserId, setCommUserId] = useState("");
  const [commRoleLabel, setCommRoleLabel] = useState("Lead Developer");
  const [commBasis, setCommBasis] = useState<string>("");
  const [commPayoutType, setCommPayoutType] = useState<"PERCENTAGE" | "FIXED_AMOUNT">("PERCENTAGE");
  const [commRate, setCommRate] = useState<string>("15");

  // Complete Project + Complimentary Free Offers Modal
  const [completeModalMode, setCompleteModalMode] = useState<"complete" | "add-offer" | null>(null);

  // Live URL / Repo inline edit
  const [liveUrl, setLiveUrl] = useState("");
  useEffect(() => {
    if (project?.repoOrLiveUrl !== undefined) setLiveUrl(project.repoOrLiveUrl || "");
  }, [project?.repoOrLiveUrl]);

  if (isLoading) return <DetailPageSkeleton />;
  if (error || !project) return <p className="text-xs text-danger p-8 text-center">{error instanceof Error ? error.message : "Project not found"}</p>;

  const milestones = project.milestones ?? [];
  const doneMilestones = milestones.filter((m) => m.isCompleted).length;
  const pendingMilestones = milestones.length - doneMilestones;
  const rawActiveAssignments = project.assignments.filter((a) => a.isActive);
  const seenAssignKeys = new Set<string>();
  const activeAssignments = rawActiveAssignments.filter((a) => {
    const key = a.user?.id ? `U:${a.user.id}` : a.team?.id ? `T:${a.team.id}` : a.id;
    if (seenAssignKeys.has(key)) return false;
    seenAssignKeys.add(key);
    return true;
  });
  const assignedUserIds = new Set(activeAssignments.map((a) => a.user?.id).filter(Boolean) as string[]);
  const assignedTeamIds = new Set(activeAssignments.map((a) => a.team?.id).filter(Boolean) as string[]);
  const pastAssignments = project.assignments.filter((a) => !a.isActive);
  const tasks = project.tasks ?? [];
  const invoices = project.invoices ?? [];
  const quotations = project.quotations ?? [];
  const certificates = project.certificates ?? [];
  const tickets = project.tickets ?? [];

  const totalInvoiced = invoices.reduce((s, i) => s + Number(i.grandTotal), 0);
  const totalPrincipalInvoiced = invoices
    .filter((i) => i.status !== "CANCELLED")
    .reduce((s, i) => s + Math.max(0, Number((i as { subtotal?: number | string }).subtotal ?? i.grandTotal) - Number((i as { discountAmount?: number | string }).discountAmount ?? 0)), 0);
  const totalDue = invoices.reduce((s, i) => s + Number(i.balanceDue), 0);
  const canMarkCompleted = project.status !== "COMPLETED" && (milestones.length === 0 || pendingMilestones === 0);

  const deptBadgeClass = (dept?: string | null) => {
    const d = (dept || "").toLowerCase();
    if (/dev|tech|eng|software|web|app|it/.test(d)) return "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800";
    if (/market|seo|smm|ads|social|growth/.test(d)) return "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800";
    if (/sales|bd|business/.test(d)) return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800";
    if (/design|creative|video|ui|ux|media/.test(d)) return "bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/60 dark:text-pink-300 dark:border-pink-800";
    if (/account|finance|bill/.test(d)) return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800";
    if (/hr|human|admin|oper|coord/.test(d)) return "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800";
    if (/legal|compliance/.test(d)) return "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800";
    if (/super\s*admin/.test(d)) return "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800";
    return "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
  };

  const userOptions = users.map((u) => {
    const dept = u.employeeProfile?.department?.name;
    const desig = u.roleName || u.employeeProfile?.designation?.title;
    const deptLabel =
      dept && desig && dept.toLowerCase() !== desig.toLowerCase()
        ? `${dept} • ${desig}`
        : desig || dept || (u.isSuperAdmin ? "Super Admin" : undefined);
    const photo = u.avatarUrl || u.employeeProfile?.documents?.find((d) => d.docType === "PASSPORT_PHOTO")?.fileUrl || null;
    return {
      value: u.id,
      label: u.fullName,
      subtitle: u.email,
      badge: deptLabel,
      badgeClassName: deptBadgeClass(desig || dept || (u.isSuperAdmin ? "Super Admin" : undefined)),
      avatarUrl: photo ? resolveUploadUrl(photo) : null,
    };
  });
  const assignableUserOptions = userOptions.filter((u) => !assignedUserIds.has(u.value));
  const projectAssignedUserOptions = activeAssignments
    .filter((a) => Boolean(a.user?.id))
    .map((a) => {
      const u = a.user!;
      const existing = userOptions.find((o) => o.value === u.id);
      if (existing) return existing;
      const uDept = u.employeeProfile?.department?.name;
      const uDesig = u.roleName || u.employeeProfile?.designation?.title;
      const deptLabel =
        uDept && uDesig && uDept.toLowerCase() !== uDesig.toLowerCase()
          ? `${uDept} • ${uDesig}`
          : uDesig || uDept || (u.isSuperAdmin ? "Super Admin" : undefined);
      const photo = u.avatarUrl || u.employeeProfile?.documents?.[0]?.fileUrl || null;
      return {
        value: u.id,
        label: u.fullName,
        subtitle: u.email,
        badge: deptLabel,
        badgeClassName: deptBadgeClass(uDesig || uDept || (u.isSuperAdmin ? "Super Admin" : undefined)),
        avatarUrl: photo ? resolveUploadUrl(photo) : null,
      };
    });
  const projectAssignedUsers = projectAssignedUserOptions.map((o) => ({ id: o.value, fullName: o.label, email: o.subtitle }));
  const teamOptions = teams.map((t) => ({ value: t.id, label: t.name }));
  const assignableTeamOptions = teamOptions.filter((t) => !assignedTeamIds.has(t.value));

  const handleAddMilestone = async (e: FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim()) return;
    try {
      await addMilestoneMut.mutateAsync({ projectId: project.id, title: msTitle.trim(), dueDate: msDue || null });
      setMsTitle("");
      setMsDue("");
      toast.success("Milestone added");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add milestone");
    }
  };

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    try {
      await createTaskMut.mutateAsync({
        branchId: project.branchId,
        projectId: project.id,
        title: taskTitle.trim(),
        priority: taskPriority,
        assignedToId: taskAssignee || null,
      });
      setTaskTitle("");
      setTaskAssignee("");
      toast.success("Task added to project");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add task");
    }
  };

  const handleAssign = async () => {
    if (!assignUserId && !assignTeamId) return toast.error("Pick a user or team pod");
    try {
      await assignMut.mutateAsync({
        projectId: project.id,
        body: { userId: assignUserId || null, teamId: assignTeamId || null, roleInProj: assignRole || "Member" },
      });
      setAssignUserId("");
      setAssignTeamId("");
      toast.success("Team member assigned & notified");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Assign failed");
    }
  };

  const handleSaveCommission = async () => {
    const rateVal = Number(commRate);
    const basisVal = Number(totalPrincipalInvoiced || commBasis || totalInvoiced || (commPayoutType === "FIXED_AMOUNT" ? rateVal : 0));
    if (!commUserId || basisVal <= 0 || rateVal <= 0) {
      return toast.error("Select earner and enter valid basis & rate/amount");
    }
    try {
      await commMut.mutateAsync({
        projectId: project.id,
        body: {
          grandTotalBasisAmount: basisVal,
          allocations: [{ userId: commUserId, roleLabel: commRoleLabel, commissionBasis: "GRAND_TOTAL", payoutType: commPayoutType, rateValue: rateVal }],
        },
      });
      setShowCommForm(false);
      setCommUserId("");
      toast.success("Project commission split saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save commission");
    }
  };

  return (
    <div className="space-y-5">
      {/* Header + Action Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/projects" className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-primary mb-1">
            <ArrowLeft size={13} /> Back to Projects
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-extrabold tracking-tight text-foreground">{project.title}</h1>
            <Badge tone="blue">{project.projectCode}</Badge>
            <StatusBadge status={project.status} />
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Client:{" "}
            <Link href={`/clients/${project.client.id}`} className="font-bold text-primary hover:underline">
              {project.client.companyName}
            </Link>
            {project.deadlineDate ? ` • Deadline: ${formatDateDMY(project.deadlineDate)}` : " • Deadline: No Deadline"}
            {projPerm.canEdit && !isClient && !editingDeadline && (
              <button
                type="button"
                onClick={() => {
                  setDeadlineDraft(project.deadlineDate ? String(project.deadlineDate).slice(0, 10) : "");
                  setEditingDeadline(true);
                }}
                className="ml-1.5 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                ({project.deadlineDate ? "Change" : "Set Deadline"})
              </button>
            )}
            {editingDeadline && (
              <span className="inline-flex items-center gap-1 ml-2">
                <input
                  type="date"
                  value={deadlineDraft}
                  onChange={(e) => setDeadlineDraft(e.target.value)}
                  className="h-6 px-1.5 text-[11px] rounded-sm border border-border bg-surface text-foreground"
                />
                <button
                  type="button"
                  disabled={savingDeadline}
                  onClick={async () => {
                    setSavingDeadline(true);
                    try {
                      await apiClient.patch(`/api/projects/${project.id}`, { deadlineDate: deadlineDraft || null });
                      await qc.invalidateQueries({ queryKey: ["erp-project-detail", project.id] });
                      await qc.invalidateQueries({ queryKey: ["erp-projects"] });
                      toast.success(deadlineDraft ? "Deadline updated" : "Deadline cleared");
                      setEditingDeadline(false);
                    } catch (e) {
                      toast.error(e instanceof Error ? e.message : "Failed to update deadline");
                    } finally {
                      setSavingDeadline(false);
                    }
                  }}
                  className="px-2 py-0.5 rounded-sm bg-primary text-white text-[10.5px] font-bold cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingDeadline(false)}
                  className="px-1.5 py-0.5 rounded-sm border border-border text-[10.5px] cursor-pointer"
                >
                  Cancel
                </button>
              </span>
            )}
            {project.repoOrLiveUrl ? (
              <>
                {" • "}
                <a href={project.repoOrLiveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-blue-600 hover:underline font-semibold">
                  Live / Repo <ExternalLink size={11} />
                </a>
              </>
            ) : null}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {invPerm.canCreate && !isClient && (
            <Link href={`/invoices?new=1&sourceType=PROJECT&clientId=${project.client.id}&projectId=${project.id}`}>
              <Button size="sm" variant="secondary"><Receipt size={13} /> Bill Project</Button>
            </Link>
          )}

          {project.status === "COMPLETED" ? (
            <>
              <Badge tone="emerald"><CheckCircle2 size={12} /> Completed</Badge>
              {projPerm.canEdit && !isClient && (
                <Button size="sm" variant="secondary" onClick={() => setCompleteModalMode("add-offer")}>
                  <Gift size={13} className="text-emerald-600" /> + Free Offer
                </Button>
              )}
            </>
          ) : canMarkCompleted ? (
            projPerm.canEdit && !isClient ? (
              <Button size="sm" variant="success" onClick={() => setCompleteModalMode("complete")}>
                <CheckCircle2 size={13} /> Complete Project
              </Button>
            ) : null
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-amber-300 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs font-semibold">
              <Lock size={12} /> Complete {pendingMilestones} milestone(s) to finish
            </div>
          )}
        </div>
      </div>

      {/* 4 Colorful 3D KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard
          icon={FolderKanban}
          colorClass="bg-gradient-to-br from-blue-500 to-indigo-600"
          value={`${project.progressPercent}%`}
          label="Project Progress"
          badgeText={project.status.replaceAll("_", " ")}
          badgeTone="blue"
        />
        <KpiCard
          icon={ListChecks}
          colorClass="bg-gradient-to-br from-emerald-500 to-teal-600"
          value={`${doneMilestones} / ${milestones.length}`}
          label="Milestones Completed"
          badgeText={`${tasks.filter((t) => t.status === "DONE").length}/${tasks.length} Tasks Done`}
          badgeTone="emerald"
        />
        <KpiCard
          icon={Users}
          colorClass="bg-gradient-to-br from-violet-500 to-purple-600"
          value={activeAssignments.length}
          label="Active Team Members"
          badgeText={pastAssignments.length ? `${pastAssignments.length} Past Unassigned` : "Active Squad"}
          badgeTone="purple"
        />
        <KpiCard
          icon={DollarSign}
          colorClass="bg-gradient-to-br from-rose-500 to-pink-600"
          value={`₹${totalInvoiced.toLocaleString("en-IN")}`}
          label="Project Invoiced"
          badgeText={totalDue > 0 ? `Due: ₹${totalDue.toLocaleString("en-IN")}` : invoices.length ? "100% Paid" : "Not Billed Yet"}
          badgeTone={totalDue > 0 ? "rose" : "emerald"}
        />
      </div>

      <Tabs
        activeTab={projTab}
        onChange={setProjTab}
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "invoices", label: `Invoices (${invoices.length})` },
          { id: "quotations", label: `Quotations (${quotations.length})` },
          { id: "certificates", label: `Certificates (${certificates.length})` },
          { id: "tasks-list", label: `Tasks List (${tasks.length})` },
          { id: "tasks-kanban", label: "Tasks Kanban" },
          { id: "milestones", label: `Milestones (${doneMilestones}/${milestones.length})` },
          { id: "gantt", label: "Gantt" },
          { id: "notes", label: "Notes" },
          { id: "files", label: "Files" },
          { id: "comments", label: "Comments" },
          { id: "timesheets", label: "Timesheets" },
          { id: "addons", label: `Add-ons (${project.addons?.length ?? 0})` },
          { id: "expenses", label: `Expenses (${project.expenses?.length ?? 0})` },
        ]}
      />

      {projTab === "addons" && (
        <div className="card-3d p-4 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h3 className="text-sm font-extrabold">Project Add-ons &amp; Extra Billable Scope</h3><p className="text-muted-foreground">Add extra features or change requests with add-on billing amount and generate a linked invoice in 1 click.</p></div>
            <Badge tone="blue" className="font-mono">Total Add-ons: ₹{(project.addons ?? []).reduce((s, a) => s + Number(a.amount || 0), 0).toLocaleString("en-IN")}</Badge>
          </div>
          {!isClient && projPerm.canEdit && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.5fr_1.5fr_120px_110px_80px_auto] gap-2 items-end p-3 rounded-xl bg-muted/30 border border-border">
              <div><Label required>Add-on Title</Label><Input value={addonTitle} onChange={(e) => setAddonTitle(e.target.value)} placeholder="e.g. WhatsApp Alert Module" /></div>
              <div><Label>Description</Label><Input value={addonDesc} onChange={(e) => setAddonDesc(e.target.value)} placeholder="Optional scope details..." /></div>
              <div><Label required>Amount (₹)</Label><Input type="number" min={1} value={addonAmount} onChange={(e) => setAddonAmount(e.target.value)} placeholder="5000" /></div>
              <div><Label>Tax Mode</Label><select value={addonBillingType} onChange={(e) => setAddonBillingType(e.target.value as "GST" | "NON_GST")} className="inputField"><option value="GST">GST</option><option value="NON_GST">Non-GST</option></select></div>
              <div><Label>GST %</Label><Input type="number" min={0} max={28} disabled={addonBillingType === "NON_GST"} value={addonBillingType === "NON_GST" ? "0" : addonGstRate} onChange={(e) => setAddonGstRate(e.target.value)} /></div>
              <Button size="sm" isLoading={createAddonMut.isPending} disabled={addonTitle.trim().length < 2 || Number(addonAmount) <= 0} onClick={async () => {
                try {
                  await createAddonMut.mutateAsync({ projectId: project.id, body: { title: addonTitle.trim(), description: addonDesc.trim() || undefined, amount: Number(addonAmount), billingType: addonBillingType, gstRate: addonBillingType === "NON_GST" ? 0 : Number(addonGstRate || 18) } });
                  setAddonTitle(""); setAddonDesc(""); setAddonAmount("");
                  toast.success("Project add-on added");
                } catch (e) { toast.error(e instanceof Error ? e.message : "Failed to add project add-on"); }
              }}><Plus size={13} /> Add</Button>
            </div>
          )}
          {(project.addons ?? []).length === 0 ? <p className="text-center text-muted-foreground py-6">No project add-ons added yet.</p> : (
            <div className="overflow-x-auto">
              <div className="flex justify-end mb-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground cursor-pointer">
                  <input type="checkbox" checked={addonSendNow} onChange={(e) => setAddonSendNow(e.target.checked)} className="accent-primary" />
                  <span>Auto-send Add-on Invoice to Client (Email + WhatsApp)</span>
                </label>
              </div>
              <table className="w-full text-xs">
                <thead className="bg-muted border-b border-border"><tr><th className="p-2.5 text-left">Add-on Scope</th><th className="p-2.5 text-right">Base Amount</th><th className="p-2.5 text-center">Tax</th><th className="p-2.5 text-left">Linked Invoice</th><th className="p-2.5 text-center">Status</th><th className="p-2.5 text-right">Actions</th></tr></thead>
                <tbody className="divide-y divide-border/70">
                  {(project.addons ?? []).map((ad) => (
                    <tr key={ad.id}>
                      <td className="p-2.5"><p className="font-bold">{ad.title}</p>{ad.description && <p className="text-[11px] text-muted-foreground">{ad.description}</p>}</td>
                      <td className="p-2.5 text-right font-mono font-bold">₹{Number(ad.amount).toLocaleString("en-IN")}</td>
                      <td className="p-2.5 text-center"><Badge tone="slate">{ad.billingType === "GST" ? `GST ${Number(ad.gstRate)}%` : "Non-GST"}</Badge></td>
                      <td className="p-2.5">{ad.invoice ? <Link href={`/invoices/${ad.invoice.id}`} className="font-mono font-bold text-primary hover:underline">{ad.invoice.invoiceNo} (₹{Number(ad.invoice.grandTotal).toLocaleString("en-IN")})</Link> : <span className="text-muted-foreground">Not Billed Yet</span>}</td>
                      <td className="p-2.5 text-center"><StatusBadge status={ad.status} /></td>
                      <td className="p-2.5 text-right">
                        {!ad.invoice && !isClient && (
                          <div className="inline-flex items-center gap-1.5">
                            {invPerm.canCreate && <Button size="sm" isLoading={genAddonInvMut.isPending} onClick={async () => { try { const res = await genAddonInvMut.mutateAsync({ addonId: ad.id, body: { billingType: ad.billingType, showDueDate: true, sendImmediately: addonSendNow } }); toast.success(`Generated invoice ${res.invoice.invoiceNo}`); } catch (e) { toast.error(e instanceof Error ? e.message : "Invoice generation failed"); } }}>Generate Invoice</Button>}
                            {projPerm.canDelete && <Button size="sm" variant="ghost" className="text-rose-600" onClick={async () => { try { await deleteAddonMut.mutateAsync(ad.id); toast.success("Add-on removed"); } catch (e) { toast.error(e instanceof Error ? e.message : "Delete failed"); } }}><Trash2 size={13} /></Button>}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {projTab === "quotations" && (
        <div className="card-3d overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="p-2.5 text-left">Quotation No</th>
                <th className="p-2.5 text-left">Title / Type</th>
                <th className="p-2.5 text-left">Valid Until</th>
                <th className="p-2.5 text-right">Total</th>
                <th className="p-2.5 text-center">Status</th>
                <th className="p-2.5 text-right">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {quotations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-muted-foreground">
                    No quotations created for this project yet.
                  </td>
                </tr>
              ) : quotations.map((q) => (
                <tr key={q.id}>
                  <td className="p-2.5 font-mono font-bold text-primary">{q.quotationNo}</td>
                  <td className="p-2.5">
                    <p className="font-bold">{q.proposalMetaJson?.title || q.docType}</p>
                    <p className="text-[10.5px] text-muted-foreground">{q.billingType} • {formatDateDMY(q.createdAt)}</p>
                  </td>
                  <td className="p-2.5 font-mono">{formatDateDMY(q.validUntil)}</td>
                  <td className="p-2.5 text-right font-mono font-bold">₹{Number(q.grandTotal).toLocaleString("en-IN")}</td>
                  <td className="p-2.5 text-center"><StatusBadge status={q.status} /></td>
                  <td className="p-2.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button size="sm" variant="secondary" onClick={() => setPreviewQuotationId(q.id)}>
                        <Eye size={12} /> View Quotation
                      </Button>
                      {q.publicActionToken && (
                        <Link href={`/proposals/${q.publicActionToken}`} target="_blank" className="text-primary hover:underline font-bold inline-flex items-center gap-1">
                          Proposal <ExternalLink size={11} />
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {projTab === "certificates" && (
        <div className="card-3d overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="p-2.5 text-left">Certificate No</th>
                <th className="p-2.5 text-left">Title &amp; Scope</th>
                <th className="p-2.5 text-left">Issued / Valid Until</th>
                <th className="p-2.5 text-center">Status</th>
                <th className="p-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {certificates.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-muted-foreground">
                    No certificates issued for this project yet.
                  </td>
                </tr>
              ) : certificates.map((c) => (
                <tr key={c.id}>
                  <td className="p-2.5 font-mono font-bold text-primary">{c.certificateNo}</td>
                  <td className="p-2.5">
                    <p className="font-bold">{c.certificateTitle}</p>
                    <p className="text-[10.5px] text-muted-foreground">{c.awardedForSummary}</p>
                  </td>
                  <td className="p-2.5 font-mono">
                    {formatDateDMY(c.issuedDate)}
                    <span className="block text-[10px] text-muted-foreground">{c.validUntil ? `Until ${formatDateDMY(c.validUntil)}` : "Lifetime"}</span>
                  </td>
                  <td className="p-2.5 text-center"><StatusBadge status={c.status} /></td>
                  <td className="p-2.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button size="sm" variant="secondary" onClick={() => setPrintCertId(c.id)}>
                        <Eye size={12} /> View / Download
                      </Button>
                      <Link href={`/public/verify?token=${encodeURIComponent(c.publicVerifyToken)}`} target="_blank" className="text-primary hover:underline font-bold inline-flex items-center gap-1">
                        Verify <ExternalLink size={11} />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {projTab === "invoices" && (
        <div className="card-3d overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted border-b border-border"><tr><th className="p-2.5 text-left">Invoice No</th><th className="p-2.5 text-left">Type / Date</th><th className="p-2.5 text-right">Total</th><th className="p-2.5 text-right">Due</th><th className="p-2.5 text-center">Status</th></tr></thead>
            <tbody className="divide-y divide-border/70">
              {invoices.length === 0 ? <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No invoices linked yet.</td></tr> : invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="p-2.5 font-mono font-bold"><Link href={`/invoices/${inv.id}`} className="text-primary hover:underline">{inv.invoiceNo}</Link></td>
                  <td className="p-2.5">{inv.billingType} • {String(inv.invoiceDate).slice(0, 10)}</td>
                  <td className="p-2.5 text-right font-mono font-bold">₹{Number(inv.grandTotal).toLocaleString("en-IN")}</td>
                  <td className={`p-2.5 text-right font-mono font-extrabold ${Number(inv.balanceDue) > 0 ? "text-rose-600" : "text-emerald-600"}`}>₹{Number(inv.balanceDue).toLocaleString("en-IN")}</td>
                  <td className="p-2.5 text-center"><StatusBadge status={inv.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {["tasks-list", "tasks-kanban", "gantt", "notes", "files", "comments", "timesheets", "expenses"].includes(projTab) && (
        <WorkTabsPanel
          activeTab={projTab as "tasks-list" | "tasks-kanban" | "gantt" | "notes" | "files" | "comments" | "timesheets" | "expenses"}
          entityType="PROJECT"
          entityId={project.id}
          branchId={project.branchId}
          tasks={tasks}
          ganttItems={[
            ...milestones.map((m) => ({ id: m.id, title: `Milestone: ${m.title}`, startDate: project.startDate, endDate: m.dueDate, progressPct: m.isCompleted ? 100 : 25, status: m.isCompleted ? "COMPLETED" : "IN_PROGRESS" })),
            ...tasks.map((t) => ({ id: t.id, title: `Task: ${t.title}`, startDate: project.startDate, endDate: t.dueDate, progressPct: t.status === "DONE" ? 100 : t.status === "REVIEW" ? 80 : t.status === "IN_PROGRESS" ? 50 : 10, status: t.status })),
          ]}
          expenses={project.expenses ?? []}
          users={projectAssignedUsers}
          onInvalidate={() => { qc.invalidateQueries({ queryKey: ["erp-project-detail", project.id] }); }}
        />
      )}

      {/* Main 3-Column Workspace (Overview & Milestones) */}
      {(projTab === "overview" || projTab === "milestones") && (
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Left 2 Columns: Milestones + Tasks + Commissions */}
        <div className="xl:col-span-2 space-y-5">
          {/* 1. Milestones Panel (Inline — Auto-Calculates Progress %) */}
          <div className="card-3d p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-foreground">
                Project Milestones ({doneMilestones}/{milestones.length})
              </h2>
              <div className="w-40 h-2 rounded-sm bar-groove-3d overflow-hidden">
                <div
                  style={{ width: `${project.progressPercent}%` }}
                  className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 bar-fill-3d transition-all"
                />
              </div>
            </div>

            {projPerm.canEdit && !isClient && (
              <form onSubmit={handleAddMilestone} className="grid grid-cols-1 sm:grid-cols-[1fr_140px_auto] gap-2">
                <Input value={msTitle} onChange={(e) => setMsTitle(e.target.value)} placeholder="Add milestone (e.g. UI Wireframes, Backend API, Go-Live)..." />
                <Input type="date" value={msDue} onChange={(e) => setMsDue(e.target.value)} />
                <Button type="submit" size="sm" isLoading={addMilestoneMut.isPending} disabled={!msTitle.trim()}>
                  <Plus size={13} /> Add Milestone
                </Button>
              </form>
            )}

            {milestones.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3 text-center">No milestones yet — add one above to track % progress automatically.</p>
            ) : (
              <div className="divide-y divide-border/70 border border-border rounded-sm">
                {milestones.map((m) => (
                  <div key={m.id} className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs bg-surface hover:bg-muted/30">
                    <label className="inline-flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={m.isCompleted}
                        disabled={!projPerm.canEdit || isClient}
                        onChange={() => toggleMilestoneMut.mutate({ milestoneId: m.id, isCompleted: !m.isCompleted })}
                        className="accent-primary h-4 w-4 cursor-pointer"
                      />
                      <span className={`font-semibold truncate ${m.isCompleted ? "line-through text-muted-foreground" : "text-foreground"}`}>
                        {m.title}
                      </span>
                    </label>
                    <div className="flex items-center gap-2 shrink-0">
                      {m.dueDate && <span className="text-[10.5px] font-mono text-muted-foreground">{formatDateDMY(m.dueDate)}</span>}
                      <Badge tone={m.isCompleted ? "emerald" : "slate"}>{m.isCompleted ? "Done" : "Pending"}</Badge>
                      {projPerm.canDelete && !isClient && (
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-danger" onClick={() => deleteMilestoneMut.mutate(m.id)}>
                          <Trash2 size={12} />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Project Tasks Panel (Inline Add + Status Progression) */}
          <div className="card-3d p-4 space-y-3">
            <h2 className="text-sm font-extrabold text-foreground">Project Tasks ({tasks.length})</h2>

            {taskPerm.canCreate && !isClient && (
              <form onSubmit={handleAddTask} className="grid grid-cols-1 sm:grid-cols-[1fr_180px_110px_auto] gap-2">
                <Input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Add task for this project..." />
                {projPerm.canEdit ? (
                  <SearchableSelect options={projectAssignedUserOptions} value={taskAssignee} onChange={setTaskAssignee} placeholder="Assign to (project team)..." />
                ) : (
                  <div />
                )}
                <SearchableSelect
                  isClearable={false}
                  value={taskPriority}
                  onChange={setTaskPriority}
                  options={["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => ({ value: p, label: p }))}
                />
                <Button type="submit" size="sm" isLoading={createTaskMut.isPending} disabled={!taskTitle.trim()}>
                  <Plus size={13} /> Add Task
                </Button>
              </form>
            )}

            {tasks.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3 text-center">No tasks logged for this project yet.</p>
            ) : (
              <div className="divide-y divide-border/70 border border-border rounded-sm">
                {tasks.map((t) => {
                  const nextState = TASK_FLOW[t.status];
                  return (
                    <div key={t.id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className={`font-bold ${t.status === "DONE" ? "line-through text-muted-foreground" : "text-foreground"}`}>{t.title}</p>
                        <p className="text-[10.5px] text-muted-foreground">Assignee: {t.assignedTo?.fullName || "Unassigned"}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge tone={t.priority === "HIGH" || t.priority === "URGENT" ? "rose" : "blue"}>{t.priority}</Badge>
                        <StatusBadge status={t.status} />
                        {taskPerm.canEdit && nextState && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => taskStatusMut.mutate({ id: t.id, status: nextState })}
                          >
                            → {nextState.replaceAll("_", " ")}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. Project Commissions & Earnings (Admin) */}
          {isAdmin && (
            <div className="card-3d p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-extrabold text-foreground">Project Commissions (Grand Total Full-Payment Gate)</h2>
                  <p className="text-[11px] text-muted-foreground">Automatically releases to ELIGIBLE only when Project is COMPLETED and client invoices have ₹0 due.</p>
                </div>
                {projPerm.canEdit && (
                  <Button size="sm" variant="secondary" onClick={() => { setCommBasis(String(totalPrincipalInvoiced || totalInvoiced || "")); setShowCommForm((v) => !v); }}>
                    <DollarSign size={12} /> {showCommForm ? "Hide" : "Add Split"}
                  </Button>
                )}
              </div>

              {showCommForm && (
                <div className="p-3 rounded-sm border border-border bg-muted/30 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 items-end">
                  <div className="lg:col-span-2">
                    <Label required>Earner (Assigned Members Only)</Label>
                    <SearchableSelect options={projectAssignedUserOptions} value={commUserId} onChange={setCommUserId} placeholder="Select assigned member..." />
                  </div>
                  <div><Label required>Role</Label><Input value={commRoleLabel} onChange={(e) => setCommRoleLabel(e.target.value)} /></div>
                  <div>
                    <Label required>Payout Type</Label>
                    <select
                      value={commPayoutType}
                      onChange={(e) => {
                        const next = e.target.value as "PERCENTAGE" | "FIXED_AMOUNT";
                        setCommPayoutType(next);
                        setCommRate(next === "PERCENTAGE" ? "15" : "5000");
                      }}
                      className="inputField"
                    >
                      <option value="PERCENTAGE">Percentage (%)</option>
                      <option value="FIXED_AMOUNT">Flat Amount (₹)</option>
                    </select>
                  </div>
                  <div className="flex gap-1.5 items-end">
                    <div className="flex-1"><Label required>{commPayoutType === "PERCENTAGE" ? "Rate %" : "Flat (₹)"}</Label><Input type="number" step={commPayoutType === "PERCENTAGE" ? "0.5" : "100"} value={commRate} onChange={(e) => setCommRate(e.target.value)} /></div>
                    <Button size="sm" onClick={handleSaveCommission} isLoading={commMut.isPending}>Save</Button>
                  </div>
                </div>
              )}

              {(project.earnings ?? []).length === 0 ? (
                <p className="text-xs text-muted-foreground">No commission splits configured for this project yet.</p>
              ) : (
                <div className="overflow-x-auto border border-border rounded-sm">
                  <table className="w-full text-xs">
                    <thead className="bg-muted border-b border-border">
                      <tr><th className="p-2 text-left">Earner</th><th className="p-2 text-right">Basis &amp; Rate</th><th className="p-2 text-right">Earned</th><th className="p-2 text-center">Status</th>{(projPerm.canEdit || projPerm.canDelete) && <th className="p-2 text-right">Actions</th>}</tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {(project.earnings ?? []).map((e) => (
                        <tr key={e.id}>
                          <td className="p-2"><p className="font-bold">{e.user.fullName}</p><p className="text-[10.5px] text-muted-foreground">{e.roleLabel}</p></td>
                          <td className="p-2 text-right">
                            {Number(e.earnedAmount) === Number(e.rateApplied) && Number(e.grandTotalBasisAmount) !== Number(e.rateApplied) * 100
                              ? `Flat ₹${Number(e.rateApplied).toLocaleString("en-IN")}`
                              : `₹${Number(e.grandTotalBasisAmount).toLocaleString("en-IN")} (${Number(e.rateApplied)}%)`}
                          </td>
                          <td className="p-2 text-right font-extrabold text-emerald-600">₹{Number(e.earnedAmount).toLocaleString("en-IN")}</td>
                          <td className="p-2 text-center"><StatusBadge status={e.status} /></td>
                          {(projPerm.canEdit || projPerm.canDelete) && (
                            <td className="p-2 text-right">
                              {e.status !== "PAID" ? (
                                <div className="inline-flex items-center gap-1">
                                  {projPerm.canEdit && (
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 text-amber-600"
                                      title="Modify Commission Split"
                                      onClick={() => {
                                        const isFlat = Number(e.earnedAmount) === Number(e.rateApplied) && Number(e.grandTotalBasisAmount) !== Number(e.rateApplied) * 100;
                                        setEditCommRow({
                                          id: e.id,
                                          userName: e.user.fullName,
                                          roleLabel: e.roleLabel,
                                          payoutType: isFlat ? "FIXED_AMOUNT" : "PERCENTAGE",
                                          basis: String(e.grandTotalBasisAmount),
                                          rate: String(e.rateApplied),
                                        });
                                      }}
                                    >
                                      <Pencil size={12} />
                                    </Button>
                                  )}
                                  {projPerm.canDelete && (
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 text-danger"
                                      title="Remove Commission Split"
                                      onClick={async () => {
                                        try {
                                          await apiClient.delete(`/api/projects/commissions/${e.id}`);
                                          await qc.invalidateQueries({ queryKey: ["erp-project-detail", project.id] });
                                          toast.success("Commission split moved to Recycle Bin");
                                        } catch (err) {
                                          toast.error(err instanceof Error ? err.message : "Delete failed");
                                        }
                                      }}
                                    >
                                      <Trash2 size={12} />
                                    </Button>
                                  )}
                                </div>
                              ) : (
                                <span className="text-[10px] text-muted-foreground">Settled</span>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Team Assignment + Repo/Live URL + Linked Invoices + Support Tickets */}
        <div className="space-y-4">
          {/* Team & Unassign Panel */}
          <div className="card-3d p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-foreground">Assigned Team ({activeAssignments.length})</h3>
            {projPerm.canEdit && !isClient && (
              <div className="space-y-2 p-2.5 rounded-sm bg-muted/30 border border-border">
                <SearchableSelect options={assignableUserOptions} value={assignUserId} onChange={setAssignUserId} placeholder="Assign Staff Member..." />
                <SearchableSelect options={assignableTeamOptions} value={assignTeamId} onChange={setAssignTeamId} placeholder="Or Assign Team Pod..." />
                <div className="flex gap-2">
                  <Input value={assignRole} onChange={(e) => setAssignRole(e.target.value)} placeholder="Role (e.g. Frontend Dev)" />
                  <Button size="sm" onClick={handleAssign} isLoading={assignMut.isPending}><UserPlus size={12} /> Assign</Button>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              {activeAssignments.length === 0 ? (
                <p className="text-xs text-amber-600 font-semibold">Unassigned — tickets will broadcast to fallback roles.</p>
              ) : (
                activeAssignments.map((a) => {
                  const uDept = a.user?.employeeProfile?.department?.name;
                  const uDesig = a.user?.roleName || a.user?.employeeProfile?.designation?.title;
                  const uBadge =
                    uDept && uDesig && uDept.toLowerCase() !== uDesig.toLowerCase()
                      ? `${uDept} • ${uDesig}`
                      : uDept || uDesig || (a.user?.isSuperAdmin ? "Super Admin" : null);
                  const uPhoto = a.user?.avatarUrl || a.user?.employeeProfile?.documents?.[0]?.fileUrl || null;
                  return (
                    <div key={a.id} className="p-2 rounded-sm border border-border flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {a.user ? <UserAvatar name={a.user.fullName} avatarUrl={uPhoto} size="sm" /> : <p className="font-bold">Team: {a.team?.name}</p>}
                          {uBadge && (
                            <span className={`px-1.5 py-0.5 rounded-sm border text-[10px] font-semibold ${deptBadgeClass(uDept || uDesig || (a.user?.isSuperAdmin ? "Super Admin" : undefined))}`}>
                              {uBadge}
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-muted-foreground mt-0.5">{a.roleInProj || "Member"} • Assigned {new Date(a.assignedAt).toLocaleDateString("en-IN")}</p>
                      </div>
                      {projPerm.canEdit && !isClient && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-danger h-7 px-2"
                        onClick={() => { setUnassignId(a.id); setUnassignReason(""); }}
                      >
                        <UserMinus size={12} /> Unassign
                      </Button>
                    )}
                  </div>
                  );
                })
              )}
            </div>

            {pastAssignments.length > 0 && (
              <div className="pt-2 border-t border-border space-y-1">
                <p className="text-[10px] font-bold uppercase text-muted-foreground">Unassignment Audit ({pastAssignments.length})</p>
                {pastAssignments.map((pa) => (
                  <div key={pa.id} className="text-[11px] text-muted-foreground bg-muted/40 border border-border/60 p-2 rounded-sm space-y-0.5">
                    <p className="font-semibold text-foreground">{pa.user?.fullName || pa.team?.name} ({pa.roleInProj || "Member"})</p>
                    <p className="font-mono text-[10px] text-rose-600 font-semibold">
                      Unassigned: {pa.unassignedAt ? new Date(pa.unassignedAt).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}
                      {pa.unassignedBy?.fullName ? ` by ${pa.unassignedBy.fullName}` : ""}
                    </p>
                    <p>Reason: {pa.unassignedReason || "—"}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Complimentary Free Offers (Domain / Server / SSL / AMC) */}
          <div className="card-3d p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-foreground inline-flex items-center gap-1.5">
                <Gift size={14} className="text-emerald-600" /> Complimentary Offers ({project.complimentaryEngagements?.length ?? 0})
              </h3>
              <Button size="sm" variant="secondary" className="h-7 px-2 text-[11px]" onClick={() => setCompleteModalMode("add-offer")}>
                <Plus size={11} /> Add Offer
              </Button>
            </div>
            {!(project.complimentaryEngagements?.length) ? (
              <p className="text-[11px] text-muted-foreground">
                No complimentary domain/server offers logged yet. Click &quot;Complete Project&quot; or &quot;Add Offer&quot; to track free hosting &amp; 60-day renewal alerts.
              </p>
            ) : (
              <div className="space-y-2">
                {project.complimentaryEngagements.map((ce) => {
                  const m = ce.domainOrServerMeta;
                  const daysLeft = Math.ceil((new Date(ce.serviceEndDate).getTime() - Date.now()) / 86400000);
                  return (
                    <div key={ce.id} className="p-2.5 rounded-sm border border-border bg-muted/30 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-1.5">
                        <Link href={`/engagements/${ce.id}`} className="font-bold text-primary hover:underline truncate">
                          {m?.title || ce.service?.name || ce.engagementCode}
                        </Link>
                        <Badge tone={daysLeft < 0 ? "rose" : daysLeft <= 30 ? "amber" : "emerald"}>
                          {daysLeft < 0 ? `Expired ${Math.abs(daysLeft)}d ago` : `${daysLeft}d left`}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-1.5 text-[10.5px] text-muted-foreground">
                        {m?.isComplimentary && <Badge tone="emerald">FREE TERM</Badge>}
                        {m?.domainName && <span className="inline-flex items-center gap-0.5 font-mono text-foreground"><Globe size={10} /> {m.domainName}</span>}
                        {m?.serverProvider && <span>• {m.serverProvider}</span>}
                      </div>
                      <div className="flex items-center justify-between text-[10.5px] pt-1 border-t border-border/60">
                        <span className="font-mono text-muted-foreground">Exp: {String(ce.serviceEndDate).slice(0, 10)}</span>
                        {Number(m?.postFreeRenewalPrice || 0) > 0 && (
                          <span className="font-mono font-bold text-emerald-700">
                            Renew: ₹{Number(m?.postFreeRenewalPrice).toLocaleString("en-IN")}/{(m?.renewalBillingCycle || "YEARLY").toLowerCase()}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live / Repository URL Quick Save */}
          <div className="card-3d p-4 space-y-2">
            <Label>Staging / Live / Repository URL</Label>
            <div className="flex gap-2">
              <Input value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} placeholder="https://staging.client.com" />
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  try {
                    await statusMut.mutateAsync({ id: project.id, status: project.status, repoOrLiveUrl: liveUrl.trim() || null });
                    toast.success("Project URL updated");
                  } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
                }}
              >
                Save
              </Button>
            </div>
          </div>

          {/* Linked Invoices */}
          <div className="card-3d p-4 space-y-2.5">
            <h3 className="text-sm font-extrabold text-foreground">Linked Invoices ({invoices.length})</h3>
            {invoices.length === 0 ? (
              <p className="text-xs text-muted-foreground">No invoices linked to this project yet.</p>
            ) : (
              <div className="divide-y divide-border/60 text-xs">
                {invoices.map((inv) => (
                  <div key={inv.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <Link href={`/invoices/${inv.id}`} className="font-mono font-bold text-primary hover:underline">{inv.invoiceNo}</Link>
                      <p className="text-[10.5px] text-muted-foreground">Due ₹{Number(inv.balanceDue).toLocaleString("en-IN")}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">₹{Number(inv.grandTotal).toLocaleString("en-IN")}</p>
                      <StatusBadge status={inv.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Project Support Tickets */}
          <div className="card-3d p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-foreground">Support Tickets ({tickets.length})</h3>
              <Link href="/tickets" className="text-[11px] font-bold text-primary hover:underline">All Tickets</Link>
            </div>
            {tickets.length === 0 ? (
              <p className="text-xs text-muted-foreground">No open tickets for this project.</p>
            ) : (
              tickets.map((tk) => (
                <div key={tk.id} className="p-2 rounded-sm border border-border flex items-center justify-between text-xs">
                  <div className="min-w-0">
                    <p className="font-mono font-bold text-primary text-[11px]">{tk.ticketNo}</p>
                    <p className="font-semibold truncate">{tk.subject}</p>
                  </div>
                  <StatusBadge status={tk.status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      )}

      {/* Unassign Mandatory Reason Popup */}
      <AppPopup
        visible={Boolean(unassignId)}
        onClose={() => setUnassignId(null)}
        title="Unassign With Mandatory Reason"
        subtitle="Deactivates assignment, forfeits pending commission share & emails user."
        size="sm"
        footer={
          <>
            <Button
              variant="danger"
              onClick={async () => {
                if (!unassignId) return;
                try {
                  await unassignMut.mutateAsync({ assignmentId: unassignId, reason: unassignReason });
                  toast.success("Unassigned with audit reason");
                  setUnassignId(null);
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Reason min 5 characters");
                }
              }}
            >
              Confirm Unassign
            </Button>
            <Button variant="secondary" onClick={() => setUnassignId(null)}>Cancel</Button>
          </>
        }
      >
        <div>
          <Label required>Reason (min 5 characters)</Label>
          <Input value={unassignReason} onChange={(e) => setUnassignReason(e.target.value)} placeholder="Reassigned to another enterprise project" />
        </div>
      </AppPopup>
      <CompleteProjectModal
        visible={Boolean(completeModalMode)}
        mode={completeModalMode ?? "complete"}
        project={project}
        onClose={() => setCompleteModalMode(null)}
      />
      <QuotationPreviewModal
        id={previewQuotationId}
        onClose={() => setPreviewQuotationId(null)}
      />
      <CertificatePrintModal
        id={printCertId}
        onClose={() => setPrintCertId(null)}
      />
      <AppPopup
        visible={Boolean(editCommRow)}
        onClose={() => setEditCommRow(null)}
        title="Modify Project Commission Split"
        subtitle={editCommRow ? `Earner: ${editCommRow.userName}` : undefined}
        size="sm"
        footer={
          <>
            <Button
              size="sm"
              isLoading={savingCommEdit}
              onClick={async () => {
                if (!editCommRow) return;
                setSavingCommEdit(true);
                try {
                  await apiClient.patch(`/api/projects/commissions/${editCommRow.id}`, {
                    roleLabel: editCommRow.roleLabel,
                    payoutType: editCommRow.payoutType,
                    grandTotalBasisAmount: Number(editCommRow.basis),
                    rateApplied: Number(editCommRow.rate),
                  });
                  await qc.invalidateQueries({ queryKey: ["erp-project-detail", project.id] });
                  toast.success("Commission split updated");
                  setEditCommRow(null);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Update failed");
                } finally {
                  setSavingCommEdit(false);
                }
              }}
            >
              Save Changes
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setEditCommRow(null)}>Cancel</Button>
          </>
        }
      >
        {editCommRow && (
          <div className="space-y-3">
            <div>
              <Label required>Role</Label>
              <Input value={editCommRow.roleLabel} onChange={(e) => setEditCommRow({ ...editCommRow, roleLabel: e.target.value })} />
            </div>
            <div>
              <Label required>Payout Type</Label>
              <select
                value={editCommRow.payoutType}
                onChange={(e) => setEditCommRow({ ...editCommRow, payoutType: e.target.value as "PERCENTAGE" | "FIXED_AMOUNT" })}
                className="inputField"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED_AMOUNT">Flat Amount (₹)</option>
              </select>
            </div>
            <div>
              <Label required>{editCommRow.payoutType === "PERCENTAGE" ? "Rate %" : "Flat Amount (₹)"}</Label>
              <Input type="number" step={editCommRow.payoutType === "PERCENTAGE" ? "0.5" : "100"} value={editCommRow.rate} onChange={(e) => setEditCommRow({ ...editCommRow, rate: e.target.value })} />
            </div>
          </div>
        )}
      </AppPopup>
    </div>
  );
}
