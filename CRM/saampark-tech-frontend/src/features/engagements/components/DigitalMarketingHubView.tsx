"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Eye,
  Plus,
  Repeat,
  Search,
  Share2,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { KpiCard } from "@/common/components/KpiCard";
import { Badge, type BadgeTone } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import type { EngagementRecord } from "../hooks/useEngagements";
import { DmDetailView } from "./DmDetailView";
import { LogDmPostModal } from "./LogDmPostModal";

type StageFilter = "ALL" | "PENDING" | "ACTION" | "COMPLETED";

const STAGE_META: Record<Exclude<StageFilter, "ALL">, { label: string; tone: BadgeTone }> = {
  PENDING: { label: "Pending", tone: "amber" },
  ACTION: { label: "In Action", tone: "blue" },
  COMPLETED: { label: "Completed", tone: "emerald" },
};

export function DigitalMarketingHubView({
  engagements,
  canEdit,
  onOpenNew,
}: {
  engagements: EngagementRecord[];
  canEdit: boolean;
  onOpenNew?: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [stageFilter, setStageFilter] = useState<StageFilter>("ALL");
  const [search, setSearch] = useState("");
  const [quickLogEng, setQuickLogEng] = useState<EngagementRecord | null>(null);

  const enriched = useMemo(() => {
    return engagements.map((eng) => {
      const activeCycle =
        eng.serviceCycles.find((c) => !c.commissionVerification?.isVerified) ??
        eng.serviceCycles[0];
      const cycleDels = activeCycle?.deliverables ?? [];
      const targetSum = cycleDels.reduce((s, d) => s + d.targetCount, 0);
      const doneSum = cycleDels.reduce((s, d) => s + Math.min(d.completedCount, d.targetCount), 0);
      const pct = targetSum > 0 ? Math.round((doneSum / targetSum) * 100) : 0;
      const allDels = eng.serviceCycles.flatMap((c) => c.deliverables);
      const meta = eng.marketingMetaJson || {};
      const stage: Exclude<StageFilter, "ALL"> =
        meta.stage || (targetSum > 0 && doneSum >= targetSum ? "COMPLETED" : doneSum > 0 ? "ACTION" : "PENDING");
      const assignees = Array.from(
        new Set(
          allDels
            .map((d) => d.assignedToUser?.fullName || (d.assignedTeam ? `Team: ${d.assignedTeam.name}` : null))
            .filter(Boolean) as string[]
        )
      );
      const expiry = meta.retainerExpiryDate || eng.serviceEndDate;
      const remainingDays = expiry
        ? Math.ceil((new Date(expiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        : null;
      return {
        ...eng,
        targetSum,
        doneSum,
        pct,
        stage,
        assignees,
        remainingDays,
        totalViews: Number(meta.totalViews || 0),
        totalReach: Number(meta.totalReach || 0),
        totalLeads: Number(meta.totalLeads || 0) + (meta.marketingLeads?.length || 0),
      };
    });
  }, [engagements]);

  const filtered = useMemo(() => {
    return enriched.filter((e) => {
      if (stageFilter !== "ALL" && e.stage !== stageFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        return (
          e.client.companyName.toLowerCase().includes(q) ||
          e.engagementCode.toLowerCase().includes(q) ||
          e.service.name.toLowerCase().includes(q) ||
          (e.plan?.name || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [enriched, stageFilter, search]);

  if (selectedId) {
    return (
      <DmDetailView
        engagementId={selectedId}
        onBack={() => setSelectedId(null)}
        canEdit={canEdit}
        allEngagements={engagements}
        onSwitchEngagement={setSelectedId}
      />
    );
  }

  const pendingCount = enriched.filter((e) => e.stage === "PENDING").length;
  const actionCount = enriched.filter((e) => e.stage === "ACTION").length;
  const completedCount = enriched.filter((e) => e.stage === "COMPLETED").length;
  const totalLeads = enriched.reduce((s, e) => s + e.totalLeads, 0);

  return (
    <div className="space-y-4">
      {/* CRM2 Project-Style KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <KpiCard label="Total Retainers" value={enriched.length} icon={Repeat} colorClass="bg-gradient-to-br from-indigo-500 to-blue-600" badgeText="DM Hub" badgeTone="blue" />
        <KpiCard label="Pending (1st Post)" value={pendingCount} icon={Clock} colorClass="bg-gradient-to-br from-amber-500 to-orange-600" badgeText="Awaiting" badgeTone="amber" />
        <KpiCard label="In Action (Live)" value={actionCount} icon={TrendingUp} colorClass="bg-gradient-to-br from-blue-500 to-cyan-600" badgeText="Live" badgeTone="blue" />
        <KpiCard label="Completed (100%)" value={completedCount} icon={CheckCircle2} colorClass="bg-gradient-to-br from-emerald-500 to-teal-600" badgeText="Delivered" badgeTone="emerald" />
        <KpiCard label="Total DM Leads" value={totalLeads} icon={Users} colorClass="bg-gradient-to-br from-purple-500 to-violet-600" badgeText="Captured" badgeTone="purple" />
      </div>

      {/* Stage Filter Pills & Search (CRM2 ProjectList Header) */}
      <div className="card-3d p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "ALL", label: `All Retainers (${enriched.length})` },
              { id: "PENDING", label: `Pending (${pendingCount})` },
              { id: "ACTION", label: `In Action (${actionCount})` },
              { id: "COMPLETED", label: `Completed (${completedCount})` },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setStageFilter(pill.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                stageFilter === pill.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-56">
            <Search size={13} className="absolute left-2.5 top-2.5 text-muted-foreground" />
            <Input
              className="pl-8 h-8 text-xs"
              placeholder="Search client, package, code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {onOpenNew && canEdit && (
            <Button size="sm" onClick={onOpenNew}>
              <Plus size={13} /> New DM Retainer
            </Button>
          )}
        </div>
      </div>

      {/* CRM2 Project-Style Table */}
      <div className="card-3d overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Sparkles size={24} className="mx-auto text-muted-foreground" />
            <div className="text-xs font-bold text-foreground">No Digital Marketing Retainers Found</div>
            <div className="text-[11px] text-muted-foreground">
              Create a Digital Marketing invoice or click &quot;New DM Retainer&quot; to get started.
            </div>
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-muted/50 border-b border-border text-[10px] font-extrabold uppercase text-muted-foreground">
              <tr>
                <th className="p-3 text-left">Client &amp; Package</th>
                <th className="p-3 text-left">Lifecycle Stage</th>
                <th className="p-3 text-left">Deliverable Progress</th>
                <th className="p-3 text-left">Retainer Countdown</th>
                <th className="p-3 text-left">Assigned Squad</th>
                <th className="p-3 text-right">Performance</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((e) => {
                const st = STAGE_META[e.stage];
                return (
                  <tr
                    key={e.id}
                    onClick={() => setSelectedId(e.id)}
                    className="hover:bg-muted/30 cursor-pointer transition"
                  >
                    <td className="p-3">
                      <div className="font-extrabold text-foreground">{e.client.companyName}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {e.service.name}
                        {e.plan ? ` • ${e.plan.name}` : ""} • <span className="font-mono">{e.engagementCode}</span>
                      </div>
                    </td>
                    <td className="p-3">
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </td>
                    <td className="p-3 min-w-[150px]">
                      <div className="flex justify-between text-[10px] font-bold mb-1">
                        <span>{e.doneSum} / {e.targetSum}</span>
                        <span>{e.pct}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full rounded-full ${e.pct >= 100 ? "bg-emerald-500" : "bg-primary"}`}
                          style={{ width: `${e.pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="p-3">
                      {e.remainingDays !== null ? (
                        <span className={`font-bold ${e.remainingDays <= 5 ? "text-rose-600" : "text-foreground"}`}>
                          {e.remainingDays > 0 ? `${e.remainingDays} days left` : "Expired"}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="p-3">
                      {e.assignees.length > 0 ? (
                        <div className="flex -space-x-1.5">
                          {e.assignees.slice(0, 3).map((name) => (
                            <span
                              key={name}
                              title={name}
                              className="w-6 h-6 rounded-full bg-primary/15 border border-background text-[10px] font-extrabold text-primary flex items-center justify-center"
                            >
                              {name.slice(0, 2).toUpperCase()}
                            </span>
                          ))}
                          {e.assignees.length > 3 && (
                            <span className="w-6 h-6 rounded-full bg-muted border border-background text-[9px] font-bold flex items-center justify-center">
                              +{e.assignees.length - 3}
                            </span>
                          )}
                        </div>
                      ) : (
                        <Badge tone="amber">Unassigned</Badge>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <div className="text-[10px] font-bold space-x-2">
                        <span title="Views"><Eye size={10} className="inline mr-0.5" />{e.totalViews.toLocaleString("en-IN")}</span>
                        <span title="Reach"><Share2 size={10} className="inline mr-0.5" />{e.totalReach.toLocaleString("en-IN")}</span>
                        <span title="Leads" className="text-emerald-600"><Users size={10} className="inline mr-0.5" />{e.totalLeads}</span>
                      </div>
                    </td>
                    <td className="p-3 text-right" onClick={(ev) => ev.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        {canEdit && e.serviceCycles.flatMap((c) => c.deliverables).length > 0 && (
                          <Button
                            size="sm"
                            onClick={() => setQuickLogEng(e)}
                          >
                            <Plus size={12} /> Log Post
                          </Button>
                        )}
                        <Button size="sm" variant="secondary" onClick={() => setSelectedId(e.id)}>
                          Open Hub
                        </Button>
                        <Link href={`/engagements/${e.id}`}>
                          <Button size="sm" variant="ghost">Cycles</Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {quickLogEng && (
        <LogDmPostModal
          open={Boolean(quickLogEng)}
          onClose={() => setQuickLogEng(null)}
          clientName={quickLogEng.client.companyName}
          deliverables={quickLogEng.serviceCycles.flatMap((c) => c.deliverables)}
        />
      )}
    </div>
  );
}
