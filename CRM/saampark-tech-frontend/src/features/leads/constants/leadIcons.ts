"use client";

import { useCallback, useEffect, useState, type ComponentType } from "react";
import {
  Award,
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Compass,
  Crown,
  FileCheck2,
  FileText,
  Flame,
  Globe,
  Handshake,
  History,
  Lock,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Navigation,
  PhoneCall,
  Repeat,
  Search,
  Share2,
  Sparkles,
  Star,
  Store,
  Target,
  Trophy,
  Unlock,
  UserCheck,
  Users,
  XCircle,
  Zap,
} from "lucide-react";

export type LeadIconCategory = "stage" | "source" | "highlight";

export interface IconChoice {
  key: string;
  label: string;
  icon: ComponentType<{ size?: number; className?: string }>;
}

export const ICON_CHOICES: IconChoice[] = [
  { key: "sparkles", label: "Sparkles", icon: Sparkles },
  { key: "phone-call", label: "Phone Call", icon: PhoneCall },
  { key: "check-circle", label: "Check Circle", icon: CheckCircle2 },
  { key: "message-square", label: "Discussion", icon: MessageSquare },
  { key: "file-text", label: "Proposal / Doc", icon: FileText },
  { key: "handshake", label: "Handshake", icon: Handshake },
  { key: "store", label: "Store", icon: Store },
  { key: "building", label: "Office / Building", icon: Building2 },
  { key: "trophy", label: "Trophy", icon: Trophy },
  { key: "x-circle", label: "Closed / Lost", icon: XCircle },
  { key: "repeat", label: "Repeat", icon: Repeat },
  { key: "history", label: "History", icon: History },
  { key: "share", label: "Social Share", icon: Share2 },
  { key: "megaphone", label: "Ads / Campaign", icon: Megaphone },
  { key: "search", label: "Google / Search", icon: Search },
  { key: "globe", label: "Website / Globe", icon: Globe },
  { key: "whatsapp", label: "WhatsApp / Chat", icon: MessageCircle },
  { key: "navigation", label: "Field Visit", icon: Navigation },
  { key: "users", label: "Referral / Users", icon: Users },
  { key: "user-check", label: "Verified Client", icon: UserCheck },
  { key: "badge-check", label: "Converted", icon: BadgeCheck },
  { key: "lock", label: "Lock", icon: Lock },
  { key: "unlock", label: "Unlock", icon: Unlock },
  { key: "flame", label: "Hot / Priority", icon: Flame },
  { key: "star", label: "Star", icon: Star },
  { key: "crown", label: "VIP / Crown", icon: Crown },
  { key: "target", label: "Target", icon: Target },
  { key: "zap", label: "Fast / Zap", icon: Zap },
  { key: "briefcase", label: "Project / Work", icon: Briefcase },
  { key: "calendar-check", label: "Scheduled", icon: CalendarCheck },
  { key: "file-check", label: "Approved Doc", icon: FileCheck2 },
  { key: "award", label: "Award", icon: Award },
  { key: "compass", label: "Direct / Compass", icon: Compass },
];

export const ICON_BY_KEY: Record<string, ComponentType<{ size?: number; className?: string }>> = Object.fromEntries(
  ICON_CHOICES.map((c) => [c.key, c.icon])
);

export interface LeadIconMetaItem {
  key: string;
  label: string;
  defaultIconKey: string;
  cls: string;
  description: string;
}

export const STAGE_ICON_DEFS: LeadIconMetaItem[] = [
  { key: "NEW", label: "New", defaultIconKey: "sparkles", cls: "bg-sky-100 text-sky-700 border-sky-300", description: "Freshly added lead" },
  { key: "CONTACTED", label: "Contacted", defaultIconKey: "phone-call", cls: "bg-cyan-100 text-cyan-700 border-cyan-300", description: "Initial call or message done" },
  { key: "QUALIFIED", label: "Qualified", defaultIconKey: "check-circle", cls: "bg-teal-100 text-teal-700 border-teal-300", description: "Requirement & budget verified" },
  { key: "DISCUSSION", label: "Discussion", defaultIconKey: "message-square", cls: "bg-indigo-100 text-indigo-700 border-indigo-300", description: "Ongoing scope discussion" },
  { key: "PROPOSAL_SENT", label: "Proposal Sent", defaultIconKey: "file-text", cls: "bg-blue-100 text-blue-700 border-blue-300", description: "Quotation / proposal shared" },
  { key: "NEGOTIATION", label: "Negotiation", defaultIconKey: "handshake", cls: "bg-purple-100 text-purple-700 border-purple-300", description: "Pricing & terms negotiation" },
  { key: "STORE_VISIT", label: "Store Visit", defaultIconKey: "store", cls: "bg-amber-100 text-amber-800 border-amber-300", description: "Visited client store / site" },
  { key: "OFFICE_VISIT", label: "Our Office Visit", defaultIconKey: "building", cls: "bg-orange-100 text-orange-800 border-orange-300", description: "Client visited our office" },
  { key: "WON", label: "Won", defaultIconKey: "trophy", cls: "bg-emerald-100 text-emerald-700 border-emerald-300", description: "Deal closed & converted" },
  { key: "LOST", label: "Lost", defaultIconKey: "x-circle", cls: "bg-rose-100 text-rose-700 border-rose-300", description: "Lead dropped or lost" },
];

export const SOURCE_ICON_DEFS: LeadIconMetaItem[] = [
  { key: "Previous Client", label: "Previous Client", defaultIconKey: "repeat", cls: "bg-purple-100 text-purple-800 border-purple-300", description: "Repeat business from existing client" },
  { key: "Social Media", label: "Social Media", defaultIconKey: "share", cls: "bg-pink-100 text-pink-700 border-pink-300", description: "Instagram, LinkedIn, or organic social" },
  { key: "Meta Ads", label: "Meta Ads", defaultIconKey: "megaphone", cls: "bg-blue-100 text-blue-700 border-blue-300", description: "Facebook / Instagram paid ads" },
  { key: "Google Ads", label: "Google Ads", defaultIconKey: "search", cls: "bg-amber-100 text-amber-800 border-amber-300", description: "Google search / display ads" },
  { key: "Website Enquiry", label: "Website Enquiry", defaultIconKey: "globe", cls: "bg-cyan-100 text-cyan-700 border-cyan-300", description: "Submitted via website form" },
  { key: "WhatsApp Inbound", label: "WhatsApp Inbound", defaultIconKey: "whatsapp", cls: "bg-emerald-100 text-emerald-700 border-emerald-300", description: "Direct WhatsApp enquiry" },
  { key: "Field Visit", label: "Field Visit", defaultIconKey: "navigation", cls: "bg-orange-100 text-orange-700 border-orange-300", description: "In-person field sales visit" },
  { key: "Referral / Partner", label: "Referral / Partner", defaultIconKey: "users", cls: "bg-indigo-100 text-indigo-700 border-indigo-300", description: "Referred by client or partner" },
  { key: "Cold Call", label: "Cold Call", defaultIconKey: "phone-call", cls: "bg-slate-100 text-slate-700 border-slate-300", description: "Outbound cold calling" },
  { key: "Direct", label: "Direct", defaultIconKey: "compass", cls: "bg-slate-100 text-slate-700 border-slate-300", description: "Direct walk-in or uncategorized" },
];

export const HIGHLIGHT_ICON_DEFS: LeadIconMetaItem[] = [
  { key: "PREVIOUS_CLIENT", label: "Previous Client", defaultIconKey: "repeat", cls: "bg-purple-600 text-white border-purple-700", description: "Highlighted repeat / previous client lead" },
  { key: "LOCKED", label: "Locked Overdue", defaultIconKey: "lock", cls: "bg-rose-600 text-white border-rose-700", description: "Follow-up overdue & locked" },
  { key: "UNLOCKED", label: "Unlock Lead", defaultIconKey: "unlock", cls: "bg-emerald-100 text-emerald-700 border-emerald-300", description: "Admin unlock action" },
  { key: "CONVERTED", label: "Converted to Client", defaultIconKey: "badge-check", cls: "bg-emerald-600 text-white border-emerald-700", description: "Lead converted into active client" },
  { key: "STORE_VISIT", label: "Store Visit Milestone", defaultIconKey: "store", cls: "bg-amber-100 text-amber-800 border-amber-300", description: "Lead has reached Store Visit" },
  { key: "OFFICE_VISIT", label: "Office Visit Milestone", defaultIconKey: "building", cls: "bg-orange-100 text-orange-800 border-orange-300", description: "Lead has reached Office Visit" },
  { key: "PROPOSAL_SENT", label: "Proposal Sent Milestone", defaultIconKey: "file-text", cls: "bg-blue-100 text-blue-800 border-blue-300", description: "Lead has reached Proposal Sent" },
];

type CustomIconMap = Record<string, string>;
const STORAGE_KEY = "crm_lead_icon_map_v1";
const EVENT_NAME = "lead-icons-updated";

function readStoredMap(): CustomIconMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CustomIconMap) : {};
  } catch {
    return {};
  }
}

export function useLeadIconConfig() {
  const [customMap, setCustomMap] = useState<CustomIconMap>(() => readStoredMap());

  useEffect(() => {
    const sync = () => setCustomMap(readStoredMap());
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const setIcon = useCallback((category: LeadIconCategory, key: string, iconKey: string) => {
    const next = { ...readStoredMap(), [`${category}:${key}`]: iconKey };
    if (category === "source" && key === "Previous Client") {
      next["highlight:PREVIOUS_CLIENT"] = iconKey;
    } else if (category === "highlight" && key === "PREVIOUS_CLIENT") {
      next["source:Previous Client"] = iconKey;
    } else if (category === "stage" && (key === "STORE_VISIT" || key === "OFFICE_VISIT" || key === "PROPOSAL_SENT")) {
      next[`highlight:${key}`] = iconKey;
    } else if (category === "highlight" && (key === "STORE_VISIT" || key === "OFFICE_VISIT" || key === "PROPOSAL_SENT")) {
      next[`stage:${key}`] = iconKey;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setCustomMap(next);
    window.dispatchEvent(new Event(EVENT_NAME));
  }, []);

  const resetAll = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setCustomMap({});
    window.dispatchEvent(new Event(EVENT_NAME));
  }, []);

  const getMeta = useCallback(
    (category: LeadIconCategory, rawKey?: string | null) => {
      const normalizedKey =
        category === "source" && rawKey === "Existing Customer"
          ? "Previous Client"
          : (rawKey || (category === "source" ? "Direct" : "NEW"));

      const list =
        category === "stage"
          ? STAGE_ICON_DEFS
          : category === "source"
            ? SOURCE_ICON_DEFS
            : HIGHLIGHT_ICON_DEFS;

      const def = list.find((d) => d.key === normalizedKey) ?? {
        key: normalizedKey,
        label: normalizedKey.replaceAll("_", " "),
        defaultIconKey: category === "source" ? "compass" : "sparkles",
        cls: "bg-slate-100 text-slate-700 border-slate-300",
        description: "",
      };

      const fallbackPairedKey =
        category === "highlight" && def.key === "PREVIOUS_CLIENT"
          ? "source:Previous Client"
          : category === "source" && def.key === "Previous Client"
            ? "highlight:PREVIOUS_CLIENT"
            : category === "highlight" && (def.key === "STORE_VISIT" || def.key === "OFFICE_VISIT" || def.key === "PROPOSAL_SENT")
              ? `stage:${def.key}`
              : category === "stage" && (def.key === "STORE_VISIT" || def.key === "OFFICE_VISIT" || def.key === "PROPOSAL_SENT")
                ? `highlight:${def.key}`
                : "";

      const chosenKey =
        customMap[`${category}:${def.key}`] ||
        (fallbackPairedKey ? customMap[fallbackPairedKey] : undefined) ||
        def.defaultIconKey;
      const Icon = ICON_BY_KEY[chosenKey] || ICON_BY_KEY[def.defaultIconKey] || Sparkles;
      return {
        ...def,
        iconKey: chosenKey,
        Icon,
      };
    },
    [customMap]
  );

  return { customMap, setIcon, resetAll, getMeta };
}
