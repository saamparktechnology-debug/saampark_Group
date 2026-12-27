"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Camera,
  CheckCircle2,
  Clapperboard,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Flame,
  Hash,
  Heart,
  Image as ImageIcon,
  Layers,
  Layout,
  Plus,
  Settings2,
  Share2,
  Sparkles,
  TrendingUp,
  Users,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { DetailPageSkeleton } from "@/common/components/Skeleton";
import { Tabs } from "@/common/components/Tabs";
import { Badge, type BadgeTone } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { SearchableSelect } from "@/common/components/SearchableSelect";
import { resolveUploadUrl } from "@/common/utility/apiClient";
import { useEngagementById, useUpdateMarketingMeta, type EngagementRecord, type MarketingLeadItem } from "../hooks/useEngagements";
import { LogDmPostModal } from "./LogDmPostModal";
import { CreativePreviewModal, type DmPostViewItem } from "./CreativePreviewModal";

const STAGE_BADGE: Record<string, { label: string; tone: BadgeTone }> = {
  PENDING: { label: "Pending (Awaiting 1st Post)", tone: "amber" },
  ACTION: { label: "In Action (Live)", tone: "blue" },
  COMPLETED: { label: "100% Completed", tone: "emerald" },
};

const FALLBACK_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316", "#6366f1", "#14b8a6"];

function getDeliverableVisual(title: string, idx = 0) {
  const t = title.toLowerCase();
  if (t.includes("real model") || t.includes("model")) return { Icon: Camera, color: "#ec4899" };
  if (t.includes("story")) return { Icon: Flame, color: "#f59e0b" };
  if (t.includes("promotional") || t.includes("video")) return { Icon: Video, color: "#8b5cf6" };
  if (t.includes("reel")) return { Icon: Clapperboard, color: "#06b6d4" };
  if (t.includes("festive")) return { Icon: Sparkles, color: "#f97316" };
  if (t.includes("cover")) return { Icon: Layout, color: "#6366f1" };
  if (t.includes("content") || t.includes("writing")) return { Icon: FileText, color: "#10b981" };
  if (t.includes("setup")) return { Icon: Settings2, color: "#14b8a6" };
  if (t.includes("hashtag")) return { Icon: Hash, color: "#a855f7" };
  if (t.includes("management")) return { Icon: Share2, color: "#2563eb" };
  if (t.includes("post") || t.includes("poster")) return { Icon: ImageIcon, color: "#3b82f6" };
  return { Icon: Layers, color: FALLBACK_COLORS[idx % FALLBACK_COLORS.length] };
}

export function DmDetailView({
  engagementId,
  onBack,
  canEdit,
  allEngagements = [],
  onSwitchEngagement,
}: {
  engagementId: string;
  onBack: () => void;
  canEdit: boolean;
  allEngagements?: EngagementRecord[];
  onSwitchEngagement?: (id: string) => void;
}) {
  const { data: eng, isLoading } = useEngagementById(engagementId);
  const updateMetaMut = useUpdateMarketingMeta();
  const [tab, setTab] = useState("posts");
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [defaultDelId, setDefaultDelId] = useState<string | undefined>(undefined);
  const [defaultPlatform, setDefaultPlatform] = useState<string>("Meta");
  const [previewPost, setPreviewPost] = useState<DmPostViewItem | null>(null);
  const [editingSocial, setEditingSocial] = useState(false);
  const [fbUrl, setFbUrl] = useState("");
  const [igUrl, setIgUrl] = useState("");
  const [ytUrl, setYtUrl] = useState("");
  const [gmbUrl, setGmbUrl] = useState("");
  const [targetLoc, setTargetLoc] = useState("");

  // Add lead inline state
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadSource, setLeadSource] = useState("Meta Ads");

  const [selectedCycleId, setSelectedCycleId] = useState<string>("");

  const activeCycle = useMemo(() => {
    if (!eng || eng.serviceCycles.length === 0) return null;
    if (selectedCycleId) {
      const found = eng.serviceCycles.find((c) => c.id === selectedCycleId);
      if (found) return found;
    }
    return (
      eng.serviceCycles.find((c) => !c.commissionVerification?.isVerified) ??
      eng.serviceCycles[0]
    );
  }, [eng, selectedCycleId]);

  const allDeliverables = useMemo(() => {
    return activeCycle?.deliverables ?? [];
  }, [activeCycle]);

  const allPosts = useMemo(() => {
    if (!eng) return [];
    return eng.serviceCycles
      .flatMap((c) => c.deliverables)
      .flatMap((d) =>
        (d.logs ?? []).map((log) => ({
          deliverableTitle: d.title,
          log,
        }))
      )
      .sort((a, b) => new Date(b.log.loggedAt).getTime() - new Date(a.log.loggedAt).getTime());
  }, [eng]);

  if (isLoading || !eng) return <DetailPageSkeleton />;

  const meta = eng.marketingMetaJson || {};
  const totalTarget = allDeliverables.reduce((s, d) => s + d.targetCount, 0);
  const totalDone = allDeliverables.reduce((s, d) => s + Math.min(d.completedCount, d.targetCount), 0);
  const stageKey =
    meta.stage ||
    (totalTarget > 0 && totalDone >= totalTarget ? "COMPLETED" : totalDone > 0 ? "ACTION" : "PENDING");
  const stageInfo = STAGE_BADGE[stageKey] || STAGE_BADGE.PENDING;

  const firstPostDate = meta.firstPostDate || (allPosts.length > 0 ? allPosts[allPosts.length - 1].log.loggedAt : null);
  const expiryDate = meta.retainerExpiryDate || eng.serviceEndDate;
  const remainingDays = expiryDate
    ? Math.ceil((new Date(expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  const aggViews = allPosts.reduce((s, p) => s + Number(p.log.metricsJson?.views || 0), 0);
  const aggLikes = allPosts.reduce((s, p) => s + Number(p.log.metricsJson?.likes || 0), 0);
  const aggReach = allPosts.reduce((s, p) => s + Number(p.log.metricsJson?.reach || 0), 0);
  const aggLeads = allPosts.reduce((s, p) => s + Number(p.log.metricsJson?.leads || 0), 0);
  const leadsList: MarketingLeadItem[] = meta.marketingLeads ?? [];

  const handleAddLead = async () => {
    if (!leadName.trim() || !leadPhone.trim()) {
      toast.error("Enter lead name and phone");
      return;
    }
    const nextLeads: MarketingLeadItem[] = [
      {
        id: `dml_${Date.now()}`,
        name: leadName.trim(),
        phone: leadPhone.trim(),
        source: leadSource,
        status: "New",
        capturedAt: new Date().toISOString(),
      },
      ...leadsList,
    ];
    try {
      await updateMetaMut.mutateAsync({ id: eng.id, marketingLeads: nextLeads });
      setLeadName("");
      setLeadPhone("");
      toast.success("Marketing lead added");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save lead");
    }
  };

  const handleLeadStatus = async (leadId: string, status: MarketingLeadItem["status"]) => {
    const nextLeads = leadsList.map((l) => (l.id === leadId ? { ...l, status } : l));
    try {
      await updateMetaMut.mutateAsync({ id: eng.id, marketingLeads: nextLeads });
      toast.success("Lead status updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  const totalPct = totalTarget > 0 ? Math.min(100, Math.round((totalDone / totalTarget) * 100)) : 0;
  const remainingCount = Math.max(0, totalTarget - totalDone);

  const handleExportHistory = () => {
    const allHistory = eng.serviceCycles.flatMap((cyc) =>
      cyc.deliverables.flatMap((d) =>
        (d.logs ?? []).map((log) => ({
          cycle: cyc.cycleLabel,
          deliverable: d.title,
          log,
        }))
      )
    );
    if (allHistory.length === 0) {
      toast.error("No history to export yet");
      return;
    }
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const headers = ["Cycle", "Date", "Platform", "Post Title", "Deliverable", "Status", "Views", "Likes", "Reach", "Leads", "Post URL", "Notes"];
    const rows = allHistory.map(({ cycle, deliverable, log }) => {
      const m = log.metricsJson || {};
      const dateStr = log.loggedAt
        ? new Date(log.loggedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" })
        : "-";
      return [
        esc(cycle),
        `="${dateStr}"`,
        esc(m.platform || "Meta"),
        esc(m.postTitle || deliverable),
        esc(deliverable),
        esc(m.postStatus || "Posted"),
        esc(Number(m.views || 0)),
        esc(Number(m.likes || 0)),
        esc(Number(m.reach || 0)),
        esc(Number(m.leads || 0)),
        esc(log.proofUrl || ""),
        esc(log.remarks || ""),
      ].join(",");
    });
    const csv = "\uFEFF" + [headers.map(esc).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${eng.client.companyName.replace(/[^a-z0-9]/gi, "_")}_DM_History.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("History exported for Excel");
  };

  return (
    <div className="space-y-2.5">
      {/* Compact Single Top Header (Client Info + Actions, Zero Duplication) */}
      <div className="card-3d px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Button variant="secondary" size="sm" onClick={onBack}>
            <ArrowLeft size={14} /> Back
          </Button>
          <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 text-primary font-black text-xs flex items-center justify-center shrink-0">
            {eng.client.companyName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-sm font-extrabold text-foreground truncate">{eng.client.companyName}</h2>
              <Badge tone="emerald">Active</Badge>
              <Badge tone="slate">{eng.engagementCode}</Badge>
              <Badge tone="blue">{meta.packageName || eng.plan?.name || eng.service.name}</Badge>
            </div>
            <p className="text-[10.5px] text-muted-foreground truncate">
              {eng.client.email || "No email"} • {eng.totalServiceCycles} {eng.billingCycle.toLowerCase()} cycle(s) • Ends {String(expiryDate).slice(0, 10)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {allEngagements.length > 1 && onSwitchEngagement && (
            <div className="w-44">
              <SearchableSelect
                value={eng.id}
                isClearable={false}
                onChange={(val) => val && onSwitchEngagement(val)}
                options={allEngagements.map((e) => ({
                  value: e.id,
                  label: e.client.companyName,
                  badge: e.engagementCode,
                }))}
                placeholder="Switch Client..."
              />
            </div>
          )}
          <Link href={`/engagements/${eng.id}`}>
            <Button variant="secondary" size="sm">
              Cycles &amp; Billing <ExternalLink size={12} />
            </Button>
          </Link>
          {canEdit && allDeliverables.length > 0 && (
            <Button
              size="sm"
              onClick={() => {
                setDefaultDelId(allDeliverables[0]?.id);
                setLogModalOpen(true);
              }}
            >
              <Plus size={13} /> Record Deliverable
            </Button>
          )}
        </div>
      </div>

      {/* Compact Side-by-Side Row: 3-Stage Lifecycle + 3 KPIs (No Duplicate Client Card) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-2.5 items-stretch">
        <div className="xl:col-span-6 card-3d px-3 py-2 flex flex-col justify-between gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
              3-STAGE LIFECYCLE
            </span>
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-purple-700 dark:text-purple-300">
              <Clock size={11} />
              {firstPostDate
                ? remainingDays !== null && remainingDays > 0
                  ? `${remainingDays} days left (Started ${String(firstPostDate).slice(0, 10)})`
                  : "Retainer Expired"
                : "Awaiting 1st Post (countdown starts on 1st live post)"}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { key: "PENDING", step: "1", title: "Pending", activeCls: "border-amber-400 bg-amber-50/70 dark:bg-amber-950/30" },
              { key: "ACTION", step: "2", title: "In Action", activeCls: "border-blue-400 bg-blue-50/70 dark:bg-blue-950/30" },
              { key: "COMPLETED", step: "3", title: "Completed", activeCls: "border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30" },
            ].map((st) => {
              const isCurr = stageKey === st.key;
              return (
                <div
                  key={st.key}
                  className={`px-2 py-1 rounded-md border flex items-center justify-center gap-1.5 transition ${
                    isCurr ? `${st.activeCls} shadow-sm` : "border-border bg-muted/20 opacity-60"
                  }`}
                >
                  <span className="text-[9.5px] font-bold text-muted-foreground">S{st.step}:</span>
                  <span className="text-[11px] font-extrabold text-foreground">{st.title}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="xl:col-span-6 grid grid-cols-3 gap-2">
          <div className="card-3d px-3 py-2 flex items-center gap-2.5">
            <Layers size={16} className="text-indigo-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-base font-black text-foreground leading-tight">{totalTarget}</div>
              <div className="text-[10px] text-muted-foreground truncate">Commitment</div>
            </div>
          </div>
          <div className="card-3d px-3 py-2 flex items-center gap-2.5">
            <CheckCircle2 size={16} className="text-purple-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-base font-black text-purple-600 leading-tight">{totalDone}</div>
              <div className="text-[10px] text-emerald-600 font-bold truncate">{totalPct}% • {aggViews} views</div>
            </div>
          </div>
          <div className="card-3d px-3 py-2 flex items-center gap-2.5">
            <TrendingUp size={16} className="text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-base font-black text-emerald-600 leading-tight">+{(aggLeads + leadsList.length).toLocaleString("en-IN")}</div>
              <div className="text-[10px] text-muted-foreground truncate">Leads • {aggReach} reach</div>
            </div>
          </div>
        </div>
      </div>

      {/* CRM2-Style Round Diagrams Overview (Progress Donut + Multi-Segment Deliverable Donut) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left: Overall Progress Donut */}
        <div className="lg:col-span-4 card-3d p-4 flex flex-col items-center justify-between gap-3">
          <div className="relative w-32 h-32 flex items-center justify-center">
            {(() => {
              const r = 48;
              const c = 2 * Math.PI * r;
              const offset = c - (totalPct / 100) * c;
              return (
                <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="11" className="text-muted/50" />
                  <circle
                    cx="60"
                    cy="60"
                    r={r}
                    fill="none"
                    stroke={totalPct >= 100 ? "#10b981" : "#3b82f6"}
                    strokeWidth="11"
                    strokeLinecap="round"
                    strokeDasharray={c}
                    strokeDashoffset={offset}
                  />
                </svg>
              );
            })()}
            <div className="absolute text-center">
              <div className="text-2xl font-black text-foreground leading-none">{totalPct}%</div>
              <div className="text-[10px] font-semibold text-muted-foreground mt-0.5">
                {totalDone}/{totalTarget}
              </div>
            </div>
          </div>
          <div className="w-full pt-2.5 border-t border-border/70 space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="font-bold text-foreground">Start date:</span>
              <span className="text-muted-foreground font-mono">
                {firstPostDate ? String(firstPostDate).slice(0, 10) : String(eng.serviceStartDate).slice(0, 10)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold text-foreground">Deadline:</span>
              <span className="text-muted-foreground font-mono">{String(expiryDate).slice(0, 10)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold text-foreground">Status:</span>
              <span className="font-bold text-primary">{stageInfo.label}</span>
            </div>
          </div>
        </div>

        {/* Right: Multi-Segment Deliverable Breakdown Donut with Specific Icons & Names */}
        <div className="lg:col-span-8 card-3d p-4 flex flex-col sm:flex-row items-center gap-4">
          <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
            {(() => {
              const r = 46;
              const c = 2 * Math.PI * r;
              const sumTargets = allDeliverables.reduce((s, d) => s + Math.max(1, d.targetCount), 0) || 1;
              let acc = 0;
              return (
                <svg className="w-36 h-36 -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="14" className="text-muted/30" />
                  {allDeliverables.map((d, idx) => {
                    const weight = Math.max(1, d.targetCount) / sumTargets;
                    const segLen = Math.max(2, weight * c - (allDeliverables.length > 1 ? 2.5 : 0));
                    const dashOffset = -(acc * c);
                    acc += weight;
                    const { color } = getDeliverableVisual(d.title, idx);
                    return (
                      <circle
                        key={d.id}
                        cx="60"
                        cy="60"
                        r={r}
                        fill="none"
                        stroke={color}
                        strokeWidth="14"
                        strokeDasharray={`${segLen} ${c}`}
                        strokeDashoffset={dashOffset}
                      />
                    );
                  })}
                </svg>
              );
            })()}
            <div className="absolute text-center">
              <div className="text-xl font-black text-foreground leading-none">{totalTarget}</div>
              <div className="text-[9.5px] font-bold uppercase tracking-wider text-muted-foreground mt-0.5">
                Deliverables
              </div>
            </div>
          </div>

          <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
            {allDeliverables.map((d, idx) => {
              const { Icon, color } = getDeliverableVisual(d.title, idx);
              return (
                <div key={d.id} className="flex items-center justify-between gap-2 text-xs min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                    <Icon size={13} className="shrink-0" style={{ color }} />
                    <span className="font-semibold text-foreground truncate" title={d.title}>
                      {d.title}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] font-bold text-muted-foreground shrink-0">
                    {d.completedCount}/{d.targetCount}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Service Quotas Grid (CRM2 MarketingServiceQuota Cards) */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-extrabold text-foreground">
            Commitment vs Delivery Breakdown{" "}
            <span className="text-muted-foreground font-normal">
              ({activeCycle?.cycleLabel || "Current Cycle"})
            </span>
          </div>
          {eng.serviceCycles.length > 1 && (() => {
            const currIdx = Math.max(0, eng.serviceCycles.findIndex((c) => c.id === activeCycle?.id));
            const prevCycle = currIdx > 0 ? eng.serviceCycles[currIdx - 1] : null;
            const nextCycle = currIdx < eng.serviceCycles.length - 1 ? eng.serviceCycles[currIdx + 1] : null;
            return (
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  className="h-7 px-2 text-[11px]"
                  disabled={!prevCycle}
                  onClick={() => prevCycle && setSelectedCycleId(prevCycle.id)}
                >
                  ← Prev
                </Button>
                <select
                  value={activeCycle?.id || ""}
                  onChange={(e) => setSelectedCycleId(e.target.value)}
                  className="inputField h-7 px-2 text-[11px] font-bold w-auto min-w-[140px]"
                >
                  {eng.serviceCycles.map((cyc, idx) => (
                    <option key={cyc.id} value={cyc.id}>
                      Cycle {idx + 1} of {eng.serviceCycles.length} — {cyc.cycleLabel}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  variant="primary"
                  className="h-7 px-2.5 text-[11px]"
                  disabled={!nextCycle}
                  onClick={() => nextCycle && setSelectedCycleId(nextCycle.id)}
                >
                  Next Cycle →
                </Button>
              </div>
            );
          })()}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {allDeliverables.map((d, idx) => {
          const pct = d.targetCount > 0 ? Math.min(100, Math.round((d.completedCount / d.targetCount) * 100)) : 0;
          const dLogs = d.logs ?? [];
          const dViews = dLogs.reduce((s, l) => s + Number(l.metricsJson?.views || 0), 0);
          const dReach = dLogs.reduce((s, l) => s + Number(l.metricsJson?.reach || 0), 0);
          const dLeads = dLogs.reduce((s, l) => s + Number(l.metricsJson?.leads || 0), 0);
          const { Icon, color } = getDeliverableVisual(d.title, idx);
          const radius = 26;
          const circumference = 2 * Math.PI * radius;
          const dashOffset = circumference - (pct / 100) * circumference;
          const ringColor = pct >= 100 ? "#10b981" : color;
          return (
            <div key={d.id} className="card-3d p-3.5 space-y-2.5">
              <div className="flex items-center gap-3">
                {/* Round Progress Diagram */}
                <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                  <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                    <circle
                      cx="32"
                      cy="32"
                      r={radius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="6"
                      className="text-muted/60"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r={radius}
                      fill="none"
                      stroke={ringColor}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                    />
                  </svg>
                  <span className={`absolute text-[11px] font-black ${pct >= 100 ? "text-emerald-600" : "text-foreground"}`}>
                    {pct}%
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Icon size={13} className="shrink-0" style={{ color }} />
                        <span className="text-xs font-extrabold text-foreground truncate" title={d.title}>{d.title}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground truncate mt-0.5">
                        {d.assignedToUser?.avatarUrl && (
                          <img
                            src={resolveUploadUrl(d.assignedToUser.avatarUrl)}
                            alt={d.assignedToUser.fullName}
                            className="w-4 h-4 rounded-full object-cover border border-border shrink-0"
                          />
                        )}
                        <span className="truncate">
                          {d.assignedToUser?.fullName || (d.assignedTeam ? `Team: ${d.assignedTeam.name}` : "Unassigned")}
                        </span>
                      </div>
                    </div>
                    {canEdit && (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="shrink-0 h-7 px-2 text-[11px]"
                        onClick={() => {
                          setDefaultDelId(d.id);
                          setLogModalOpen(true);
                        }}
                      >
                        <Plus size={11} /> Log
                      </Button>
                    )}
                  </div>
                  <div className="text-xs font-black text-primary mt-1.5">
                    {d.completedCount} / {d.targetCount} <span className="font-semibold text-muted-foreground">{d.unitLabel}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1.5 border-t border-border">
                <span>Views: <b className="text-foreground">{dViews.toLocaleString("en-IN")}</b></span>
                <span>Reach: <b className="text-foreground">{dReach.toLocaleString("en-IN")}</b></span>
                <span>Leads: <b className="text-emerald-600">{dLeads.toLocaleString("en-IN")}</b></span>
              </div>
            </div>
          );
        })}
        </div>
      </div>

      {/* Detail Tabs */}
      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: "posts", label: `Deliverable Posts & Creatives (${allPosts.length})` },
          { id: "leads", label: `Marketing Leads (${leadsList.length})` },
          { id: "emi", label: `EMI & Billing (${eng.installments.length})` },
          { id: "overview", label: "Overview & Retainer Timeline" },
        ]}
      />

      {tab === "posts" && (
        <div className="card-3d p-4 space-y-3">
          {canEdit && allDeliverables.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-extrabold text-muted-foreground uppercase mr-1">Quick Log:</span>
                {["Facebook", "Instagram", "YouTube", "Meta", "LinkedIn"].map((pl) => (
                  <Button
                    key={pl}
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setDefaultDelId(allDeliverables[0]?.id);
                      setDefaultPlatform(pl);
                      setLogModalOpen(true);
                    }}
                  >
                    <Plus size={12} /> {pl}
                  </Button>
                ))}
              </div>
              <Button size="sm" variant="secondary" onClick={handleExportHistory}>
                <Download size={12} /> Export All History (Excel)
              </Button>
            </div>
          )}
          {!canEdit && allPosts.length > 0 && (
            <div className="flex justify-end pb-2 border-b border-border">
              <Button size="sm" variant="secondary" onClick={handleExportHistory}>
                <Download size={12} /> Export All History (Excel)
              </Button>
            </div>
          )}
          {allPosts.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Sparkles size={24} className="mx-auto text-muted-foreground" />
              <div className="text-xs font-bold text-foreground">No Deliverable Posts Logged Yet</div>
              <div className="text-[11px] text-muted-foreground">
                Log the first post to automatically move this retainer from <b>Pending</b> to <b>Action</b> and start the retainer countdown.
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto border border-border rounded-sm">
              <table className="w-full text-xs">
                <thead className="bg-muted/60 border-b border-border text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-2 px-3 text-left">#</th>
                    <th className="py-2 px-3 text-left">Date</th>
                    <th className="py-2 px-3 text-left">Platform</th>
                    <th className="py-2 px-3 text-left">Title / Creative</th>
                    <th className="py-2 px-3 text-left">Deliverable</th>
                    <th className="py-2 px-3 text-left">Status</th>
                    <th className="py-2 px-3 text-right">Views</th>
                    <th className="py-2 px-3 text-right">Likes</th>
                    <th className="py-2 px-3 text-right">Reach</th>
                    <th className="py-2 px-3 text-right">Leads</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {allPosts.map((item, idx) => {
                    const m = item.log.metricsJson || {};
                    const img =
                      m.contentPreview ||
                      item.log.proofAttachmentsJson?.find((a) => a.mediaType === "image")?.url;
                    const { Icon, color } = getDeliverableVisual(item.deliverableTitle, idx);
                    return (
                      <tr
                        key={item.log.id}
                        onClick={() => setPreviewPost(item)}
                        className="hover:bg-muted/40 cursor-pointer transition"
                      >
                        <td className="py-2 px-3 font-mono text-muted-foreground">{idx + 1}</td>
                        <td className="py-2 px-3 font-mono whitespace-nowrap">
                          {new Date(item.log.loggedAt).toLocaleDateString("en-IN")}
                        </td>
                        <td className="py-2 px-3">
                          <Badge tone="blue">{m.platform || "Meta"}</Badge>
                        </td>
                        <td className="py-2 px-3 font-bold text-foreground">
                          <div className="flex items-center gap-2">
                            {img && (
                              <img
                                src={resolveUploadUrl(img)}
                                alt={m.postTitle || "Creative"}
                                className="w-7 h-7 rounded object-cover border border-border shrink-0"
                              />
                            )}
                            <span className="truncate max-w-[220px]">{m.postTitle || item.deliverableTitle}</span>
                          </div>
                        </td>
                        <td className="py-2 px-3">
                          <div className="inline-flex items-center gap-1.5 text-muted-foreground">
                            <Icon size={12} style={{ color }} />
                            <span>{item.deliverableTitle}</span>
                          </div>
                        </td>
                        <td className="py-2 px-3">
                          <Badge tone={m.postStatus === "Posted" ? "emerald" : "amber"}>
                            {m.postStatus || "Posted"}
                          </Badge>
                        </td>
                        <td className="py-2 px-3 text-right font-mono">{Number(m.views || 0).toLocaleString("en-IN")}</td>
                        <td className="py-2 px-3 text-right font-mono">{Number(m.likes || 0).toLocaleString("en-IN")}</td>
                        <td className="py-2 px-3 text-right font-mono">{Number(m.reach || 0).toLocaleString("en-IN")}</td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-emerald-600">
                          {Number(m.leads || 0).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "leads" && (
        <div className="card-3d p-4 space-y-4">
          {canEdit && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 p-3 rounded-sm border border-border bg-muted/20">
              <Input value={leadName} onChange={(e) => setLeadName(e.target.value)} placeholder="Lead Name *" />
              <Input value={leadPhone} onChange={(e) => setLeadPhone(e.target.value)} placeholder="Phone / WhatsApp *" />
              <SearchableSelect
                value={leadSource}
                onChange={setLeadSource}
                isClearable={false}
                options={[
                  { value: "Meta Ads", label: "Meta Ads" },
                  { value: "Google Ads", label: "Google Ads" },
                  { value: "Instagram Organic", label: "Instagram Organic" },
                  { value: "WhatsApp", label: "WhatsApp" },
                ]}
              />
              <Button onClick={handleAddLead} isLoading={updateMetaMut.isPending}>
                <Plus size={13} /> Add Marketing Lead
              </Button>
            </div>
          )}
          {leadsList.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">No campaign leads recorded yet.</div>
          ) : (
            <div className="divide-y divide-border">
              {leadsList.map((l) => (
                <div key={l.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-foreground">{l.name}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {l.phone} • {l.source} • {new Date(l.capturedAt).toLocaleDateString("en-IN")}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={l.status === "Converted" ? "emerald" : l.status === "Contacted" ? "blue" : "amber"}>
                      {l.status}
                    </Badge>
                    {canEdit && (
                      <div className="w-32">
                        <SearchableSelect
                          value={l.status}
                          isClearable={false}
                          onChange={(val) => handleLeadStatus(l.id, val as MarketingLeadItem["status"])}
                          options={[
                            { value: "New", label: "New" },
                            { value: "Contacted", label: "Contacted" },
                            { value: "Converted", label: "Converted" },
                          ]}
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "emi" && (
        <div className="card-3d p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-extrabold uppercase text-primary">
              EMI &amp; Installment Schedule ({eng.installments.length})
            </div>
            <Link href={`/engagements/${eng.id}`}>
              <Button size="sm" variant="secondary">
                Manage Payments / Record Receipt <ExternalLink size={12} />
              </Button>
            </Link>
          </div>
          {eng.installments.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">No EMI installments scheduled for this retainer.</div>
          ) : (
            <div className="overflow-x-auto border border-border rounded-sm">
              <table className="w-full text-xs">
                <thead className="bg-muted/60 border-b border-border text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-2 px-3 text-left">#</th>
                    <th className="py-2 px-3 text-left">Installment</th>
                    <th className="py-2 px-3 text-left">Due Date</th>
                    <th className="py-2 px-3 text-right">Amount</th>
                    <th className="py-2 px-3 text-right">Paid</th>
                    <th className="py-2 px-3 text-right">Due</th>
                    <th className="py-2 px-3 text-left">Status</th>
                    <th className="py-2 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {eng.installments.map((ins, i) => {
                    const tot = Number(ins.totalAmount || 0);
                    const paid = Number(ins.paidAmount || 0);
                    const due = Math.max(0, tot - paid);
                    return (
                      <tr key={ins.id} className="hover:bg-muted/30">
                        <td className="py-2 px-3 font-mono text-muted-foreground">{ins.installmentNo || i + 1}</td>
                        <td className="py-2 px-3 font-bold text-foreground">{ins.label}</td>
                        <td className="py-2 px-3 font-mono">{String(ins.dueDate).slice(0, 10)}</td>
                        <td className="py-2 px-3 text-right font-mono font-bold">₹{tot.toLocaleString("en-IN")}</td>
                        <td className="py-2 px-3 text-right font-mono text-emerald-600">₹{paid.toLocaleString("en-IN")}</td>
                        <td className="py-2 px-3 text-right font-mono text-amber-600">₹{due.toLocaleString("en-IN")}</td>
                        <td className="py-2 px-3">
                          <Badge tone={ins.status === "PAID" ? "emerald" : ins.status === "PARTIAL" ? "blue" : "amber"}>
                            {ins.status}
                          </Badge>
                        </td>
                        <td className="py-2 px-3 text-right">
                          {ins.status !== "PAID" ? (
                            <Link href={`/invoices?new=1&sourceType=SUBSCRIPTION_DM&clientId=${eng.client.id}&engagementId=${eng.id}`}>
                              <Button size="sm" variant="secondary" className="h-7 px-2 text-[11px]">
                                Bill / Pay
                              </Button>
                            </Link>
                          ) : (
                            <span className="text-[11px] text-emerald-600 font-bold">Cleared</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "overview" && (
        <div className="space-y-3">
          <div className="card-3d p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div className="text-xs font-extrabold uppercase text-primary">Social Media Channels &amp; Target Scope (FB / IG / YT / GMB)</div>
              {canEdit && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (!editingSocial) {
                      setFbUrl(meta.socialLinks?.facebook || "");
                      setIgUrl(meta.socialLinks?.instagram || "");
                      setYtUrl(meta.socialLinks?.youtube || "");
                      setGmbUrl(meta.socialLinks?.googleBusiness || "");
                      setTargetLoc(meta.targetLocations || "");
                    }
                    setEditingSocial((v) => !v);
                  }}
                >
                  {editingSocial ? "Cancel" : "Edit Links"}
                </Button>
              )}
            </div>
            {editingSocial ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div><span className="text-[11px] font-bold">Facebook Page URL</span><Input value={fbUrl} onChange={(e) => setFbUrl(e.target.value)} placeholder="https://facebook.com/..." /></div>
                <div><span className="text-[11px] font-bold">Instagram URL</span><Input value={igUrl} onChange={(e) => setIgUrl(e.target.value)} placeholder="https://instagram.com/..." /></div>
                <div><span className="text-[11px] font-bold">YouTube Channel URL</span><Input value={ytUrl} onChange={(e) => setYtUrl(e.target.value)} placeholder="https://youtube.com/@..." /></div>
                <div><span className="text-[11px] font-bold">Google Business URL</span><Input value={gmbUrl} onChange={(e) => setGmbUrl(e.target.value)} placeholder="https://g.page/..." /></div>
                <div className="sm:col-span-2"><span className="text-[11px] font-bold">Target Locations</span><Input value={targetLoc} onChange={(e) => setTargetLoc(e.target.value)} placeholder="Kolkata, West Bengal..." /></div>
                <div className="sm:col-span-2 flex justify-end">
                  <Button
                    size="sm"
                    isLoading={updateMetaMut.isPending}
                    onClick={async () => {
                      await updateMetaMut.mutateAsync({
                        id: eng.id,
                        targetLocations: targetLoc || null,
                        socialLinks: {
                          facebook: fbUrl || null,
                          instagram: igUrl || null,
                          youtube: ytUrl || null,
                          googleBusiness: gmbUrl || null,
                        },
                      });
                      setEditingSocial(false);
                      toast.success("Social channel links saved");
                    }}
                  >
                    Save Channels
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {[
                  { label: "Facebook", url: meta.socialLinks?.facebook },
                  { label: "Instagram", url: meta.socialLinks?.instagram },
                  { label: "YouTube", url: meta.socialLinks?.youtube },
                  { label: "Google Business", url: meta.socialLinks?.googleBusiness },
                ].map((ch) => (
                  <div key={ch.label} className="p-2.5 rounded-sm border border-border bg-muted/20">
                    <div className="text-[10px] font-bold uppercase text-muted-foreground">{ch.label}</div>
                    {ch.url ? (
                      <a href={ch.url} target="_blank" rel="noreferrer" className="text-primary font-bold hover:underline inline-flex items-center gap-1 mt-0.5 truncate max-w-full">
                        Open Link <ExternalLink size={11} />
                      </a>
                    ) : (
                      <div className="text-muted-foreground mt-0.5">Not linked</div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {meta.targetLocations && (
              <div className="text-[11px] text-muted-foreground">
                <b className="text-foreground">Target Locations:</b> {meta.targetLocations}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="card-3d p-4 space-y-2 text-xs">
              <div className="text-xs font-extrabold uppercase text-primary">Retainer &amp; Lifecycle Timeline</div>
              <div className="flex justify-between"><span className="text-muted-foreground">Engagement Code:</span><b className="font-mono">{eng.engagementCode}</b></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Contract Value:</span><b className="font-mono">₹{Number(eng.totalContractValue || 0).toLocaleString("en-IN")}</b></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Planned Start:</span><b className="font-mono">{String(eng.serviceStartDate).slice(0, 10)}</b></div>
              <div className="flex justify-between"><span className="text-muted-foreground">1st Post Published:</span><b className="font-mono">{firstPostDate ? String(firstPostDate).slice(0, 10) : "Awaiting 1st Post"}</b></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Retainer Expiry:</span><b className="font-mono">{expiryDate ? String(expiryDate).slice(0, 10) : "—"}</b></div>
            </div>
            <div className="card-3d p-4 space-y-2 text-xs">
              <div className="text-xs font-extrabold uppercase text-primary">Client &amp; Billing Summary</div>
              <div className="flex justify-between"><span className="text-muted-foreground">Client:</span><b>{eng.client.companyName}</b></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Email:</span><b>{eng.client.email || "—"}</b></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Phone:</span><b>{eng.client.phone || "—"}</b></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Installments Paid:</span><b>{eng.installments.filter((i) => i.status === "PAID").length} / {eng.installments.length}</b></div>
            </div>
          </div>
        </div>
      )}

      <LogDmPostModal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        clientName={eng.client.companyName}
        deliverables={allDeliverables}
        defaultDeliverableId={defaultDelId}
        defaultPlatform={defaultPlatform}
      />
      <CreativePreviewModal item={previewPost} onClose={() => setPreviewPost(null)} />
    </div>
  );
}
