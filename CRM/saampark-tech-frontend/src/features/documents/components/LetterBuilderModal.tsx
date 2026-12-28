"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, FileText, Mail, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { apiClient, resolveUploadUrl } from "@/common/utility/apiClient";
import { formatDateDMY } from "@/common/utility/dateFormat";
import { AppPopup } from "@/common/components/AppPopup";
import { SearchableSelect } from "@/common/components/SearchableSelect";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import { Textarea } from "@/common/components/ui/textarea";
import { useTenantStore } from "@/store/useTenantStore";

export interface LetterUserCandidate {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  roleName?: string | null;
  employeeProfile?: {
    id: string;
    employeeCode: string;
    joiningDate?: string | null;
    department?: { name: string } | null;
    designation?: { title: string } | null;
  } | null;
}

export interface LetterClientCandidate {
  id: string;
  companyName: string;
  clientCode: string;
  primaryContact?: string | null;
  email?: string | null;
  phone?: string | null;
}

const LETTER_TYPES = [
  { value: "OFFER_LETTER", label: "Offer Letter" },
  { value: "APPOINTMENT_LETTER", label: "Appointment Letter" },
  { value: "EXPERIENCE_LETTER", label: "Experience Certificate / Letter" },
  { value: "RELIEVING_LETTER", label: "Relieving Letter" },
  { value: "NOC_LETTER", label: "No Objection Certificate (NOC)" },
  { value: "INTERNSHIP_LETTER", label: "Internship Offer / Completion" },
  { value: "APPRECIATION_LETTER", label: "Appreciation & Recognition" },
  { value: "WARNING_LETTER", label: "Show Cause / Warning Notice" },
  { value: "CUSTOM", label: "Custom Official Letter" },
];

function buildLetterTemplate(
  letterType: string,
  info: {
    name: string;
    designation: string;
    department: string;
    empCode: string;
    joiningDate: string;
    companyName: string;
    today: string;
  }
): { subject: string; body: string } {
  const n = info.name || "[Recipient Name]";
  const desig = info.designation || "[Designation]";
  const dept = info.department || "[Department]";
  const code = info.empCode ? ` (${info.empCode})` : "";
  const join = info.joiningDate || info.today;
  const co = info.companyName || "Saampark Technology And Research Private Limited";

  switch (letterType) {
    case "OFFER_LETTER":
      return {
        subject: `Offer of Employment — ${desig} at ${co}`,
        body: `Dear ${n},\n\nWe are pleased to offer you the position of ${desig} in the ${dept} department at ${co}.\n\nYour tentative date of joining is ${join}. Detailed compensation, role responsibilities, and standard company policies will be shared upon onboarding.\n\nPlease sign and return a copy of this offer letter as confirmation of your acceptance.\n\nWe look forward to welcoming you to our team!`,
      };
    case "APPOINTMENT_LETTER":
      return {
        subject: `Official Appointment Letter — ${desig}${code}`,
        body: `Dear ${n},\n\nFurther to your acceptance of our offer, we are delighted to formally appoint you as ${desig} in the ${dept} department at ${co}, effective from ${join}.\n\nYour Employee Reference Code is ${info.empCode || "Assigned upon HR sync"}. You will be governed by the company's standard code of conduct, confidentiality, and service terms.\n\nWishing you a successful and rewarding journey with us.`,
      };
    case "EXPERIENCE_LETTER":
      return {
        subject: `Experience & Service Certificate — ${n}${code}`,
        body: `TO WHOMSOEVER IT MAY CONCERN\n\nThis is to certify that ${n}${code} was associated with ${co} as ${desig} in the ${dept} department from ${join} to ${info.today}.\n\nDuring their tenure with us, we found them sincere, hardworking, and professionally competent in discharging their assigned responsibilities.\n\nWe wish them all the very best in their future endeavors.`,
      };
    case "RELIEVING_LETTER":
      return {
        subject: `Relieving & Full-and-Final Clearance Letter — ${n}${code}`,
        body: `Dear ${n},\n\nThis is with reference to your resignation. We hereby accept your resignation and relieve you from your duties as ${desig} (${dept}) at ${co} with effect from the close of business hours on ${info.today}.\n\nWe confirm that all handover formalities and clearance dues have been completed. We thank you for your contributions and wish you success ahead.`,
      };
    case "NOC_LETTER":
      return {
        subject: `No Objection Certificate (NOC) — ${n}${code}`,
        body: `TO WHOMSOEVER IT MAY CONCERN\n\nThis is to certify that ${co} has no objection to ${n}${code}, currently serving as ${desig} in the ${dept} department, applying for or participating in the requested external/academic/official purpose.\n\nThis certificate is issued upon the request of the individual without any financial or legal liability on the organization.`,
      };
    case "INTERNSHIP_LETTER":
      return {
        subject: `Internship Offer & Engagement Letter — ${n} (${dept})`,
        body: `Dear ${n},\n\nWe are pleased to invite you to join ${co} as an Intern in the ${dept} team starting from ${join}.\n\nDuring this internship, you will work closely with our ${desig} mentors on live projects and operational deliverables. Upon successful completion, an official completion certificate will be awarded.\n\nWelcome aboard!`,
      };
    case "APPRECIATION_LETTER":
      return {
        subject: `Letter of Appreciation & Outstanding Performance — ${n}`,
        body: `Dear ${n},\n\nWe extend our sincere appreciation for your exemplary dedication, ownership, and high-quality performance as ${desig} (${dept}) at ${co}.\n\nYour consistent efforts have contributed significantly to our team's milestones and client satisfaction. Keep up the great work!`,
      };
    case "WARNING_LETTER":
      return {
        subject: `Official Show Cause / Disciplinary Notice — ${n}${code}`,
        body: `Dear ${n},\n\nIt has been observed that certain operational guidelines and attendance/delivery expectations regarding your role as ${desig} (${dept}) have not been adhered to.\n\nYou are hereby advised to treat this as a formal notice and submit your written explanation within 48 hours of receipt. Immediate improvement in adherence to company policy is expected.`,
      };
    default:
      return {
        subject: `Official Communication — ${n}`,
        body: `Dear ${n},\n\nThis is an official communication from ${co} dated ${info.today}.\n\nPlease feel free to reach out to HR / Management for any clarification.`,
      };
  }
}

export function LetterBuilderModal({
  visible,
  onClose,
  users,
  clients,
  branchId,
  onIssued,
}: {
  visible: boolean;
  onClose: () => void;
  users: LetterUserCandidate[];
  clients: LetterClientCandidate[];
  branchId: string;
  onIssued: (letterId: string) => void;
}) {
  const qc = useQueryClient();
  const company = useTenantStore((s) => s.company);

  const { data: profiles = [] } = useQuery({
    queryKey: ["org-billing-profiles"],
    enabled: visible,
    queryFn: async () =>
      (
        await apiClient.get<
          Array<{
            billingEntityName?: string | null;
            cin?: string | null;
            gstin?: string | null;
            addressLine?: string | null;
            supportPhone?: string | null;
            supportEmail?: string | null;
            websiteUrl?: string | null;
            invoiceLogoUrl?: string | null;
            authorizedSignatory?: string | null;
            authorizedSignatoryTitle?: string | null;
            isDefault?: boolean;
          }>
        >("/api/org/billing-profiles")
      ).data,
  });
  const brand = profiles.find((p) => p.isDefault) || profiles[0];
  const companyName = brand?.billingEntityName || company?.name || "Saampark Technology And Research Private Limited";
  const brandLogo = brand?.invoiceLogoUrl ? resolveUploadUrl(brand.invoiceLogoUrl) : company?.logoUrl ? resolveUploadUrl(company.logoUrl) : "/saampark-logo.png";

  const [letterType, setLetterType] = useState("OFFER_LETTER");
  const [recipientType, setRecipientType] = useState<"EMPLOYEE" | "CLIENT">("EMPLOYEE");
  const [selectedId, setSelectedId] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [designation, setDesignation] = useState("");
  const [department, setDepartment] = useState("");
  const [empCode, setEmpCode] = useState("");
  const [joiningDate, setJoiningDate] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [bodyText, setBodyText] = useState("");

  const todayStr = formatDateDMY(new Date());

  const applyTemplate = (
    nextType: string,
    overrides?: { name?: string; desig?: string; dept?: string; code?: string; join?: string }
  ) => {
    const tpl = buildLetterTemplate(nextType, {
      name: overrides?.name ?? recipientName,
      designation: overrides?.desig ?? designation,
      department: overrides?.dept ?? department,
      empCode: overrides?.code ?? empCode,
      joiningDate: overrides?.join ?? joiningDate,
      companyName,
      today: todayStr,
    });
    setSubject(tpl.subject);
    setBodyText(tpl.body);
  };

  useEffect(() => {
    if (!visible) return;
    setLetterType("OFFER_LETTER");
    setRecipientType("EMPLOYEE");
    setSelectedId("");
    setRecipientName("");
    setDesignation("");
    setDepartment("");
    setEmpCode("");
    setJoiningDate("");
    setRecipientEmail("");
    setRecipientPhone("");
    const tpl = buildLetterTemplate("OFFER_LETTER", {
      name: "",
      designation: "",
      department: "",
      empCode: "",
      joiningDate: "",
      companyName,
      today: todayStr,
    });
    setSubject(tpl.subject);
    setBodyText(tpl.body);
  }, [visible, companyName, todayStr]);

  const handleSelectRecipient = (id: string) => {
    setSelectedId(id);
    if (!id) return;
    if (recipientType === "EMPLOYEE") {
      const u = users.find((x) => x.id === id);
      if (u) {
        const desig = u.employeeProfile?.designation?.title || u.roleName || "Team Member";
        const dept = u.employeeProfile?.department?.name || "Operations";
        const code = u.employeeProfile?.employeeCode || "";
        const join = u.employeeProfile?.joiningDate ? formatDateDMY(u.employeeProfile.joiningDate) : todayStr;
        setRecipientName(u.fullName);
        setDesignation(desig);
        setDepartment(dept);
        setEmpCode(code);
        setJoiningDate(join);
        setRecipientEmail(u.email || "");
        setRecipientPhone(u.phone || "");
        applyTemplate(letterType, { name: u.fullName, desig, dept, code, join });
      }
    } else {
      const c = clients.find((x) => x.id === id);
      if (c) {
        const name = c.primaryContact ? `${c.primaryContact} (${c.companyName})` : c.companyName;
        setRecipientName(name);
        setDesignation("Client / Partner");
        setDepartment(c.companyName);
        setEmpCode(c.clientCode);
        setJoiningDate(todayStr);
        setRecipientEmail(c.email || "");
        setRecipientPhone(c.phone || "");
        applyTemplate(letterType, { name, desig: "Client / Partner", dept: c.companyName, code: c.clientCode, join: todayStr });
      }
    }
  };

  const bodyHtml = useMemo(
    () =>
      bodyText
        .split(/\n{2,}/)
        .map((p) => `<p>${p.trim().replace(/\n/g, "<br/>")}</p>`)
        .join(""),
    [bodyText]
  );

  const issueMut = useMutation({
    mutationFn: async () =>
      apiClient.post<{ id: string }>("/api/documents/letters", {
        branchId,
        letterType,
        recipientType,
        recipientId: selectedId || "00000000-0000-0000-0000-000000000000",
        recipientName: recipientName.trim(),
        subject: subject.trim(),
        bodyHtml,
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["doc-letters"] });
      toast.success("Official letter issued & notified via Email / WhatsApp!");
      onIssued(res.data.id);
      onClose();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to issue letter"),
  });

  return (
    <AppPopup
      visible={visible}
      onClose={onClose}
      title="Official Letter Builder & Live Preview"
      subtitle="Select a user or client to auto-fill basic details & pre-typed professional letter content, preview live, and issue."
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="text-[11px] text-muted-foreground inline-flex items-center gap-1.5">
            <Mail size={12} className="text-primary" /> Auto-notifies recipient via Email &amp; WhatsApp with QR verify link
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button
              onClick={() => issueMut.mutate()}
              isLoading={issueMut.isPending}
              disabled={!branchId || recipientName.trim().length < 2 || subject.trim().length < 3 || bodyText.trim().length < 10}
            >
              <FileText size={13} /> Issue &amp; Open Printable Letter
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        {/* Left: Controls & Editor */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <Label required>Letter Type</Label>
              <SearchableSelect
                isClearable={false}
                value={letterType}
                onChange={(val) => {
                  setLetterType(val);
                  applyTemplate(val);
                }}
                options={LETTER_TYPES}
              />
            </div>
            <div>
              <Label required>Recipient Category</Label>
              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                {(["EMPLOYEE", "CLIENT"] as const).map((rt) => (
                  <button
                    key={rt}
                    type="button"
                    onClick={() => { setRecipientType(rt); setSelectedId(""); }}
                    className={`h-9 rounded-sm border text-xs font-bold cursor-pointer ${
                      recipientType === rt ? "bg-primary text-white border-primary" : "bg-surface text-muted-foreground border-border"
                    }`}
                  >
                    {rt === "EMPLOYEE" ? "Team / User" : "Client"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <Label>Select {recipientType === "EMPLOYEE" ? "Team Member / User" : "Client"} (Auto-fills Details)</Label>
            <SearchableSelect
              value={selectedId}
              onChange={handleSelectRecipient}
              placeholder={recipientType === "EMPLOYEE" ? "Search team member..." : "Search client..."}
              options={
                recipientType === "EMPLOYEE"
                  ? users.map((u) => ({
                      value: u.id,
                      label: u.fullName,
                      badge: u.employeeProfile?.designation?.title || u.roleName || "Staff",
                      subtitle: `${u.employeeProfile?.employeeCode ? `${u.employeeProfile.employeeCode} • ` : ""}${u.email}`,
                    }))
                  : clients.map((c) => ({
                      value: c.id,
                      label: c.companyName,
                      badge: c.clientCode,
                      subtitle: c.primaryContact || c.email || c.phone || undefined,
                    }))
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div><Label required>Recipient Name</Label><Input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="Full Name" /></div>
            <div><Label>Designation / Role</Label><Input value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="e.g. Developer" /></div>
            <div><Label>Department</Label><Input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="e.g. Tech" /></div>
          </div>

          {(recipientEmail || recipientPhone) && (
            <div className="flex flex-wrap gap-2 text-[11px] bg-muted/40 border border-border rounded-sm px-2.5 py-1.5">
              {recipientEmail && <span><b>Email:</b> {recipientEmail}</span>}
              {recipientPhone && <span><b>WhatsApp/Phone:</b> {recipientPhone}</span>}
              {empCode && <span><b>Code:</b> {empCode}</span>}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <Label required>Subject</Label>
            <button
              type="button"
              onClick={() => applyTemplate(letterType)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer"
            >
              <Sparkles size={11} /> Re-apply Template
            </button>
          </div>
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Official Letter Subject..." />

          <div>
            <Label required>Letter Body (Editable)</Label>
            <Textarea
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              rows={9}
              className="font-sans text-xs leading-relaxed"
              placeholder="Write or edit letter content..."
            />
          </div>
        </div>

        {/* Right: Live A4 Preview */}
        <div className="rounded-sm border border-border bg-slate-100 dark:bg-slate-900/50 p-3 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground inline-flex items-center gap-1.5">
              <Eye size={12} className="text-primary" /> Live Letterhead Preview
            </span>
            <Badge tone="blue">{letterType.replaceAll("_", " ")}</Badge>
          </div>
          <div className="bg-white text-slate-900 border border-slate-300 rounded-sm shadow-sm overflow-hidden flex-1 flex flex-col justify-between text-[11px] leading-relaxed">
            <div>
              <div className="h-1.5 bg-gradient-to-r from-[#07172E] via-blue-700 to-emerald-500" />
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between border-b border-slate-200 pb-2 gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded border border-slate-200 p-0.5 flex items-center justify-center bg-white shrink-0">
                      <img src={brandLogo} alt="Logo" className="max-h-full max-w-full object-contain" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-[#0f2347] uppercase leading-tight">{companyName}</p>
                      <p className="text-[8.5px] font-bold tracking-widest uppercase">
                        <span className="text-orange-500">INNOVATE</span> • <span className="text-sky-600">DEVELOP</span> • <span className="text-emerald-600">GROW</span>
                      </p>
                      {(brand?.cin || brand?.gstin) && (
                        <p className="text-[8.5px] text-slate-600">
                          {[brand?.cin ? `CIN: ${brand.cin}` : null, brand?.gstin ? `GSTIN: ${brand.gstin}` : null].filter(Boolean).join(" | ")}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="bg-[#0B1B36] text-white rounded px-2.5 py-1 text-right shrink-0">
                    <p className="text-[8px] font-bold text-emerald-300 uppercase">{letterType.replaceAll("_", " ")}</p>
                    <p className="text-[9px] font-mono">Date: {todayStr}</p>
                  </div>
                </div>
                {(brand?.addressLine || brand?.supportPhone || brand?.supportEmail || brand?.websiteUrl) && (
                  <div className="border-b-2 border-[#0f2347] pb-1.5 flex flex-wrap justify-between gap-2 text-[8.5px] text-slate-600">
                    {brand?.addressLine && <span><b>Office:</b> {brand.addressLine}</span>}
                    {brand?.supportPhone && <span><b>Tel:</b> {brand.supportPhone}</span>}
                    {brand?.supportEmail && <span><b>Email:</b> {brand.supportEmail}</span>}
                    {brand?.websiteUrl && <span><b>Web:</b> {brand.websiteUrl}</span>}
                  </div>
                )}

                <div className="bg-slate-50 border border-slate-200 border-l-4 border-l-blue-600 rounded-sm px-2.5 py-1.5">
                  <span className="text-[8px] font-bold uppercase text-slate-500 block">Addressed To</span>
                  <span className="font-extrabold text-[#0f2347] text-xs">{recipientName || "[Recipient Name]"}</span>
                  {(designation || department) && (
                    <span className="text-[10px] text-slate-600 block">{[designation, department].filter(Boolean).join(" • ")}</span>
                  )}
                </div>

                <div className="bg-indigo-50/70 border-l-4 border-l-[#0f2347] px-2.5 py-1.5 font-extrabold text-[#0f2347]">
                  Subject: {subject || "[Subject]"}
                </div>

                <div className="space-y-2 text-slate-800 whitespace-pre-line min-h-[160px]">
                  {bodyText || "Letter content preview..."}
                </div>
              </div>
            </div>
            <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-[9.5px] text-slate-600">
              <div>
                <p className="font-bold text-[#0f2347]">Authorized Signatory</p>
                <p>{companyName}</p>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[8.5px]">QR Verified</span>
            </div>
          </div>
        </div>
      </div>
    </AppPopup>
  );
}
