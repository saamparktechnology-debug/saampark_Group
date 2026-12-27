"use client";

import { memo, useMemo, useState, type FC } from "react";
import {
  useWatch,
  type Control,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";
import { Trash2 } from "lucide-react";
import { SearchableSelect, type SearchableOption } from "@/common/components/SearchableSelect";
import { Input } from "@/common/components/ui/input";
import { Button } from "@/common/components/ui/button";
import { SAAMPARK_DM_PACKAGES } from "@/features/engagements/constants/dmPackages";
import type { InvoiceFormValues } from "../schemas/invoice.schema";

export interface InvoiceServiceOpt {
  id: string;
  name: string;
  code: string;
  serviceType?: string;
  hsnSacCode: string | null;
  gstRate: number | string;
  category?: { id?: string; name: string; slug?: string } | null;
}

interface DmTaskOpt {
  id: string;
  code: string;
  name: string;
  defaultUnitLabel: string;
}

interface Props {
  index: number;
  control: Control<InvoiceFormValues>;
  register: UseFormRegister<InvoiceFormValues>;
  setValue: UseFormSetValue<InvoiceFormValues>;
  remove: (idx: number) => void;
  canRemove: boolean;
  sourceType: InvoiceFormValues["sourceType"];
  billingType: "GST" | "NON_GST";
  services: InvoiceServiceOpt[];
  deliverableTasks: DmTaskOpt[];
  units: Array<{ id: string; name: string; code: string }>;
}

const PROJECT_SLUGS = new Set([
  "website-development",
  "software-development",
  "android-ios-application",
]);

const SUBSCRIPTION_DM_SLUGS = new Set([
  "digital-marketing",
  "domain-service",
  "cloud-service",
  "maintenance-service",
  "cloud-and-maintenance-service",
]);

const LEGAL_SLUGS = new Set(["legal-compliance-services"]);

const toNum = (val: unknown): number => {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
};

const calcRateForUnit = (monthlyBase: number, unitLabel: string): number => {
  const u = unitLabel.toLowerCase();
  if (u.includes("week")) return Number((monthlyBase / 4).toFixed(2));
  if (u.includes("quarter")) return Number((monthlyBase * 3).toFixed(2));
  if (u.includes("year") || u.includes("annual")) return Number((monthlyBase * 12).toFixed(2));
  if (u.includes("day") || u.includes("daily")) return Number((monthlyBase / 30).toFixed(2));
  return monthlyBase;
};

const InvoiceItemRowBase: FC<Props> = ({
  index,
  control,
  register,
  setValue,
  remove,
  canRemove,
  sourceType,
  billingType,
  services,
  deliverableTasks,
  units,
}) => {
  const currentItem = useWatch({ control, name: `items.${index}` });
  const [selectedPkgKey, setSelectedPkgKey] = useState<string>("");
  const [baseMonthlyRate, setBaseMonthlyRate] = useState<number | null>(null);

  const unitOptions = useMemo(() => {
    const defaults = ["Monthly", "Weekly", "Quarterly", "Yearly", "Project", "Nos"];
    const merged = [...defaults];
    units.forEach((u) => {
      if (u.name && !merged.some((m) => m.toLowerCase() === u.name.toLowerCase())) {
        merged.push(u.name);
      }
    });
    return merged;
  }, [units]);

  // Strictly filter catalog items by the chosen billing category (sourceType)!
  const catalogOptions = useMemo<SearchableOption[]>(() => {
    const matchesCategory = (s: InvoiceServiceOpt): boolean => {
      const slug = (s.category?.slug || "").toLowerCase();
      const catName = (s.category?.name || "").toLowerCase();
      if (sourceType === "PROJECT") {
        return (
          PROJECT_SLUGS.has(slug) ||
          /website|software|android|ios|app/.test(catName)
        );
      }
      if (sourceType === "SUBSCRIPTION_DM") {
        return (
          SUBSCRIPTION_DM_SLUGS.has(slug) ||
          s.serviceType === "SUBSCRIPTION" ||
          /marketing|cloud|domain|maintenance/.test(catName)
        );
      }
      if (sourceType === "LEGAL_SERVICE") {
        return LEGAL_SLUGS.has(slug) || /legal|compliance|tax/.test(catName);
      }
      return true;
    };

    const filteredServices = services.filter(matchesCategory);
    const srvOpts: SearchableOption[] = filteredServices.map((s) => ({
      value: `SRV:${s.id}`,
      label: s.name,
      badge: s.category?.name || "Service",
      subtitle: `${s.code} • HSN ${s.hsnSacCode || "998314"} • GST ${Number(s.gstRate)}%`,
    }));

    // ONLY include Digital Marketing deliverable tasks in Digital Marketing / Subscription or Direct/Quotation mode!
    const includeDmTasks =
      sourceType === "SUBSCRIPTION_DM" ||
      sourceType === "DIRECT" ||
      sourceType === "QUOTATION";

    const pkgOpts: SearchableOption[] =
      sourceType === "SUBSCRIPTION_DM"
        ? [
            ...SAAMPARK_DM_PACKAGES.map((pkg) => ({
              value: `PKG:${pkg.id}`,
              label: pkg.label,
              badge: `₹${pkg.price.toLocaleString("en-IN")}/mo`,
              subtitle: pkg.items
                .slice(0, 4)
                .map((i) => `${i.targetCount} ${i.title}`)
                .join(", "),
            })),
            {
              value: "PKG:custom",
              label: "Custom Digital Marketing Package",
              badge: "Custom",
              subtitle: "Enter custom deliverables & custom monthly/weekly rate",
            },
          ]
        : [];

    const dmOpts: SearchableOption[] = includeDmTasks
      ? deliverableTasks.map((t) => ({
          value: `DM:${t.id}`,
          label: t.name,
          badge: "Digital Mkt",
          subtitle: `${t.code} • Unit: ${t.defaultUnitLabel}`,
        }))
      : [];

    return sourceType === "SUBSCRIPTION_DM" ? [...pkgOpts, ...dmOpts, ...srvOpts] : [...srvOpts, ...dmOpts];
  }, [services, deliverableTasks, sourceType]);

  const pickerValue = selectedPkgKey
    ? selectedPkgKey
    : currentItem?.deliverableTaskId
      ? `DM:${currentItem.deliverableTaskId}`
      : currentItem?.serviceId
        ? `SRV:${currentItem.serviceId}`
        : "";

  const placeholderText =
    sourceType === "PROJECT"
      ? "Project Service (or type custom)"
      : sourceType === "SUBSCRIPTION_DM"
        ? "Select Package 01–09 / Custom / Task"
        : sourceType === "LEGAL_SERVICE"
          ? "Legal / Compliance Service"
          : "Optional: Service / DM Task / Custom";

  const qty = Math.max(0, toNum(currentItem?.quantity));
  const rate = Math.max(0, toNum(currentItem?.unitRate));
  const disc = Math.max(0, toNum(currentItem?.discountAmount));
  const gstRate = Math.max(0, toNum(currentItem?.gstRate));

  const taxable = Math.max(0, qty * rate - disc);
  const tax = billingType === "NON_GST" ? 0 : (taxable * gstRate) / 100;
  const total = taxable + tax;

  return (
    <tr className="border-b border-border/70">
      <td className="p-1.5 min-w-[230px]">
        <SearchableSelect
          options={catalogOptions}
          value={pickerValue}
          placeholder={placeholderText}
          searchPlaceholder="Search packages, tasks..."
          emptyText={`No ${sourceType.replaceAll("_", " ").toLowerCase()} items found — type custom description`}
          onChange={(val) => {
            if (!val) {
              setSelectedPkgKey("");
              setBaseMonthlyRate(null);
              setValue(`items.${index}.serviceId`, "", { shouldDirty: true });
              setValue(`items.${index}.deliverableTaskId`, "", { shouldDirty: true });
              setValue(`items.${index}.itemType`, "CUSTOM", { shouldDirty: true });
              return;
            }
            if (val.startsWith("PKG:")) {
              setSelectedPkgKey(val);
              setValue(`items.${index}.itemType`, "DIGITAL_MARKETING", { shouldDirty: true });
              setValue(`items.${index}.serviceId`, "", { shouldDirty: true });
              setValue(`items.${index}.deliverableTaskId`, "", { shouldDirty: true });
              if (val === "PKG:custom") {
                setBaseMonthlyRate(null);
                setValue(`items.${index}.description`, "Custom Digital Marketing Package", { shouldDirty: true });
                setValue(`items.${index}.unitLabel`, "Monthly", { shouldDirty: true });
                setValue(`items.${index}.unitRate`, 0, { shouldDirty: true });
              } else {
                const pkg = SAAMPARK_DM_PACKAGES.find((p) => `PKG:${p.id}` === val);
                if (pkg) {
                  setBaseMonthlyRate(pkg.price);
                  const currentUnit = currentItem?.unitLabel && ["Monthly", "Weekly", "Quarterly", "Yearly"].includes(currentItem.unitLabel)
                    ? currentItem.unitLabel
                    : "Monthly";
                  setValue(`items.${index}.unitLabel`, currentUnit, { shouldDirty: true });
                  setValue(`items.${index}.unitRate`, calcRateForUnit(pkg.price, currentUnit), { shouldDirty: true });
                  setValue(`items.${index}.quantity`, currentItem?.quantity || 1, { shouldDirty: true });
                  setValue(
                    `items.${index}.description`,
                    `${pkg.label} — ${pkg.items.slice(0, 4).map((i) => `${i.targetCount} ${i.title}`).join(", ")}${pkg.items.length > 4 ? "..." : ""}`,
                    { shouldDirty: true }
                  );
                }
              }
              if (billingType === "GST") setValue(`items.${index}.hsnSacCode`, "998365", { shouldDirty: true });
              setValue(`items.${index}.gstRate`, billingType === "NON_GST" ? 0 : 18, { shouldDirty: true });
              return;
            }
            setSelectedPkgKey("");
            setBaseMonthlyRate(null);
            if (val.startsWith("SRV:")) {
              const id = val.slice(4);
              const srv = services.find((s) => s.id === id);
              const nextItemType =
                sourceType === "PROJECT"
                  ? "PROJECT"
                  : sourceType === "LEGAL_SERVICE"
                    ? "LEGAL"
                    : sourceType === "SUBSCRIPTION_DM"
                      ? "DIGITAL_MARKETING"
                      : "SERVICE";
              setValue(`items.${index}.itemType`, nextItemType, { shouldDirty: true });
              setValue(`items.${index}.serviceId`, id, { shouldDirty: true });
              setValue(`items.${index}.deliverableTaskId`, "", { shouldDirty: true });
              if (srv) {
                setValue(`items.${index}.description`, srv.name, { shouldDirty: true });
                if (billingType === "GST" && srv.hsnSacCode) setValue(`items.${index}.hsnSacCode`, srv.hsnSacCode, { shouldDirty: true });
                if (srv.serviceType === "SUBSCRIPTION") setValue(`items.${index}.unitLabel`, "Monthly", { shouldDirty: true });
                else if (sourceType === "PROJECT") setValue(`items.${index}.unitLabel`, "Project", { shouldDirty: true });
                setValue(`items.${index}.gstRate`, billingType === "NON_GST" ? 0 : Number(srv.gstRate || 18), { shouldDirty: true });
              }
            } else if (val.startsWith("DM:")) {
              const id = val.slice(3);
              const task = deliverableTasks.find((t) => t.id === id);
              setValue(`items.${index}.itemType`, "DIGITAL_MARKETING", { shouldDirty: true });
              setValue(`items.${index}.deliverableTaskId`, id, { shouldDirty: true });
              setValue(`items.${index}.serviceId`, "", { shouldDirty: true });
              if (task) {
                setValue(`items.${index}.description`, `${task.name} (${task.defaultUnitLabel})`, { shouldDirty: true });
                if (billingType === "GST") setValue(`items.${index}.hsnSacCode`, "998365", { shouldDirty: true });
                if (task.defaultUnitLabel) setValue(`items.${index}.unitLabel`, task.defaultUnitLabel, { shouldDirty: true });
                setValue(`items.${index}.gstRate`, billingType === "NON_GST" ? 0 : 18, { shouldDirty: true });
              }
            }
          }}
        />
      </td>
      <td className="p-1.5 min-w-[210px]">
        <Input {...register(`items.${index}.description`)} placeholder="Line description (or custom item)" />
      </td>
      {billingType === "GST" && (
        <td className="p-1.5 w-24">
          <Input {...register(`items.${index}.hsnSacCode`)} placeholder="998314" className="font-mono" />
        </td>
      )}
      <td className="p-1.5 w-28">
        <select
          {...register(`items.${index}.unitLabel`, {
            onChange: (e) => {
              const nextUnit = String(e.target.value || "Monthly");
              if (baseMonthlyRate !== null) {
                setValue(`items.${index}.unitRate`, calcRateForUnit(baseMonthlyRate, nextUnit), { shouldDirty: true });
              }
            },
          })}
          className="inputField h-8 text-xs font-semibold"
        >
          {unitOptions.map((uName) => (
            <option key={uName} value={uName}>{uName}</option>
          ))}
        </select>
      </td>
      <td className="p-1.5 w-18">
        <Input type="number" min={1} {...register(`items.${index}.quantity`, { valueAsNumber: true })} />
      </td>
      <td className="p-1.5 w-28">
        <Input type="number" step="0.01" min={0} {...register(`items.${index}.unitRate`, { valueAsNumber: true })} />
      </td>
      <td className="p-1.5 w-24">
        <Input type="number" step="0.01" min={0} {...register(`items.${index}.discountAmount`, { valueAsNumber: true })} />
      </td>
      {billingType === "GST" && (
        <td className="p-1.5 w-20">
          <Input
            type="number"
            step="0.01"
            min={0}
            max={28}
            {...register(`items.${index}.gstRate`, { valueAsNumber: true })}
          />
        </td>
      )}
      <td className="p-1.5 w-28 text-right font-mono font-bold">
        ₹{total.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
      </td>
      <td className="p-1.5 w-10 text-center">
        <Button variant="ghost" size="icon" disabled={!canRemove} onClick={() => remove(index)} className="text-danger">
          <Trash2 size={14} />
        </Button>
      </td>
    </tr>
  );
};

export const InvoiceItemRow = memo(InvoiceItemRowBase);
