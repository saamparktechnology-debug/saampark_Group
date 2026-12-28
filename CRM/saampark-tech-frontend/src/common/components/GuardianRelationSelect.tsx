"use client";

import { Input } from "@/common/components/ui/input";

const PRESET_RELATIONS = [
  "Father",
  "Mother",
  "Spouse",
  "Brother",
  "Sister",
  "Guardian",
  "Son",
  "Daughter",
] as const;

export function GuardianRelationSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (nextVal: string) => void;
}) {
  const isPreset = (PRESET_RELATIONS as readonly string[]).includes(value);
  const selectValue = !value ? "" : isPreset ? value : "__CUSTOM__";

  return (
    <div className="space-y-1.5">
      <select
        value={selectValue}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "__CUSTOM__") {
            onChange(isPreset || !value ? "Other" : value);
          } else {
            onChange(v);
          }
        }}
        className="inputField"
      >
        <option value="">Select relation...</option>
        {PRESET_RELATIONS.map((rel) => (
          <option key={rel} value={rel}>
            {rel}
          </option>
        ))}
        <option value="__CUSTOM__">Custom (Type manually)</option>
      </select>
      {selectValue === "__CUSTOM__" && (
        <Input
          value={value === "Other" ? "" : value}
          onChange={(e) => onChange(e.target.value || "Other")}
          placeholder="Type custom relation (e.g. Uncle, Aunt)..."
        />
      )}
    </div>
  );
}
