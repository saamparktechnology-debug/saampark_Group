"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/common/utility/apiClient";
import { toStaffDropdownOptions } from "@/common/utility/userOptions";
import { AppPopup } from "@/common/components/AppPopup";
import { LoadOverlay } from "@/common/components/LoadOverlay";
import { DuplicateWarningBanner } from "@/common/components/DuplicateWarningBanner";
import { SectionHeading } from "@/common/components/SectionHeading";
import { FormSearchableSelect } from "@/common/components/FormSearchableSelect";
import { IndianAddressFields } from "@/common/components/IndianAddressFields";
import { Time12HrInput } from "@/common/components/Time12HrInput";
import { formatTime12Hr } from "@/common/utility/timeFormat";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import { Loader2, Search, Sparkles, Tag, X } from "lucide-react";
import { useGstinLookup } from "@/common/hooks/useGstinLookup";
import { SHORTCUTS } from "@/common/constants/shortcuts";
import type { OperationMode } from "@/common/constants/types";
import { useKeyboardShortcuts } from "@/common/hooks/useKeyboardShortcuts";
import { useModulePermission, useTenantStore } from "@/store/useTenantStore";
import { leadSchema, type LeadFormValues, type LeadRecord } from "../schemas/lead.schema";
import { LEAD_SOURCE_OPTIONS, leadFormDefaults } from "../constants/leadFormDefaults";
import { useCreateLead, useUpdateLead } from "../hooks/useLeads";
import { LeadIconManagerModal } from "./LeadIconManagerModal";
import { LeadTagManagerModal, type CrmTagItem } from "./LeadTagManagerModal";

export function LeadForm({
  visible,
  mode,
  record,
  onClose,
}: {
  visible: boolean;
  mode: OperationMode;
  record: LeadRecord | null;
  onClose: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const activeBranchId = useTenantStore((s) => s.activeBranchId);
  const activeSubBranchId = useTenantStore((s) => s.activeSubBranchId);
  const clientPerm = useModulePermission("CLIENTS");
  const [iconModalOpen, setIconModalOpen] = useState(false);
  const [tagModalOpen, setTagModalOpen] = useState(false);
  const createMut = useCreateLead();
  const { lookup: lookupGstin, loading: gstLoading } = useGstinLookup();
  const updateMut = useUpdateLead();

  const isAdd = mode === "Add";
  const isReadOnly = mode === "View";
  const isSubmitting = createMut.isPending || updateMut.isPending;

  const { data: branches = [] } = useQuery({
    queryKey: ["topbar-branches"],
    enabled: visible,
    queryFn: async () => (await apiClient.get<Array<{ id: string; name: string; branchCode: string; subBranches?: Array<{ id: string; name: string; subBranchCode: string }> }>>("/api/org/branches")).data,
  });
  const { data: users = [] } = useQuery({
    queryKey: ["rbac-users"],
    enabled: visible,
    queryFn: async () => (await apiClient.get<Array<{ id: string; fullName: string; email: string }>>("/api/rbac/users", { all: "true" })).data,
  });
  const { data: existingClients = [] } = useQuery({
    queryKey: ["erp-clients", "all"],
    enabled: visible && clientPerm.canView,
    queryFn: async () => (await apiClient.get<Array<{ id: string; clientCode: string; companyName: string; primaryContact: string; phone: string; whatsappPhone?: string | null; email?: string | null; gstin?: string | null; billingAddress?: string | null; city?: string | null; district?: string | null; state?: string | null; pincode?: string | null }>>("/api/crm/clients", { all: "true" })).data,
  });
  const { data: categories = [] } = useQuery({
    queryKey: ["service-cats"],
    enabled: visible,
    queryFn: async () => (await apiClient.get<Array<{ id: string; name: string }>>("/api/services/categories", { all: "true" })).data,
  });
  const { data: allTags = [] } = useQuery({
    queryKey: ["crm-tags"],
    enabled: visible,
    queryFn: async () => (await apiClient.get<CrmTagItem[]>("/api/crm/tags")).data,
  });

  const { control, register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema),
    defaultValues: leadFormDefaults,
  });

  const isReferred = watch("isReferred");

  useEffect(() => {
    if (!visible) return;
    if (isAdd || !record) {
      reset({ ...leadFormDefaults, branchId: activeBranchId || branches[0]?.id || "", subBranchId: activeSubBranchId || "" });
      return;
    }
    reset({
      branchId: record.branchId,
      subBranchId: record.subBranchId ?? "",
      entityType: record.entityType,
      businessName: record.businessName,
      businessVertical: record.businessVertical ?? "",
      primaryContact: record.primaryContact,
      phone: record.phone,
      secondaryPhone: record.secondaryPhone ?? "",
      whatsappPhone: record.whatsappPhone ?? "",
      email: record.email ?? "",
      gstin: record.gstin ?? "",
      pincode: record.pincode ?? "",
      postOffice: record.postOffice ?? "",
      policeStation: record.policeStation ?? "",
      city: record.city ?? "",
      district: record.district ?? "",
      state: record.state ?? "West Bengal",
      address: record.address ?? "",
      source: record.source ?? "",
      interestedCatId: record.interestedCatId ?? "",
      estimatedBudget: record.estimatedBudget !== null ? Number(record.estimatedBudget) : undefined,
      telecallerId: record.telecallerId ?? "",
      ownerId: record.ownerId ?? "",
      assignedToId: record.assignedToId ?? "",
      isReferred: record.isReferred,
      referredByUserId: record.referredByUserId ?? "",
      referrerName: record.referrerName ?? "",
      reminderDate: record.reminderDate ? String(record.reminderDate).slice(0, 10) : "",
      reminderTime: formatTime12Hr(record.reminderTime),
      reminderNotes: record.reminderNotes ?? "",
      isExistingCustomer: Boolean(record.isExistingCustomer),
      existingClientId: record.existingClientId ?? "",
      tagIds: (record.tags ?? []).map((t) => t.tag.id),
    });
  }, [visible, isAdd, record, activeBranchId, branches, reset]);

  useKeyboardShortcuts(
    { [SHORTCUTS.SAVE]: () => !isReadOnly && formRef.current?.requestSubmit(), [SHORTCUTS.EXIT]: onClose },
    visible
  );

  const onSubmit = async (values: LeadFormValues) => {
    try {
      if (isAdd) {
        await createMut.mutateAsync(values);
        toast.success("Lead created");
      } else if (record) {
        await updateMut.mutateAsync({ id: record.id, values });
        toast.success("Lead updated");
      }
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    }
  };

  const branchOptions = branches.map((b) => ({ value: b.id, label: b.name, badge: b.branchCode }));
  const userOptions = toStaffDropdownOptions(users);
  const catOptions = categories.map((c) => ({ value: c.id, label: c.name }));

  return (
    <AppPopup
      visible={visible}
      onClose={onClose}
      title={`${mode} Lead`}
      subtitle="Includes India Post pincode auto-fill, 3-tier ownership & follow-up reminder."
      size="xl"
      footer={
        <>
          {!isReadOnly && (
            <Button onClick={() => formRef.current?.requestSubmit()} isLoading={isSubmitting}>
              {isAdd ? "Create Lead" : "Save Changes"}
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>Close</Button>
        </>
      }
    >
      <form ref={formRef} onSubmit={handleSubmit(onSubmit)} className="relative space-y-4">
        <LoadOverlay visible={isSubmitting} />

        {!isReadOnly && <DuplicateWarningBanner phone={watch("phone")} gstin={watch("gstin")} email={watch("email")} excludeId={record?.id} />}
        <div className="p-3 rounded-xl border border-border bg-muted/25 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-foreground">Lead Type</span>
            <div className="inline-flex rounded-sm border border-border bg-surface p-0.5">
              <button
                type="button"
                disabled={isReadOnly}
                onClick={() => {
                  setValue("isExistingCustomer", false, { shouldDirty: true });
                  setValue("existingClientId", "", { shouldDirty: true });
                  if (watch("source") === "Previous Client" || watch("source") === "Existing Customer") {
                    setValue("source", "", { shouldDirty: true });
                  }
                }}
                className={`px-3 py-1 rounded-sm text-xs font-bold transition-colors cursor-pointer ${!watch("isExistingCustomer") ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}
              >
                New Lead
              </button>
              {(clientPerm.canView || Boolean(record?.isExistingCustomer)) && (
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => {
                    setValue("isExistingCustomer", true, { shouldDirty: true });
                    setValue("source", "Previous Client", { shouldDirty: true });
                  }}
                  className={`px-3 py-1 rounded-sm text-xs font-bold transition-colors cursor-pointer ${watch("isExistingCustomer") ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}
                >
                  Choose Previous Client
                </button>
              )}
            </div>
          </div>
          {watch("isExistingCustomer") && clientPerm.canView && (
            <div className="max-w-lg">
              <Label>Choose Previous Client (Search &amp; Select to Auto-Fill)</Label>
              <FormSearchableSelect
                name="existingClientId" control={control} isDisabled={isReadOnly}
                options={existingClients.map((c) => ({ value: c.id, label: c.companyName, badge: c.clientCode, subtitle: c.phone }))}
                placeholder="Search previous client by name, code, or phone..."
                onOptionSelect={(opt) => {
                  const found = existingClients.find((c) => c.id === opt?.value);
                  if (!found) return;
                  setValue("businessName", found.companyName); setValue("primaryContact", found.primaryContact); setValue("phone", found.phone);
                  if (found.whatsappPhone) setValue("whatsappPhone", found.whatsappPhone);
                  if (found.email) setValue("email", found.email);
                  if (found.gstin) setValue("gstin", found.gstin);
                  if (found.billingAddress) setValue("address", found.billingAddress);
                  if (found.city) setValue("city", found.city);
                  if (found.district) setValue("district", found.district);
                  if (found.state) setValue("state", found.state);
                  if (found.pincode) setValue("pincode", found.pincode);
                  setValue("source", "Previous Client");
                }}
              />
            </div>
          )}
        </div>
        <SectionHeading title="Business & Contact Details" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <Label required>Branch</Label>
            <FormSearchableSelect name="branchId" control={control} options={branchOptions} isDisabled={isReadOnly} placeholder="Select branch..." />
          </div>
          <div>
            <Label>Sub-Branch (Optional)</Label>
            <FormSearchableSelect
              name="subBranchId"
              control={control}
              isDisabled={isReadOnly}
              options={(branches.find((b) => b.id === watch("branchId"))?.subBranches ?? []).map((sb) => ({ value: sb.id, label: sb.name, badge: sb.subBranchCode }))}
              placeholder="Entire branch..."
            />
          </div>
          <div className="sm:col-span-2">
            <Label required>Business / Prospect Name</Label>
            <Input {...register("businessName")} disabled={isReadOnly} placeholder="Shree Laxmi Jewellers" />
            {errors.businessName && <p className="text-[11px] text-danger mt-0.5">{errors.businessName.message}</p>}
          </div>
          <div>
            <Label>Vertical / Industry</Label>
            <Input {...register("businessVertical")} disabled={isReadOnly} placeholder="Jewellery / EV / Clinic" />
          </div>
          <div>
            <Label>Contact Person</Label>
            <Input {...register("primaryContact")} disabled={isReadOnly} placeholder="Ramesh Saha" />
          </div>
          <div>
            <Label required>Phone</Label>
            <Input {...register("phone")} disabled={isReadOnly} placeholder="+919830012345" />
          </div>
          <div>
            <Label>Secondary Contact Number</Label>
            <Input {...register("secondaryPhone")} disabled={isReadOnly} placeholder="Alternate / Landline No." />
          </div>
          <div>
            <Label>WhatsApp Phone</Label>
            <Input {...register("whatsappPhone")} disabled={isReadOnly} placeholder="919830012345" />
          </div>
          <div>
            <Label>Email (Needed for WON OTP)</Label>
            <Input type="email" {...register("email")} disabled={isReadOnly} placeholder="owner@business.com" />
          </div>
          <div>
            <Label>Lead Source</Label>
            <FormSearchableSelect name="source" control={control} options={LEAD_SOURCE_OPTIONS} isDisabled={isReadOnly} placeholder="Select source..." />
          </div>
          <div>
            <Label>Interested Service Category</Label>
            <FormSearchableSelect name="interestedCatId" control={control} options={catOptions} isDisabled={isReadOnly} placeholder="Search service..." />
          </div>
          <div>
            <Label>Estimated Budget (₹)</Label>
            <Input type="number" {...register("estimatedBudget", { valueAsNumber: true })} disabled={isReadOnly} placeholder="45000" />
          </div>
          <div>
            <Label>GSTIN (Optional — Auto-Fill)</Label>
            <div className="flex gap-1.5">
              <Input
                {...register("gstin")}
                disabled={isReadOnly}
                maxLength={15}
                placeholder="19ABCDE1234F1Z5"
                className="uppercase font-mono"
                onBlur={async () => {
                  const val = String(watch("gstin") || "").trim().toUpperCase();
                  if (isReadOnly || val.length !== 15) return;
                  setValue("gstin", val);
                  const res = await lookupGstin(val);
                  if (!res) return;
                  if (res.tradeName && !watch("businessName")) setValue("businessName", res.tradeName);
                  if (res.entityType) setValue("entityType", res.entityType);
                  if (res.address && !watch("address")) setValue("address", res.address);
                  if (res.pincode) setValue("pincode", res.pincode);
                  if (res.city) setValue("city", res.city);
                  if (res.district) setValue("district", res.district);
                  if (res.state) setValue("state", res.state);
                  toast.success(res.source.startsWith("LIVE_") ? `GSTIN Verified — Auto-filled ${res.tradeName}!` : `GSTIN parsed: ${res.state} (${res.constitutionOfBusiness})`);
                }}
              />
              {!isReadOnly && (
                <Button
                  variant="secondary"
                  size="icon"
                  title="Lookup GSTIN details"
                  disabled={gstLoading || String(watch("gstin") || "").trim().length !== 15}
                  onClick={async () => {
                    const val = String(watch("gstin") || "").trim().toUpperCase();
                    const res = await lookupGstin(val);
                    if (!res) return toast.error("Invalid GSTIN");
                    if (res.tradeName && !watch("businessName")) setValue("businessName", res.tradeName);
                    if (res.entityType) setValue("entityType", res.entityType);
                    if (res.address && !watch("address")) setValue("address", res.address);
                    if (res.pincode) setValue("pincode", res.pincode);
                    if (res.city) setValue("city", res.city);
                    if (res.district) setValue("district", res.district);
                    if (res.state) setValue("state", res.state);
                    toast.success(res.source.startsWith("LIVE_") ? `GSTIN Verified — ${res.tradeName}` : `GSTIN validated (${res.constitutionOfBusiness})`);
                    if (res.liveLookupHint) toast.info(res.liveLookupHint);
                  }}
                >
                  {gstLoading ? <Loader2 size={13} className="animate-spin text-primary" /> : <Search size={13} />}
                </Button>
              )}
            </div>
          </div>
        </div>

        <SectionHeading title="3-Tier Ownership & Follow-Up Schedule" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <Label>Telecaller</Label>
            <FormSearchableSelect name="telecallerId" control={control} options={userOptions} isDisabled={isReadOnly} placeholder="Search telecaller..." />
          </div>
          <div>
            <Label>Lead Owner</Label>
            <FormSearchableSelect name="ownerId" control={control} options={userOptions} isDisabled={isReadOnly} placeholder="Search owner..." />
          </div>
          <div>
            <Label>Assigned Executive</Label>
            <FormSearchableSelect name="assignedToId" control={control} options={userOptions} isDisabled={isReadOnly} placeholder="Search assignee..." />
          </div>
          <div>
            <Label>Follow-Up Reminder Date</Label>
            <Input type="date" {...register("reminderDate")} disabled={isReadOnly} />
            {!isReadOnly && (
              <div className="flex flex-wrap gap-1 mt-1">
                {[0, 2, 5, 7].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => {
                      const d = new Date();
                      d.setDate(d.getDate() + days);
                      setValue("reminderDate", d.toISOString().slice(0, 10), { shouldDirty: true });
                    }}
                    className="px-1.5 py-0.5 rounded-sm border border-border bg-muted/60 hover:bg-primary/10 hover:border-primary text-[10px] font-semibold text-foreground cursor-pointer"
                  >
                    {days === 0 ? "Today" : `+${days} Days`}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <Label>Follow-Up Time (12-Hr AM/PM)</Label>
            <Time12HrInput
              value={watch("reminderTime")}
              onChange={(val) => setValue("reminderTime", val, { shouldDirty: true })}
              disabled={isReadOnly}
            />
          </div>
          <div>
            <Label>Reminder Notes</Label>
            <Input {...register("reminderNotes")} disabled={isReadOnly} placeholder="Call for demo confirmation" />
          </div>
        </div>

        <SectionHeading title="Location & Address (India Post API Auto-Fill)" />
        <IndianAddressFields
          register={register}
          control={control}
          setValue={setValue}
          watch={watch}
          errors={errors}
          addressFieldName="address"
          hasStateCodeField={false}
          isReadOnly={isReadOnly}
        />

        <div className="pt-1 space-y-2">
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input type="checkbox" {...register("isReferred")} disabled={isReadOnly} className="accent-primary" />
            <span>Referred Lead</span>
          </label>
          {isReferred && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Referred By User / Partner</Label>
                <FormSearchableSelect name="referredByUserId" control={control} options={userOptions} isDisabled={isReadOnly} placeholder="Search user..." />
              </div>
              <div>
                <Label>Or External Referrer Name</Label>
                <Input {...register("referrerName")} disabled={isReadOnly} />
              </div>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-border/70 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(watch("tagIds") ?? []).length > 0 ? (
              (watch("tagIds") ?? []).map((tid) => {
                const t = allTags.find((x) => x.id === tid);
                if (!t) return null;
                return (
                  <span
                    key={t.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border text-[10.5px] font-bold"
                    style={{ borderColor: t.colorHex, color: t.colorHex }}
                  >
                    <Tag size={10} /> {t.name}
                    {!isReadOnly && (
                      <button
                        type="button"
                        title={`Remove ${t.name}`}
                        onClick={() => {
                          const cur = watch("tagIds") ?? [];
                          setValue("tagIds", cur.filter((id) => id !== t.id), { shouldDirty: true });
                        }}
                        className="ml-0.5 hover:opacity-70 cursor-pointer"
                      >
                        <X size={10} />
                      </button>
                    )}
                  </span>
                );
              })
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Customize lead icons or attach custom colored tags.
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setTagModalOpen(true)}>
              <Tag size={13} /> Custom Tags &amp; Colors
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => setIconModalOpen(true)}>
              <Sparkles size={13} /> Icon Guide &amp; Customize
            </Button>
          </div>
        </div>
      </form>
      <LeadIconManagerModal visible={iconModalOpen} onClose={() => setIconModalOpen(false)} />
      <LeadTagManagerModal
        visible={tagModalOpen}
        onClose={() => setTagModalOpen(false)}
        selectedTagIds={watch("tagIds") ?? []}
        isReadOnly={isReadOnly}
        onToggleTag={(tagId) => {
          const cur = watch("tagIds") ?? [];
          const next = cur.includes(tagId) ? cur.filter((id) => id !== tagId) : [...cur, tagId];
          setValue("tagIds", next, { shouldDirty: true });
        }}
      />
    </AppPopup>
  );
}
