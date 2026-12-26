"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { SearchableSelect } from "@/common/components/SearchableSelect";
import { INDIAN_STATE_OPTIONS } from "@/common/constants/indianStates";
import { toast } from "sonner";
import { apiClient } from "@/common/utility/apiClient";
import { AppPopup } from "@/common/components/AppPopup";
import { LoadOverlay } from "@/common/components/LoadOverlay";
import { SectionHeading } from "@/common/components/SectionHeading";
import { FormSearchableSelect } from "@/common/components/FormSearchableSelect";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { Textarea } from "@/common/components/ui/textarea";
import { Label } from "@/common/components/ui/label";
import { SHORTCUTS } from "@/common/constants/shortcuts";
import { useKeyboardShortcuts } from "@/common/hooks/useKeyboardShortcuts";
import { useTenantStore } from "@/store/useTenantStore";
import { quotationSchema, type QuotationFormValues } from "../schemas/quotation.schema";
import { emptyQuotationItem, makeQuotationDefaults } from "../constants/quotationFormDefaults";
import { useCreateQuotation, useQuotationById, useUpdateQuotation } from "../hooks/useQuotations";
import { QuotationItemRow, type ServiceLookupItem } from "./QuotationItemRow";

export function QuotationForm({ visible, editId, fromInvoiceId, onClose }: { visible: boolean; editId?: string | null; fromInvoiceId?: string | null; onClose: () => void }) {
  const formRef = useRef<HTMLFormElement>(null);
  const activeBranchId = useTenantStore((s) => s.activeBranchId);
  const activeSubBranchId = useTenantStore((s) => s.activeSubBranchId);
  const createMut = useCreateQuotation();
  const updateMut = useUpdateQuotation();
  const { data: editDetail } = useQuotationById(visible && editId ? editId : null);

  const [useCustomClient, setUseCustomClient] = useState(false);
  const [customClient, setCustomClient] = useState({
    companyName: "",
    primaryContact: "",
    designation: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    state: "West Bengal",
    pincode: "",
    gstin: "",
  });
  const [expectedDays, setExpectedDays] = useState("15 Working Days");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [projectTitle, setProjectTitle] = useState("");
  const [projectCategory, setProjectCategory] = useState("Software Development");
  const [deliveryModel, setDeliveryModel] = useState("Phased Rollout");
  const [executiveScope, setExecutiveScope] = useState("");
  const [thingsProvideText, setThingsProvideText] = useState(
    "Complete Source Code & Live Deployment\nSSL Certificate & Basic Server Setup\n1-Year Free Technical Support & Bug Fixes\nAdmin Training & User Documentation"
  );
  const [thingsNeedText, setThingsNeedText] = useState(
    "Company Logo & Brand Guidelines\nDomain & Hosting / Cloud Credentials\nBusiness Content, Photos & Service List\n50% Advance Payment Confirmation"
  );
  const [paymentMilestonesText, setPaymentMilestonesText] = useState(
    "40% Mobilization Advance: Upon Work Order / Quotation acceptance\n30% Mid-Sprint Milestone: Upon UAT demo & core module review\n30% Final Handover: Upon production go-live & staff onboarding"
  );
  const [warrantySupportText, setWarrantySupportText] = useState(
    "30 Days Free Hypercare: Priority bug-fix & post-launch stabilization support\nStaff Onboarding: Dedicated live training session for Admin & operations team\nData Ownership: 100% client-owned database with automated backup readiness"
  );
  const [modules, setModules] = useState<Array<{ title: string; details: string; sprint?: string; sacCode?: string }>>([
    { title: "Core UI/UX & Responsive Frontend", details: "Mobile-first responsive screens; Brand theme & dashboard navigation", sprint: "Days 1–4 (Phase 1)", sacCode: "998311" },
  ]);
  const { data: sourceInvoices = [] } = useQuery({
    queryKey: ["erp-invoices-for-quote"],
    enabled: visible && !editId,
    queryFn: async () =>
      (
        await apiClient.get<
          Array<{
            id: string;
            invoiceNo: string;
            billingType: "GST" | "NON_GST";
            branchId?: string;
            subBranchId?: string | null;
            billingProfileId?: string;
            clientId?: string;
            client?: { id: string; companyName: string } | null;
            discountType?: "FLAT" | "PERCENTAGE";
            discountValue?: number | string;
            items: Array<{ serviceId?: string | null; description: string; quantity: number; unitRate: number | string; discountAmount?: number | string; gstRate: number | string }>;
          }>
        >("/api/billing/invoices")
      ).data,
  });

  const { data: branches = [] } = useQuery({
    queryKey: ["topbar-branches"],
    enabled: visible,
    queryFn: async () => (await apiClient.get<Array<{ id: string; name: string; branchCode: string; subBranches?: Array<{ id: string; name: string; subBranchCode: string }> }>>("/api/org/branches")).data,
  });
  const { data: profiles = [] } = useQuery({
    queryKey: ["settings-billing"],
    enabled: visible,
    queryFn: async () => (await apiClient.get<Array<{ id: string; profileName: string }>>("/api/org/billing-profiles")).data,
  });
  const { data: clients = [] } = useQuery({
    queryKey: ["erp-clients", null],
    enabled: visible,
    queryFn: async () => (await apiClient.get<Array<{ id: string; companyName: string; clientCode: string }>>("/api/crm/clients", { all: "true" })).data,
  });
  const { data: leads = [] } = useQuery({
    queryKey: ["erp-leads", {}],
    enabled: visible,
    queryFn: async () => (await apiClient.get<Array<{ id: string; businessName: string; leadCode: string }>>("/api/crm/leads", { all: "true" })).data,
  });
  const { data: services = [] } = useQuery({
    queryKey: ["erp-services"],
    enabled: visible,
    queryFn: async () => (await apiClient.get<ServiceLookupItem[]>("/api/services", { all: "true" })).data,
  });

  const { control, register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<QuotationFormValues>({
    resolver: zodResolver(quotationSchema),
    defaultValues: makeQuotationDefaults(""),
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  const applySourceInvoice = useCallback(
    (invId: string) => {
      const inv = sourceInvoices.find((i) => i.id === invId);
      if (!inv) {
        setValue("invoiceId", "");
        return;
      }
      const fallbackSrvId = services[0]?.id || "";
      reset({
        ...makeQuotationDefaults(inv.branchId || activeBranchId || branches[0]?.id || ""),
        docType: "QUOTATION",
        billingType: inv.billingType,
        subBranchId: inv.subBranchId || "",
        billingProfileId: inv.billingProfileId || profiles[0]?.id || "",
        clientId: inv.client?.id || inv.clientId || "",
        leadId: "",
        invoiceId: inv.id,
        discountType: inv.discountType === "PERCENTAGE" ? "PERCENTAGE" : "FLAT",
        discountValue: Number(inv.discountValue || 0),
        termsNotes: `Issued against Invoice ${inv.invoiceNo}`,
        items:
          inv.items.length > 0 && fallbackSrvId
            ? inv.items.map((it) => ({
                serviceId: it.serviceId || fallbackSrvId,
                planId: "",
                description: it.description,
                billingCycle: "ONE_TIME",
                durationCycles: Math.max(1, Number(it.quantity || 1)),
                advanceCycles: 0,
                unitPrice: Number(it.unitRate || 0),
                setupFee: 0,
                discountAmount: Number(it.discountAmount || 0),
                gstRate: inv.billingType === "NON_GST" ? 0 : Number(it.gstRate || 18),
              }))
            : [{ ...emptyQuotationItem }],
      });
    },
    [sourceInvoices, services, activeBranchId, branches, profiles, reset, setValue]
  );

  useEffect(() => {
    if (!visible) return;
    if (editId && editDetail) {
      const raw = editDetail as unknown as {
        branchId?: string;
        subBranchId?: string | null;
        billingProfileId?: string | null;
        clientId?: string | null;
        leadId?: string | null;
        discountType?: "FLAT" | "PERCENTAGE";
        discountValue?: number | string;
        termsNotes?: string | null;
        proposalMetaJson?: {
          customClient?: typeof customClient | null;
          expectedDays?: string;
          deadlineDate?: string;
          thingsWeProvide?: string[];
          thingsWeNeed?: string[];
          modules?: Array<{ title: string; details: string }>;
          featureDetails?: string[];
        } | null;
        items: Array<{
          serviceId?: string | null;
          planId?: string | null;
          description: string;
          billingCycle?: "ONE_TIME" | "MONTHLY" | "QUARTERLY" | "HALF_YEARLY" | "YEARLY";
          durationCycles: number;
          advanceCycles?: number;
          unitPrice: number | string;
          setupFee?: number | string;
          discountAmount?: number | string;
          gstRate?: number | string;
        }>;
      };
      const meta = raw.proposalMetaJson || {};
      if (meta.customClient?.companyName) {
        setUseCustomClient(true);
        setCustomClient({
          companyName: meta.customClient.companyName || "",
          primaryContact: meta.customClient.primaryContact || "",
          designation: meta.customClient.designation || "",
          phone: meta.customClient.phone || "",
          email: meta.customClient.email || "",
          address: meta.customClient.address || "",
          city: meta.customClient.city || "",
          state: meta.customClient.state || "West Bengal",
          pincode: meta.customClient.pincode || "",
          gstin: meta.customClient.gstin || "",
        });
      } else {
        setUseCustomClient(false);
      }
      if (meta.expectedDays !== undefined) setExpectedDays(meta.expectedDays || "");
      if (meta.deadlineDate !== undefined) setDeadlineDate(meta.deadlineDate || "");
      if (meta.projectTitle !== undefined) setProjectTitle(meta.projectTitle || "");
      if (meta.projectCategory !== undefined) setProjectCategory(meta.projectCategory || "Software Development");
      if (meta.deliveryModel !== undefined) setDeliveryModel(meta.deliveryModel || "Phased Rollout");
      if (meta.executiveScope !== undefined) setExecutiveScope(meta.executiveScope || "");
      if (Array.isArray(meta.thingsWeProvide)) setThingsProvideText(meta.thingsWeProvide.join("\n"));
      if (Array.isArray(meta.thingsWeNeed)) setThingsNeedText(meta.thingsWeNeed.join("\n"));
      if (Array.isArray(meta.paymentMilestones)) setPaymentMilestonesText(meta.paymentMilestones.join("\n"));
      if (Array.isArray(meta.warrantySupport)) setWarrantySupportText(meta.warrantySupport.join("\n"));
      if (Array.isArray(meta.modules) && meta.modules.length > 0) setModules(meta.modules);

      reset({
        docType: editDetail.docType,
        billingType: editDetail.billingType,
        branchId: raw.branchId || activeBranchId || branches[0]?.id || "",
        subBranchId: raw.subBranchId || "",
        billingProfileId: raw.billingProfileId || profiles[0]?.id || "",
        clientId: raw.clientId || editDetail.client?.id || "",
        leadId: raw.leadId || editDetail.lead?.id || "",
        invoiceId: "",
        validUntil: String(editDetail.validUntil).slice(0, 10),
        discountType: raw.discountType === "PERCENTAGE" ? "PERCENTAGE" : "FLAT",
        discountValue: Number(raw.discountValue || 0),
        termsNotes: raw.termsNotes || "",
        items: (raw.items ?? []).map((it, idx) => ({
          serviceId: it.serviceId || "",
          planId: it.planId || "",
          description: it.description,
          details: meta.featureDetails?.[idx] || "",
          billingCycle: it.billingCycle || "ONE_TIME",
          durationCycles: Math.max(1, Number(it.durationCycles || 1)),
          advanceCycles: Number(it.advanceCycles || 0),
          unitPrice: Number(it.unitPrice || 0),
          setupFee: Number(it.setupFee || 0),
          discountAmount: Number(it.discountAmount || 0),
          gstRate: Number(it.gstRate ?? (editDetail.billingType === "NON_GST" ? 0 : 18)),
        })),
      });
      return;
    }
    if (fromInvoiceId && sourceInvoices.length > 0 && services.length > 0) {
      applySourceInvoice(fromInvoiceId);
      return;
    }
    if (!editId) {
      reset({
        ...makeQuotationDefaults(activeBranchId || branches[0]?.id || ""),
        subBranchId: activeSubBranchId || "",
        billingProfileId: profiles[0]?.id || "",
      });
    }
  }, [visible, editId, editDetail, fromInvoiceId, sourceInvoices, services, activeBranchId, activeSubBranchId, branches, profiles, reset, applySourceInvoice]);

  useKeyboardShortcuts(
    { [SHORTCUTS.SAVE]: () => formRef.current?.requestSubmit(), [SHORTCUTS.EXIT]: onClose },
    visible
  );

  const billingType = watch("billingType");
  const discountType = watch("discountType");
  const rawDiscountVal = watch("discountValue");
  const watchedItems = useWatch({ control, name: "items" });
  const items = watchedItems ?? [];

  const toNum = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };
  const discountValue = Math.max(0, toNum(rawDiscountVal));

  let sub = 0;
  let tax = 0;
  for (const it of items) {
    const gross = Math.max(
      0,
      Math.max(0, toNum(it?.unitPrice)) * Math.max(0, toNum(it?.durationCycles)) +
        Math.max(0, toNum(it?.setupFee)) -
        Math.max(0, toNum(it?.discountAmount))
    );
    const rate = billingType === "NON_GST" ? 0 : Math.max(0, toNum(it?.gstRate));
    sub += gross;
    tax += (gross * rate) / 100;
  }
  const disc = discountType === "PERCENTAGE" ? (sub * discountValue) / 100 : Math.min(sub, discountValue);
  const totals = { sub, disc, tax, grand: Math.max(0, sub - disc + tax) };

  const onSubmit = async (values: QuotationFormValues) => {
    try {
      const cleanLines = (txt: string) => txt.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const proposalMetaJson = {
        customClient: useCustomClient && customClient.companyName.trim() ? { ...customClient, gstin: values.billingType === "NON_GST" ? "" : customClient.gstin } : null,
        expectedDays: expectedDays.trim() || undefined,
        deadlineDate: deadlineDate || undefined,
        projectTitle: projectTitle.trim() || undefined,
        projectCategory: projectCategory.trim() || undefined,
        deliveryModel: deliveryModel.trim() || undefined,
        executiveScope: executiveScope.trim() || undefined,
        thingsWeProvide: cleanLines(thingsProvideText),
        thingsWeNeed: cleanLines(thingsNeedText),
        paymentMilestones: cleanLines(paymentMilestonesText),
        warrantySupport: cleanLines(warrantySupportText),
        modules: modules.filter((m) => m.title.trim() || m.details.trim()),
        featureDetails: values.items.map((it) => it.details?.trim() || ""),
      };
      const payloadValues = {
        ...values,
        clientId: useCustomClient ? null : (values.clientId || null),
        leadId: useCustomClient ? null : (values.leadId || null),
        proposalMetaJson,
        items: values.items.map((it) => ({
          ...it,
          serviceId: it.serviceId || null,
          planId: it.planId || null,
          gstRate: values.billingType === "NON_GST" ? 0 : it.gstRate,
        })),
      };
      if (editId) {
        await updateMut.mutateAsync({ id: editId, values: payloadValues });
        toast.success("Quotation revised & updated");
      } else {
        const created = await createMut.mutateAsync(payloadValues);
        toast.success(
          values.invoiceId
            ? `${created.quotationNo} created & back-linked to invoice!`
            : created.status === "PENDING_APPROVAL"
              ? `${created.quotationNo} created & queued for Super Admin discount approval`
              : `${created.quotationNo} created`
        );
      }
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save quotation");
    }
  };

  return (
    <AppPopup
      visible={visible}
      onClose={onClose}
      title={editId ? `Edit / Revise ${editDetail?.quotationNo || "Quotation"}` : "Create Quotation / Estimate"}
      subtitle="Supports GST & Non-GST quotes, dynamic service plan auto-fill, QR verification & email acceptance links."
      size="full"
      footer={
        <>
          <div className="mr-auto text-xs font-bold text-foreground">
            Subtotal: ₹{totals.sub.toFixed(2)} • Discount: ₹{totals.disc.toFixed(2)} • Tax: ₹{totals.tax.toFixed(2)} •{" "}
            <span className="text-primary">Grand Total: ₹{totals.grand.toFixed(2)}</span>
          </div>
          <Button onClick={() => formRef.current?.requestSubmit()} isLoading={createMut.isPending || updateMut.isPending}>
            Save Document
          </Button>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
        </>
      }
    >
      <form ref={formRef} onSubmit={handleSubmit(onSubmit)} className="relative space-y-4">
        <LoadOverlay visible={createMut.isPending || updateMut.isPending} />

        <SectionHeading title="Document Header" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <Label>Document Type</Label>
            <FormSearchableSelect
              name="docType"
              control={control}
              isClearable={false}
              options={[
                { value: "QUOTATION", label: "Quotation (QTN)" },
                { value: "ESTIMATE", label: "Estimate (EST)" },
              ]}
            />
          </div>
          <div>
            <Label>Tax Mode</Label>
            <FormSearchableSelect
              name="billingType"
              control={control}
              isClearable={false}
              options={[
                { value: "GST", label: "GST" },
                { value: "NON_GST", label: "Non-GST" },
              ]}
            />
          </div>
          <div>
            <Label required>Branch</Label>
            <FormSearchableSelect name="branchId" control={control} options={branches.map((b) => ({ value: b.id, label: b.name, badge: b.branchCode }))} />
          </div>
          <div>
            <Label>Sub-Branch (Optional)</Label>
            <FormSearchableSelect
              name="subBranchId"
              control={control}
              options={(branches.find((b) => b.id === watch("branchId"))?.subBranches ?? []).map((sb) => ({ value: sb.id, label: sb.name, badge: sb.subBranchCode }))}
              placeholder="Entire branch..."
            />
          </div>
          <div>
            <Label>Billing Design Profile</Label>
            <FormSearchableSelect
              name="billingProfileId"
              control={control}
              options={profiles.map((p) => ({ value: p.id, label: p.profileName }))}
              placeholder="Select studio profile..."
            />
          </div>
          {!editId && (
            <div className="sm:col-span-2">
              <Label>Issue Against Existing Invoice (Optional — Reverse Back-Link)</Label>
              <FormSearchableSelect
                name="invoiceId"
                control={control}
                options={sourceInvoices.map((inv) => ({
                  value: inv.id,
                  label: `${inv.invoiceNo} — ${inv.client?.companyName || "Client"}`,
                  badge: inv.billingType,
                }))}
                onOptionSelect={(opt) => {
                  if (opt?.value) applySourceInvoice(opt.value);
                }}
                placeholder="Optional: pick an existing invoice to pre-fill & tag..."
              />
            </div>
          )}
          <div>
            <Label className="flex items-center justify-between">
              <span>{useCustomClient ? "Custom Client Mode" : "Client (Existing)"}</span>
              <button
                type="button"
                onClick={() => setUseCustomClient((v) => !v)}
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                {useCustomClient ? "Use Existing Client / Lead" : "+ Custom Client"}
              </button>
            </Label>
            <FormSearchableSelect
              name="clientId"
              control={control}
              isDisabled={useCustomClient}
              options={clients.map((c) => ({ value: c.id, label: c.companyName, badge: c.clientCode }))}
              placeholder={useCustomClient ? "Using custom client below..." : "Search client..."}
            />
          </div>
          <div>
            <Label>Or Lead (Prospect)</Label>
            <FormSearchableSelect
              name="leadId"
              control={control}
              isDisabled={useCustomClient}
              options={leads.map((l) => ({ value: l.id, label: l.businessName, badge: l.leadCode }))}
              placeholder="Search lead..."
            />
          </div>
          <div>
            <Label required>Valid Until</Label>
            <Input type="date" {...register("validUntil")} />
          </div>
          <div>
            <Label>Expected Delivery (Days)</Label>
            <Input value={expectedDays} onChange={(e) => setExpectedDays(e.target.value)} placeholder="e.g. 15 Working Days" />
          </div>
          <div>
            <Label>Target Deadline (Optional)</Label>
            <Input type="date" value={deadlineDate} onChange={(e) => setDeadlineDate(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label>Discount Type</Label>
              <FormSearchableSelect
                name="discountType"
                control={control}
                isClearable={false}
                options={[{ value: "FLAT", label: "Flat ₹" }, { value: "PERCENTAGE", label: "%" }]}
              />
            </div>
            <div>
              <Label>Discount Value</Label>
              <Input type="number" step="0.01" min={0} {...register("discountValue", { valueAsNumber: true })} />
            </div>
          </div>
        </div>

        {useCustomClient && (
          <div className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/20 space-y-2.5 text-xs">
            <p className="font-extrabold text-primary">Custom Client / Prospect Details (Printed on Page 1)</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div><Label required>Company / Client Name</Label><Input value={customClient.companyName} onChange={(e) => setCustomClient((p) => ({ ...p, companyName: e.target.value }))} placeholder="Shree Ganesh Traders" /></div>
              <div><Label>Contact Person</Label><Input value={customClient.primaryContact} onChange={(e) => setCustomClient((p) => ({ ...p, primaryContact: e.target.value }))} placeholder="Subhajit Roy" /></div>
              <div>
                <Label>Designation</Label>
                <SearchableSelect
                  value={customClient.designation}
                  onChange={(val) => setCustomClient((p) => ({ ...p, designation: val }))}
                  placeholder="Select designation..."
                  options={[
                    { value: "Proprietor", label: "Proprietor" },
                    { value: "Founder", label: "Founder" },
                    { value: "Managing Director", label: "Managing Director" },
                    { value: "CEO", label: "CEO" },
                    { value: "Director", label: "Director" },
                    { value: "Manager", label: "Manager" },
                    { value: "Partner", label: "Partner" },
                    { value: "Other", label: "Other" },
                  ]}
                />
              </div>
              <div><Label>Phone / WhatsApp</Label><Input value={customClient.phone} onChange={(e) => setCustomClient((p) => ({ ...p, phone: e.target.value }))} placeholder="+91 9830012345" /></div>
              <div><Label>Email</Label><Input type="email" value={customClient.email} onChange={(e) => setCustomClient((p) => ({ ...p, email: e.target.value }))} placeholder="client@company.com" /></div>
              <div><Label>City</Label><Input value={customClient.city} onChange={(e) => setCustomClient((p) => ({ ...p, city: e.target.value }))} placeholder="Kolkata" /></div>
              <div>
                <Label>State</Label>
                <SearchableSelect
                  options={INDIAN_STATE_OPTIONS}
                  value={customClient.state}
                  onChange={(val) => setCustomClient((p) => ({ ...p, state: val }))}
                  placeholder="Select State..."
                  isClearable={false}
                />
              </div>
              {billingType === "GST" && (
                <div><Label>Client GSTIN</Label><Input value={customClient.gstin} onChange={(e) => setCustomClient((p) => ({ ...p, gstin: e.target.value.toUpperCase() }))} placeholder="19ABCDE1234F1Z5" maxLength={15} /></div>
              )}
              <div className="sm:col-span-2 lg:col-span-4"><Label>Full Address</Label><Input value={customClient.address} onChange={(e) => setCustomClient((p) => ({ ...p, address: e.target.value }))} placeholder="Building / Street / Area / Pincode" /></div>
            </div>
          </div>
        )}

        <SectionHeading title="Project Profile &amp; Executive Scope (Page 1)" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-3 rounded-sm border border-border bg-muted/20">
          <div className="sm:col-span-2">
            <Label>Project Title / Suite Name</Label>
            <Input value={projectTitle} onChange={(e) => setProjectTitle(e.target.value)} placeholder="e.g. Saampark College ERP — Complete 10-Module Suite" />
          </div>
          <div>
            <Label>Category</Label>
            <Input value={projectCategory} onChange={(e) => setProjectCategory(e.target.value)} placeholder="Software Development" />
          </div>
          <div>
            <Label>Delivery Model</Label>
            <Input value={deliveryModel} onChange={(e) => setDeliveryModel(e.target.value)} placeholder="4-Phase Rollout" />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <Label>Executive Scope Summary</Label>
            <Textarea rows={2} value={executiveScope} onChange={(e) => setExecutiveScope(e.target.value)} placeholder="Brief 2-3 line overview of the solution, modules, and deployment..." />
          </div>
        </div>

        <SectionHeading
          title="Features &amp; Commercial Roadmap (Page 1)"
          right={
            <Button size="sm" variant="secondary" onClick={() => append({ ...emptyQuotationItem, gstRate: billingType === "NON_GST" ? 0 : 18 })}>
              <Plus size={13} /> Add Feature
            </Button>
          }
        />
        {errors.items?.message && <p className="text-[11px] text-danger">{errors.items.message}</p>}
        <div className="border border-border rounded-sm overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="p-2 text-left">Catalog (Optional)</th>
                <th className="p-2 text-left">Plan</th>
                <th className="p-2 text-left">Feature Title &amp; Details *</th>
                <th className="p-2 text-left">Cycles</th>
                <th className="p-2 text-left">Unit Price</th>
                <th className="p-2 text-left">Setup Fee</th>
                {billingType === "GST" && <th className="p-2 text-left">GST %</th>}
                <th className="p-2 text-right">Line Total</th>
                <th className="p-2 text-center">Del</th>
              </tr>
            </thead>
            <tbody>
              {fields.map((f, idx) => (
                <QuotationItemRow
                  key={f.id}
                  index={idx}
                  control={control}
                  register={register}
                  setValue={setValue}
                  remove={remove}
                  canRemove={fields.length > 1}
                  billingType={billingType}
                  services={services}
                />
              ))}
            </tbody>
          </table>
        </div>

        <SectionHeading
          title="Project Modules &amp; Technical Breakdown (Section II — Page 2+)"
          right={
            <Button size="sm" variant="secondary" onClick={() => setModules((prev) => [...prev, { title: "", details: "", sprint: "", sacCode: "" }])}>
              <Plus size={13} /> Add Module
            </Button>
          }
        />
        <div className="space-y-2">
          {modules.map((mod, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-[200px_135px_95px_1fr_36px] gap-2 items-start p-2.5 rounded-sm border border-border bg-muted/20">
              <Input
                value={mod.title}
                onChange={(e) => setModules((prev) => prev.map((m, i) => (i === idx ? { ...m, title: e.target.value } : m)))}
                placeholder={`Module #${idx + 1} Name`}
              />
              <Input
                value={mod.sprint || ""}
                onChange={(e) => setModules((prev) => prev.map((m, i) => (i === idx ? { ...m, sprint: e.target.value } : m)))}
                placeholder="Sprint (e.g. Days 1-3)"
              />
              <Input
                value={mod.sacCode || ""}
                onChange={(e) => setModules((prev) => prev.map((m, i) => (i === idx ? { ...m, sacCode: e.target.value } : m)))}
                placeholder="SAC (998311)"
              />
              <Input
                value={mod.details}
                onChange={(e) => setModules((prev) => prev.map((m, i) => (i === idx ? { ...m, details: e.target.value } : m)))}
                placeholder="Module deliverables (separate bullets with ; )"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-danger"
                disabled={modules.length <= 1}
                onClick={() => setModules((prev) => prev.filter((_, i) => i !== idx))}
              >
                <Trash2 size={14} />
              </Button>
            </div>
          ))}
        </div>

        <SectionHeading title="Deliverables, Milestones &amp; Support (Section III)" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Things We Will Provide / Delivery Inclusions (One per line)</Label>
            <Textarea rows={4} value={thingsProvideText} onChange={(e) => setThingsProvideText(e.target.value)} />
          </div>
          <div>
            <Label>Things We Need From Client / Scope Exclusions (One per line)</Label>
            <Textarea rows={4} value={thingsNeedText} onChange={(e) => setThingsNeedText(e.target.value)} />
          </div>
          <div>
            <Label>Payment Milestone Schedule (One per line)</Label>
            <Textarea rows={3} value={paymentMilestonesText} onChange={(e) => setPaymentMilestonesText(e.target.value)} />
          </div>
          <div>
            <Label>Warranty, Training &amp; Post-Launch Support (One per line)</Label>
            <Textarea rows={3} value={warrantySupportText} onChange={(e) => setWarrantySupportText(e.target.value)} />
          </div>
        </div>

        <div>
          <Label>Terms &amp; Notes (Last Page)</Label>
          <Textarea {...register("termsNotes")} />
        </div>
      </form>
    </AppPopup>
  );
}
