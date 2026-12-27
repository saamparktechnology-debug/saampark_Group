"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/common/utility/apiClient";
import { toStaffDropdownOptions } from "@/common/utility/userOptions";
import { AppPopup } from "@/common/components/AppPopup";
import { SearchableSelect } from "@/common/components/SearchableSelect";
import { SectionHeading } from "@/common/components/SectionHeading";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import { useTenantStore } from "@/store/useTenantStore";
import { useDeliverableTasks, useServicesList } from "@/features/services/hooks/useServices";
import { useCreateEngagement } from "../hooks/useEngagements";

interface CommitmentDraft {
  key: string;
  taskMasterId: string;
  title: string;
  targetCount: number;
  unitLabel: string;
  assignedToUserId: string;
  instructions: string;
}

export function EngagementForm({
  visible,
  onClose,
  defaultTrack = "retainers",
}: {
  visible: boolean;
  onClose: () => void;
  defaultTrack?: "digital-marketing" | "retainers";
}) {
  const activeBranchId = useTenantStore((s) => s.activeBranchId);
  const createMut = useCreateEngagement();
  const { data: services = [] } = useServicesList();
  const { data: taskMasters = [] } = useDeliverableTasks();

  const { data: branches = [] } = useQuery({
    queryKey: ["topbar-branches"], enabled: visible,
    queryFn: async () => (await apiClient.get<Array<{ id: string; name: string; branchCode: string }>>("/api/org/branches", { all: "true" })).data,
  });
  const { data: clients = [] } = useQuery({
    queryKey: ["erp-clients", null], enabled: visible,
    queryFn: async () => (await apiClient.get<Array<{ id: string; companyName: string; clientCode: string }>>("/api/crm/clients", { all: "true" })).data,
  });
  const { data: users = [] } = useQuery({
    queryKey: ["rbac-users"], enabled: visible,
    queryFn: async () => (await apiClient.get<Array<{ id: string; fullName: string; email: string }>>("/api/rbac/users", { all: "true" })).data,
  });
  const { data: teams = [] } = useQuery({
    queryKey: ["rbac-teams"], enabled: visible,
    queryFn: async () => (await apiClient.get<Array<{ id: string; name: string }>>("/api/rbac/teams", { all: "true" })).data,
  });

  const [branchId, setBranchId] = useState("");
  const [clientId, setClientId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [planId, setPlanId] = useState("");
  const [billingType, setBillingType] = useState("GST");
  const [scheduleMode, setScheduleMode] = useState("SUBSCRIPTION_ADVANCE");
  const [totalCycles, setTotalCycles] = useState(12);
  const [advanceCycles, setAdvanceCycles] = useState(2);
  const [unitPrice, setUnitPrice] = useState(2999);
  const [downPaymentNow, setDownPaymentNow] = useState(0);
  const [emiCount, setEmiCount] = useState(4);
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [assignedUserId, setAssignedUserId] = useState("");
  const [assignedTeamId, setAssignedTeamId] = useState("");
  const [commUserId, setCommUserId] = useState("");
  const [commRate, setCommRate] = useState(5);
  const [commitments, setCommitments] = useState<CommitmentDraft[]>([]);
  const [isDmMode, setIsDmMode] = useState(defaultTrack === "digital-marketing");
  const [selectedDmPkgId, setSelectedDmPkgId] = useState("");
  const [platforms, setPlatforms] = useState<string[]>(["Facebook", "Instagram", "YouTube", "Meta Ads"]);
  const [fbUrl, setFbUrl] = useState("");
  const [igUrl, setIgUrl] = useState("");
  const [ytUrl, setYtUrl] = useState("");
  const [targetLocations, setTargetLocations] = useState("");
  const [adSpendBudget, setAdSpendBudget] = useState(0);
  const [showSocialOptional, setShowSocialOptional] = useState(false);
  const [showAdvancedBilling, setShowAdvancedBilling] = useState(false);

  useEffect(() => {
    if (visible) {
      setIsDmMode(defaultTrack === "digital-marketing");
      if (!branchId) setBranchId(activeBranchId || branches[0]?.id || "");
      if (defaultTrack === "digital-marketing" && !serviceId && services.length > 0) {
        const dmSrv = services.find(
          (s) =>
            (s.category?.name || "").toLowerCase().includes("digital marketing") ||
            /digital\s*marketing|social\s*media|smm|seo/i.test(s.name)
        );
        if (dmSrv) setServiceId(dmSrv.id);
      }
    }
  }, [visible, defaultTrack, activeBranchId, branches, branchId, serviceId, services]);

  const selectedService = services.find((s) => s.id === serviceId);
  const filteredServices = isDmMode
    ? services.filter(
        (s) =>
          (s.category?.name || "").toLowerCase().includes("digital marketing") ||
          /digital\s*marketing|social\s*media|smm|seo|meta\s*ads|google\s*ads|reel|poster|video|gbp/i.test(s.name)
      )
    : services;
  const displayServices = filteredServices.length > 0 ? filteredServices : services;
  const planOptions = (selectedService?.plans ?? []).map((p) => ({
    value: p.id,
    label: p.name,
    badge: `₹${Number(p.basePrice).toLocaleString("en-IN")}`,
    subtitle: `${p.billingCycle} × ${p.defaultDurationCount} • ${p.deliverableTemplates?.length ?? 0} deliverables`,
  }));

  const CRM2_DM_PACKAGES = [
    {
      id: "pkg-01",
      label: "Package 01 – Start",
      price: 1999,
      views: "10K Views/mo",
      items: [
        { title: "Premium Social Media Posts", targetCount: 8, unitLabel: "Posts" },
        { title: "AI Reel", targetCount: 1, unitLabel: "Reel" },
        { title: "Story Designs", targetCount: 5, unitLabel: "Stories" },
        { title: "Festive Post", targetCount: 1, unitLabel: "Post" },
        { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      ],
    },
    {
      id: "pkg-02",
      label: "Package 02 – Grow",
      price: 3999,
      views: "20K–30K Views • 5–10 Leads",
      items: [
        { title: "Premium Social Media Posts", targetCount: 12, unitLabel: "Posts" },
        { title: "AI Reels", targetCount: 3, unitLabel: "Reels" },
        { title: "Story Designs", targetCount: 12, unitLabel: "Stories" },
        { title: "Festive Post", targetCount: 1, unitLabel: "Post" },
        { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
        { title: "Facebook & Instagram Management", targetCount: 1, unitLabel: "Month" },
        { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
      ],
    },
    {
      id: "pkg-03",
      label: "Package 03 – Boost",
      price: 5999,
      views: "60K–80K Views • 15–18 Leads",
      items: [
        { title: "Premium Social Media Posts", targetCount: 16, unitLabel: "Posts" },
        { title: "AI Reels", targetCount: 4, unitLabel: "Reels" },
        { title: "AI / Promotional Video (30 Sec)", targetCount: 1, unitLabel: "Video" },
        { title: "Story Designs", targetCount: 16, unitLabel: "Stories" },
        { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
        { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
        { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
        { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
      ],
    },
    {
      id: "pkg-04",
      label: "Package 04 – Business Pro",
      price: 9999,
      views: "120K Views • 30–35 Leads",
      items: [
        { title: "Premium Social Media Posts", targetCount: 20, unitLabel: "Posts" },
        { title: "AI Reels", targetCount: 6, unitLabel: "Reels" },
        { title: "AI / Promotional Videos (30-60 Sec)", targetCount: 2, unitLabel: "Videos" },
        { title: "Story Updates", targetCount: 20, unitLabel: "Stories" },
        { title: "Festive Post", targetCount: 1, unitLabel: "Post" },
        { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
        { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
        { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
      ],
    },
    {
      id: "pkg-05",
      label: "Package 05 – Business Plus",
      price: 11999,
      views: "120K–150K Views • 35–40 Leads",
      items: [
        { title: "Premium Social Media Posts", targetCount: 24, unitLabel: "Posts" },
        { title: "AI Reels", targetCount: 6, unitLabel: "Reels" },
        { title: "Daily Story Updates", targetCount: 3, unitLabel: "Daily" },
        { title: "Festive Post", targetCount: 1, unitLabel: "Post" },
        { title: "AI / Promotional Videos", targetCount: 2, unitLabel: "Videos" },
        { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
        { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
        { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
        { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
      ],
    },
    {
      id: "pkg-06",
      label: "Package 06 – Business Elite",
      price: 14999,
      views: "140K–160K Views • 45–55 Leads",
      items: [
        { title: "Premium Social Media Posts", targetCount: 30, unitLabel: "Posts" },
        { title: "AI Reels", targetCount: 8, unitLabel: "Reels" },
        { title: "Daily Story Updates", targetCount: 3, unitLabel: "Daily" },
        { title: "AI / Promotional Videos", targetCount: 2, unitLabel: "Videos" },
        { title: "Festive Post", targetCount: 1, unitLabel: "Post" },
        { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
        { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
        { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
        { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
      ],
    },
    {
      id: "pkg-07",
      label: "Package 07 – Enterprise",
      price: 19999,
      views: "200K–230K Views • 60–70 Leads",
      items: [
        { title: "Premium Social Media Posts", targetCount: 30, unitLabel: "Posts" },
        { title: "AI Reels", targetCount: 10, unitLabel: "Reels" },
        { title: "Daily Story Updates", targetCount: 3, unitLabel: "Daily" },
        { title: "AI / Promotional Videos", targetCount: 2, unitLabel: "Videos" },
        { title: "Festive Posts", targetCount: 2, unitLabel: "Posts" },
        { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
        { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
        { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
        { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
      ],
    },
    {
      id: "pkg-08",
      label: "Package 08 – Enterprise Plus",
      price: 25999,
      views: "230K–250K Views • 120–150 Leads",
      items: [
        { title: "Premium Social Media Posts", targetCount: 35, unitLabel: "Posts" },
        { title: "AI Reels", targetCount: 12, unitLabel: "Reels" },
        { title: "Daily Story Updates", targetCount: 4, unitLabel: "Daily" },
        { title: "AI / Promotional Videos", targetCount: 2, unitLabel: "Videos" },
        { title: "Festive Post", targetCount: 2, unitLabel: "Posts" },
        { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
        { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
        { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
        { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
      ],
    },
    {
      id: "pkg-09",
      label: "Package 09 – Ultimate Growth",
      price: 29999,
      views: "300K+ Views • 120–300 Leads",
      items: [
        { title: "Premium Social Media Posts", targetCount: 40, unitLabel: "Posts" },
        { title: "AI Reels", targetCount: 14, unitLabel: "Reels" },
        { title: "Daily Story Updates", targetCount: 4, unitLabel: "Daily" },
        { title: "AI / Promotional Videos", targetCount: 2, unitLabel: "Videos" },
        { title: "Festive Post", targetCount: 2, unitLabel: "Posts" },
        { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
        { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
        { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
        { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
      ],
    },
  ];

  const taskOptions = taskMasters.map((t) => ({
    value: t.id,
    label: t.name,
    badge: t.code,
    subtitle: `Unit: ${t.defaultUnitLabel}`,
  }));

  const userOptions = toStaffDropdownOptions(users);

  const handlePlanChange = (val: string) => {
    setPlanId(val);
    const pl = selectedService?.plans.find((p) => p.id === val);
    if (!pl) return;
    setUnitPrice(Number(pl.basePrice));
    setTotalCycles(pl.defaultDurationCount || 12);
    // Immediately populate the plan's deliverable commitments so admin can review, customize counts & assign!
    if (pl.deliverableTemplates && pl.deliverableTemplates.length > 0) {
      setCommitments(
        pl.deliverableTemplates.map((d, idx) => ({
          key: `tpl-${d.id}-${idx}`,
          taskMasterId: "",
          title: d.customTitle || d.taskMaster.name,
          targetCount: d.targetCount,
          unitLabel: d.unitLabel || "Nos",
          assignedToUserId: "",
          instructions: "",
        }))
      );
    }
  };

  const addCommitmentRow = () => {
    setCommitments((prev) => [
      ...prev,
      {
        key: `c-${Date.now()}-${Math.random()}`,
        taskMasterId: "",
        title: "",
        targetCount: 3,
        unitLabel: "Nos",
        assignedToUserId: "",
        instructions: "",
      },
    ]);
  };

  const handleSave = async () => {
    if (!branchId || !clientId || !serviceId) return toast.error("Select branch, client, and service");
    const validCommitments = commitments
      .filter((c) => c.title.trim().length >= 2 && c.targetCount > 0)
      .map((c) => ({
        taskMasterId: c.taskMasterId || null,
        title: c.title.trim(),
        targetCount: c.targetCount,
        unitLabel: c.unitLabel.trim() || "Nos",
        frequency: "PER_CYCLE",
        instructions: c.instructions.trim() || null,
        assignedToUserId: c.assignedToUserId || null,
      }));

    try {
      await createMut.mutateAsync({
        branchId,
        clientId,
        serviceId,
        planId: planId || null,
        billingType,
        billingCycle: scheduleMode === "SUBSCRIPTION_ADVANCE" ? "MONTHLY" : "ONE_TIME",
        scheduleMode,
        totalServiceCycles: scheduleMode === "SUBSCRIPTION_ADVANCE" ? totalCycles : 1,
        advanceCyclesPaid: scheduleMode === "SUBSCRIPTION_ADVANCE" ? advanceCycles : 0,
        unitCyclePrice: unitPrice,
        gstRate: billingType === "GST" ? 18 : 0,
        serviceStartDate: startDate,
        downPaymentNow: scheduleMode === "EQUAL_EMI" ? downPaymentNow : 0,
        emiCount: scheduleMode === "EQUAL_EMI" ? emiCount : undefined,
        defaultAssignedUserId: assignedUserId || null,
        defaultAssignedTeamId: assignedTeamId || null,
        ...(validCommitments.length > 0 ? { deliverablesOverride: validCommitments } : {}),
        ...(isDmMode
          ? {
              marketingMetaJson: {
                track: "DIGITAL_MARKETING",
                isDm: true,
                packageName: CRM2_DM_PACKAGES.find((p) => p.id === selectedDmPkgId)?.label || null,
                stage: "PENDING",
                platforms,
                targetLocations: targetLocations.trim() || null,
                adSpendBudget: Number(adSpendBudget || 0),
                socialLinks: {
                  facebook: fbUrl.trim() || null,
                  instagram: igUrl.trim() || null,
                  youtube: ytUrl.trim() || null,
                },
              },
            }
          : {}),
        commissions: commUserId
          ? [{ userId: commUserId, roleLabel: "Marketing Monitor", payoutType: "PERCENTAGE", rateValue: commRate }]
          : undefined,
      });
      toast.success("Subscription & monthly deliverable commitments created!");
      setCommitments([]);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create subscription");
    }
  };

  return (
    <AppPopup
      visible={visible}
      onClose={onClose}
      title="New Subscription / Digital Marketing Package"
      subtitle="Select a Plan to auto-load deliverable commitments (e.g., 3 Reels, 2 YouTube Shorts), customize targets & assign team members."
      size="xl"
      footer={
        <>
          <Button onClick={handleSave} isLoading={createMut.isPending}>Create Subscription</Button>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
        </>
      }
    >
      <div className="space-y-4">
        <SectionHeading title={isDmMode ? "1. Client & Digital Marketing Service" : "1. Client, Service & Plan"} />
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${isDmMode ? "lg:grid-cols-3" : "lg:grid-cols-4"} gap-3`}>
          <div><Label required>Branch</Label><SearchableSelect options={branches.map((b) => ({ value: b.id, label: b.name, badge: b.branchCode }))} value={branchId} onChange={setBranchId} /></div>
          <div><Label required>Client</Label><SearchableSelect options={clients.map((c) => ({ value: c.id, label: c.companyName, badge: c.clientCode }))} value={clientId} onChange={setClientId} placeholder="Search client..." /></div>
          <div>
            <Label required>{isDmMode ? "Digital Marketing Service" : "Service"}</Label>
            <SearchableSelect
              options={displayServices.map((s) => ({ value: s.id, label: s.name, badge: s.code }))}
              value={serviceId}
              onChange={(val) => { setServiceId(val); setPlanId(""); setCommitments([]); }}
              placeholder={isDmMode ? "Select DM service..." : "Search service..."}
            />
          </div>
          {!isDmMode && (
            <div>
              <Label>Plan (Auto-loads Deliverables)</Label>
              <SearchableSelect
                options={planOptions}
                value={planId}
                onChange={handlePlanChange}
                placeholder="Select plan..."
              />
            </div>
          )}
        </div>

        {/* Step 2: Plan Deliverable Commitments Blueprint */}
        {isDmMode && (
          <div className="p-3 rounded-sm border border-primary/30 bg-primary/5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <Label>Select Digital Marketing Package (01 – 09)</Label>
                <SearchableSelect
                  value={selectedDmPkgId}
                  placeholder="Pick Package 01–09 (Auto-fills Deliverables)..."
                  options={[
                    { value: "custom", label: "Custom Package (Enter Manually)" },
                    ...CRM2_DM_PACKAGES.map((pkg) => ({
                      value: pkg.id,
                      label: pkg.label,
                      badge: `₹${pkg.price.toLocaleString("en-IN")}/mo`,
                      subtitle: `${pkg.items.length} deliverables • ${pkg.views}`,
                    })),
                  ]}
                  onChange={(val) => {
                    setSelectedDmPkgId(val);
                    const pkg = CRM2_DM_PACKAGES.find((p) => p.id === val);
                    if (!pkg) return;
                    setUnitPrice(pkg.price);
                    setCommitments(
                      pkg.items.map((it, i) => ({
                        key: `pkg-${pkg.id}-${i}-${Date.now()}`,
                        taskMasterId: "",
                        title: it.title,
                        targetCount: it.targetCount,
                        unitLabel: it.unitLabel,
                        assignedToUserId: "",
                        instructions: "",
                      }))
                    );
                    toast.success(`Loaded ${pkg.label} (₹${pkg.price.toLocaleString("en-IN")}/mo)`);
                  }}
                />
              </div>
              <div className="text-[11px] text-muted-foreground pb-1.5">
                Pick any package to auto-fill price &amp; all deliverables — you can still edit counts, add more, or remove items below.
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {["Facebook", "Instagram", "YouTube", "Meta Ads", "Google Ads", "LinkedIn"].map((pl) => {
                  const active = platforms.includes(pl);
                  return (
                    <button
                      key={pl}
                      type="button"
                      onClick={() =>
                        setPlatforms((prev) => (active ? prev.filter((x) => x !== pl) : [...prev, pl]))
                      }
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                        active ? "bg-primary text-white border-primary" : "bg-background text-muted-foreground border-border"
                      }`}
                    >
                      {pl}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setShowSocialOptional((v) => !v)}
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                {showSocialOptional ? "Hide Social Links ▲" : "+ Add Social Links & Ad Budget (Optional)"}
              </button>
            </div>
            {showSocialOptional && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-border/60">
                <div><Label>Facebook Page URL</Label><Input value={fbUrl} onChange={(e) => setFbUrl(e.target.value)} placeholder="https://facebook.com/..." /></div>
                <div><Label>Instagram Handle / URL</Label><Input value={igUrl} onChange={(e) => setIgUrl(e.target.value)} placeholder="https://instagram.com/..." /></div>
                <div><Label>YouTube Channel URL</Label><Input value={ytUrl} onChange={(e) => setYtUrl(e.target.value)} placeholder="https://youtube.com/@..." /></div>
                <div className="sm:col-span-2"><Label>Target Locations</Label><Input value={targetLocations} onChange={(e) => setTargetLocations(e.target.value)} placeholder="e.g. Kolkata, Midnapore, West Bengal" /></div>
                <div><Label>Monthly Ad Spend Budget (₹)</Label><Input type="number" min={0} value={adSpendBudget} onChange={(e) => setAdSpendBudget(Number(e.target.value || 0))} /></div>
              </div>
            )}
          </div>
        )}

        <SectionHeading
          title={`2. Monthly Deliverable Commitments Per Cycle (${commitments.length})`}
          right={
            <Button size="sm" variant="secondary" onClick={addCommitmentRow}>
              <Plus size={12} /> Add Deliverable Commitment
            </Button>
          }
        />
        <div className="p-3 rounded-sm border border-border bg-muted/25 space-y-2.5">
          {commitments.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-2">
              Pick a Plan above to load its default commitments, or click <strong>+ Add Deliverable Commitment</strong> (e.g. 3 Instagram Reels, 2 YouTube Shorts, 8 Static Posts).
            </p>
          ) : (
            <div className="space-y-2">
              {commitments.map((c, idx) => (
                <div
                  key={c.key}
                  className={
                    isDmMode
                      ? "grid grid-cols-1 lg:grid-cols-[1fr_80px_95px_185px_34px] gap-2 items-center bg-surface p-2 rounded-sm border border-border"
                      : "grid grid-cols-1 lg:grid-cols-[190px_1fr_80px_85px_185px_34px] gap-2 items-center bg-surface p-2 rounded-sm border border-border"
                  }
                >
                  {!isDmMode && (
                    <SearchableSelect
                      options={taskOptions}
                      value={c.taskMasterId}
                      placeholder="Pick task catalog..."
                      onChange={(val) => {
                        const t = taskMasters.find((x) => x.id === val);
                        setCommitments((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, taskMasterId: val, title: t ? t.name : row.title, unitLabel: t ? t.defaultUnitLabel : row.unitLabel }
                              : row
                          )
                        );
                      }}
                    />
                  )}
                  <Input
                    value={c.title}
                    onChange={(e) => setCommitments((p) => p.map((r, i) => (i === idx ? { ...r, title: e.target.value } : r)))}
                    placeholder="Deliverable title (e.g. Instagram Reels)"
                  />
                  <Input
                    type="number"
                    min={1}
                    value={c.targetCount}
                    onChange={(e) => setCommitments((p) => p.map((r, i) => (i === idx ? { ...r, targetCount: Math.max(1, Number(e.target.value) || 1) } : r)))}
                    title="Target count per cycle"
                  />
                  <Input
                    value={c.unitLabel}
                    onChange={(e) => setCommitments((p) => p.map((r, i) => (i === idx ? { ...r, unitLabel: e.target.value } : r)))}
                    placeholder="Reels / Nos"
                  />
                  <SearchableSelect
                    options={userOptions}
                    value={c.assignedToUserId}
                    onChange={(val) => setCommitments((p) => p.map((r, i) => (i === idx ? { ...r, assignedToUserId: val } : r)))}
                    placeholder="Default assignee..."
                  />
                  <Button variant="ghost" size="icon" className="text-danger h-8 w-8" onClick={() => setCommitments((p) => p.filter((_, i) => i !== idx))}>
                    <Trash2 size={13} />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border/70">
            <div>
              <Label>Default Assigned Staff (Applied to Unassigned Deliverables Above)</Label>
              <SearchableSelect options={userOptions} value={assignedUserId} onChange={setAssignedUserId} placeholder="Select default assignee..." />
            </div>
            <div>
              <Label>Or Default Team Pod</Label>
              <SearchableSelect options={teams.map((t) => ({ value: t.id, label: t.name }))} value={assignedTeamId} onChange={setAssignedTeamId} placeholder="Optional team pod..." />
            </div>
          </div>
        </div>

        <SectionHeading
          title={isDmMode ? "3. Duration & Pricing" : "3. Decoupled Billing & Delivery Schedule"}
          right={
            isDmMode ? (
              <button
                type="button"
                onClick={() => setShowAdvancedBilling((v) => !v)}
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                {showAdvancedBilling ? "Hide Advanced Options ▲" : "+ Advanced Billing & Commission"}
              </button>
            ) : undefined
          }
        />
        {isDmMode && !showAdvancedBilling ? (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <Label>Tax Mode</Label>
              <SearchableSelect isClearable={false} value={billingType} onChange={setBillingType} options={[{ value: "GST", label: "GST (18%)" }, { value: "NON_GST", label: "Non-GST (0%)" }]} />
            </div>
            <div><Label required>Start Date</Label><Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
            <div><Label required>Monthly Price (₹)</Label><Input type="number" value={unitPrice} onChange={(e) => setUnitPrice(Number(e.target.value))} /></div>
            <div><Label>Duration (Months)</Label><Input type="number" min={1} value={totalCycles} onChange={(e) => setTotalCycles(Math.max(1, Number(e.target.value) || 1))} /></div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label>Schedule Mode</Label>
                <SearchableSelect
                  isClearable={false}
                  value={scheduleMode}
                  onChange={setScheduleMode}
                  options={[
                    { value: "SUBSCRIPTION_ADVANCE", label: "Subscription + Advance" },
                    { value: "EQUAL_EMI", label: "Equal Monthly EMIs" },
                  ]}
                />
              </div>
              <div>
                <Label>Tax Mode</Label>
                <SearchableSelect isClearable={false} value={billingType} onChange={setBillingType} options={[{ value: "GST", label: "GST (18%)" }, { value: "NON_GST", label: "Non-GST (0%)" }]} />
              </div>
              <div><Label required>Service Start Date</Label><Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
              <div><Label required>Unit / Monthly Price (₹)</Label><Input type="number" value={unitPrice} onChange={(e) => setUnitPrice(Number(e.target.value))} /></div>
              {scheduleMode === "SUBSCRIPTION_ADVANCE" ? (
                <>
                  <div><Label>Total Service Months</Label><Input type="number" value={totalCycles} onChange={(e) => setTotalCycles(Number(e.target.value))} /></div>
                  <div><Label>Advance Months Paid Day 1</Label><Input type="number" value={advanceCycles} onChange={(e) => setAdvanceCycles(Number(e.target.value))} /></div>
                </>
              ) : (
                <>
                  <div><Label>Down Payment Paid Now (₹)</Label><Input type="number" value={downPaymentNow} onChange={(e) => setDownPaymentNow(Number(e.target.value))} /></div>
                  <div><Label>Remaining EMI Count</Label><Input type="number" value={emiCount} onChange={(e) => setEmiCount(Number(e.target.value))} /></div>
                </>
              )}
            </div>

            <SectionHeading title="4. Optional Recurring Cycle Commission" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><Label>Digital Marketing / Account Executive</Label><SearchableSelect options={userOptions} value={commUserId} onChange={setCommUserId} placeholder="Optional earner..." /></div>
              <div><Label>Commission % (Grand Total)</Label><Input type="number" step="0.5" value={commRate} onChange={(e) => setCommRate(Number(e.target.value))} /></div>
            </div>
          </>
        )}
      </div>
    </AppPopup>
  );
}
