"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Heart,
  Image as ImageIcon,
  Layers,
  Plus,
  Share2,
  Sparkles,
  TrendingUp,
  Users,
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

  return (
    <div className="space-y-4">
      {/* Top Bar (CRM2 Marketing Overview Style) */}
      <div className="card-3d p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={onBack}>
            <ArrowLeft size={14} /> Back to Clients
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-foreground">{eng.client.companyName}</h2>
              <Badge tone="blue">Marketing Overview</Badge>
              <Badge tone="slate">{eng.engagementCode}</Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Live Deliverables, Quotas &amp; ROI Analytics • {eng.service.name}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allEngagements.length > 1 && onSwitchEngagement && (
            <div className="w-48">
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
          <div className="px-2.5 py-1 rounded-full border border-purple-200 bg-purple-50 dark:bg-purple-950/40 dark:border-purple-800 text-[11px] font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
            <Clock size={12} />
            {firstPostDate
              ? remainingDays !== null && remainingDays > 0
                ? `${remainingDays} days left (Started ${String(firstPostDate).slice(0, 10)})`
                : "Retainer Expired"
              : "Awaiting 1st Post (Retainer countdown starts on 1st live post)"}
          </div>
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

      {/* Client Card + 3-STAGE MARKETING LIFECYCLE (CRM2 Exact Layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 card-3d p-4 flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 text-primary font-black text-base flex items-center justify-center shrink-0">
            {eng.client.companyName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm text-foreground truncate">{eng.client.companyName}</span>
              <Badge tone="emerald">Active</Badge>
            </div>
            <div className="text-[11px] text-muted-foreground truncate mt-0.5">
              {eng.client.email || "No email"} | Package: <b>{meta.packageName || eng.plan?.name || eng.service.name}</b>
            </div>
            <div className="text-[10.5px] text-muted-foreground mt-0.5">
              {eng.totalServiceCycles} {eng.billingCycle.toLowerCase()} cycle(s) • Ends {String(expiryDate).slice(0, 10)}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 card-3d p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
              3-STAGE MARKETING LIFECYCLE
            </span>
            <Badge tone={stageInfo.tone}>CURRENT STAGE: {stageKey}</Badge>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { key: "PENDING", step: "Stage 1", title: "Pending", sub: "Awaiting 1st Post", activeCls: "border-amber-400 bg-amber-50/70 dark:bg-amber-950/30" },
              { key: "ACTION", step: "Stage 2", title: "In Action", sub: "1st Post Delivered", activeCls: "border-blue-400 bg-blue-50/70 dark:bg-blue-950/30" },
              { key: "COMPLETED", step: "Stage 3", title: "Completed", sub: "All Posts Finished", activeCls: "border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30" },
            ].map((st) => {
              const isCurr = stageKey === st.key;
              return (
                <div
                  key={st.key}
                  className={`p-2.5 rounded-lg border text-center transition ${
                    isCurr ? `${st.activeCls} shadow-sm` : "border-border bg-muted/20 opacity-65"
                  }`}
                >
                  <div className="text-[10px] font-bold text-muted-foreground">{st.step}</div>
                  <div className="text-xs font-extrabold text-foreground mt-0.5">{st.title}</div>
                  <div className="text-[10px] text-muted-foreground">{st.sub}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3 Clean KPI Cards (CRM2 Style) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="card-3d p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 flex items-center justify-center shrink-0">
            <Layers size={18} />
          </div>
          <div>
            <div className="text-[11px] font-bold text-muted-foreground">Total Commitment</div>
            <div className="text-xl font-black text-foreground">{totalTarget}</div>
            <div className="text-[10px] text-muted-foreground">Deliverables contracted</div>
          </div>
        </div>
        <div className="card-3d p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-purple-50 dark:bg-purple-950/50 text-purple-600 flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <div className="text-[11px] font-bold text-muted-foreground">Delivered So Far</div>
            <div className="text-xl font-black text-purple-600">{totalDone}</div>
            <div className="text-[10px] text-emerald-600 font-bold">{totalPct}% fulfilled • {aggViews.toLocaleString("en-IN")} views</div>
          </div>
        </div>
        <div className="card-3d p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center shrink-0">
            <TrendingUp size={18} />
          </div>
          <div>
            <div className="text-[11px] font-bold text-muted-foreground">Total Marketing Leads</div>
            <div className="text-xl font-black text-emerald-600">+{(aggLeads + leadsList.length).toLocaleString("en-IN")}</div>
            <div className="text-[10px] text-muted-foreground">Across Meta, IG, YT &amp; Ads • {aggReach.toLocaleString("en-IN")} reach</div>
          </div>
        </div>
      </div>

      {/* Contract Fulfillment Progress Bar */}
      <div className="card-3d p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-extrabold text-foreground">
            <span>Contract Fulfillment Progress</span>
            <Badge tone="blue">{totalPct}% Completed</Badge>
          </div>
          <span className="text-muted-foreground font-semibold">
            <b>{totalDone}</b> out of <b>{totalTarget}</b> deliverables fulfilled ({remainingCount} remaining)
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${totalPct >= 100 ? "bg-emerald-500" : "bg-primary"}`}
            style={{ width: `${totalPct}%` }}
          />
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
          {(() => {
            const isCycleDone = (c: (typeof eng.serviceCycles)[number]) =>
              Boolean(c.commissionVerification?.isVerified) ||
              (c.deliverables.length > 0 && c.deliverables.every((d) => d.completedCount >= d.targetCount));
            const visibleCycles: typeof eng.serviceCycles = [];
            for (let i = 0; i < eng.serviceCycles.length; i++) {
              if (i === 0 || isCycleDone(eng.serviceCycles[i - 1])) {
                visibleCycles.push(eng.serviceCycles[i]);
              } else {
                break;
              }
            }
            if (visibleCycles.length <= 1) {
              return eng.serviceCycles.length > 1 ? (
                <span className="text-[11px] font-bold text-muted-foreground">
                  Cycle 1 of {eng.serviceCycles.length} • Next cycle unlocks after Cycle 1 completes
                </span>
              ) : null;
            }
            return (
              <div className="flex flex-wrap items-center gap-1">
                {visibleCycles.map((cyc) => {
                  const isSel = activeCycle?.id === cyc.id;
                  return (
                    <button
                      key={cyc.id}
                      type="button"
                      onClick={() => setSelectedCycleId(cyc.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                        isSel ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {cyc.cycleLabel}
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {allDeliverables.map((d) => {
          const pct = d.targetCount > 0 ? Math.min(100, Math.round((d.completedCount / d.targetCount) * 100)) : 0;
          const dLogs = d.logs ?? [];
          const dViews = dLogs.reduce((s, l) => s + Number(l.metricsJson?.views || 0), 0);
          const dReach = dLogs.reduce((s, l) => s + Number(l.metricsJson?.reach || 0), 0);
          const dLeads = dLogs.reduce((s, l) => s + Number(l.metricsJson?.leads || 0), 0);
          const radius = 26;
          const circumference = 2 * Math.PI * radius;
          const dashOffset = circumference - (pct / 100) * circumference;
          const ringColor = pct >= 100 ? "#10b981" : pct > 0 ? "#2563eb" : "#94a3b8";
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
                      <div className="text-xs font-extrabold text-foreground truncate" title={d.title}>{d.title}</div>
                      <div className="text-[10px] text-muted-foreground truncate">
                        {d.assignedToUser?.fullName || (d.assignedTeam ? `Team: ${d.assignedTeam.name}` : "Unassigned")}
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
          { id: "overview", label: "Overview & Retainer Timeline" },
        ]}
      />

      {tab === "posts" && (
        <div className="card-3d p-4 space-y-3">
          {canEdit && allDeliverables.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
              <span className="text-xs font-extrabold text-muted-foreground uppercase">Quick Platform Upload / Log:</span>
              <div className="flex flex-wrap gap-1.5">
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
                    <Plus size={12} /> {pl} Post / Upload
                  </Button>
                ))}
              </div>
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {allPosts.map((item) => {
                const m = item.log.metricsJson || {};
                const img =
                  m.contentPreview ||
                  item.log.proofAttachmentsJson?.find((a) => a.mediaType === "image")?.url;
                return (
                  <div
                    key={item.log.id}
                    onClick={() => setPreviewPost(item)}
                    className="border border-border rounded-sm p-3 hover:border-primary/60 cursor-pointer transition bg-card space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Badge tone="blue">{m.platform || "Meta"}</Badge>
                        <div className="text-xs font-extrabold text-foreground mt-1">
                          {m.postTitle || item.deliverableTitle}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {item.deliverableTitle} • {new Date(item.log.loggedAt).toLocaleDateString("en-IN")}
                        </div>
                      </div>
                      <Badge tone={m.postStatus === "Posted" ? "emerald" : "amber"}>
                        {m.postStatus || "Posted"}
                      </Badge>
                    </div>
                    {img && (
                      <div className="h-32 rounded-sm overflow-hidden border border-border bg-muted/20 flex items-center justify-center">
                        <img src={resolveUploadUrl(img)} alt={m.postTitle || "Creative"} className="h-full w-full object-cover" />
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1 border-t border-border">
                      <span><Eye size={10} className="inline mr-0.5" />{Number(m.views || 0).toLocaleString("en-IN")}</span>
                      <span><Heart size={10} className="inline mr-0.5" />{Number(m.likes || 0).toLocaleString("en-IN")}</span>
                      <span><Share2 size={10} className="inline mr-0.5" />{Number(m.reach || 0).toLocaleString("en-IN")}</span>
                      <span className="text-emerald-600 font-bold"><Users size={10} className="inline mr-0.5" />{Number(m.leads || 0)}</span>
                    </div>
                  </div>
                );
              })}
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
