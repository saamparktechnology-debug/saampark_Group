"use client";

import { useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import { AppPopup } from "@/common/components/AppPopup";
import { Button } from "@/common/components/ui/button";
import {
  HIGHLIGHT_ICON_DEFS,
  ICON_CHOICES,
  STAGE_ICON_DEFS,
  SOURCE_ICON_DEFS,
  useLeadIconConfig,
  type LeadIconCategory,
  type LeadIconMetaItem,
} from "../constants/leadIcons";

export function LeadIconManagerModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { customMap, setIcon, resetAll, getMeta } = useLeadIconConfig();
  const [editingTarget, setEditingTarget] = useState<{ category: LeadIconCategory; key: string; label: string } | null>(null);
  const customCount = Object.keys(customMap).length;

  const renderSection = (title: string, category: LeadIconCategory, items: LeadIconMetaItem[]) => (
    <div className="space-y-2">
      <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">{title}</h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {items.map((item) => {
          const resolved = getMeta(category, item.key);
          const Icon = resolved.Icon;
          const isEditing = editingTarget?.category === category && editingTarget?.key === item.key;
          return (
            <div
              key={`${category}-${item.key}`}
              className={`p-2.5 rounded-sm border text-xs transition-colors ${isEditing ? "border-primary bg-primary/5" : "border-border bg-surface"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-7 h-7 rounded-sm border flex items-center justify-center shrink-0 ${resolved.cls}`}>
                    <Icon size={14} />
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-foreground truncate">{item.label}</p>
                    <p className="text-[10.5px] text-muted-foreground truncate">{item.description}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingTarget(isEditing ? null : { category, key: item.key, label: item.label })}
                  className="px-2 py-1 rounded-sm border border-border bg-muted/60 hover:border-primary text-[10.5px] font-bold shrink-0 cursor-pointer"
                >
                  {isEditing ? "Close" : "Change"}
                </button>
              </div>
              {isEditing && (
                <div className="mt-2.5 pt-2 border-t border-border/70">
                  <p className="text-[10px] font-semibold text-muted-foreground mb-1.5">
                    Pick icon for <strong className="text-foreground">{item.label}</strong>:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ICON_CHOICES.map((ch) => {
                      const ChoiceIcon = ch.icon;
                      const active = resolved.iconKey === ch.key;
                      return (
                        <button
                          key={ch.key}
                          type="button"
                          title={ch.label}
                          onClick={() => {
                            setIcon(category, item.key, ch.key);
                            setEditingTarget(null);
                          }}
                          className={`w-7 h-7 rounded-sm border flex items-center justify-center transition-colors cursor-pointer ${
                            active
                              ? "bg-primary text-white border-primary"
                              : "bg-surface border-border hover:border-primary text-foreground"
                          }`}
                        >
                          <ChoiceIcon size={13} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <AppPopup
      visible={visible}
      onClose={onClose}
      title="Lead Icons Guide & Customizer"
      subtitle="See what each icon means on Leads Kanban & List, or click Change to pick your own icon for any stage, source, or badge."
      size="xl"
      footer={
        <>
          {customCount > 0 && (
            <Button type="button" variant="ghost" size="sm" className="mr-auto" onClick={resetAll}>
              <RotateCcw size={13} /> Reset All Defaults
            </Button>
          )}
          <Button type="button" onClick={onClose}>
            <Sparkles size={13} /> Done
          </Button>
        </>
      }
    >
      <div className="space-y-5 max-h-[65vh] overflow-y-auto pr-1">
        {renderSection("Lead Stages (Hover on Kanban/List icon to see stage name)", "stage", STAGE_ICON_DEFS)}
        {renderSection("Lead Sources (Hover on source icon to see source name)", "source", SOURCE_ICON_DEFS)}
        {renderSection("Highlights & Status Badges", "highlight", HIGHLIGHT_ICON_DEFS)}
      </div>
    </AppPopup>
  );
}
