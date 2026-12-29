"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Plus, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/common/utility/apiClient";
import { AppPopup } from "@/common/components/AppPopup";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";

export interface CrmTagItem {
  id: string;
  name: string;
  colorHex: string;
  scope: "LEAD" | "CLIENT" | "ALL";
}

const COLOR_PRESETS = [
  "#7c3aed",
  "#2563eb",
  "#059669",
  "#d97706",
  "#dc2626",
  "#db2777",
  "#0891b2",
  "#475569",
];

export function LeadTagManagerModal({
  visible,
  onClose,
  selectedTagIds,
  onToggleTag,
  isReadOnly = false,
}: {
  visible: boolean;
  onClose: () => void;
  selectedTagIds: string[];
  onToggleTag: (tagId: string) => void;
  isReadOnly?: boolean;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [colorHex, setColorHex] = useState("#7c3aed");

  const { data: tags = [], isLoading } = useQuery({
    queryKey: ["crm-tags"],
    enabled: visible,
    queryFn: async () => (await apiClient.get<CrmTagItem[]>("/api/crm/tags")).data,
  });

  const createMut = useMutation({
    mutationFn: async () =>
      (await apiClient.post<CrmTagItem>("/api/crm/tags", { name: name.trim(), colorHex, scope: "LEAD" })).data,
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["crm-tags"] });
      setName("");
      if (!selectedTagIds.includes(created.id)) {
        onToggleTag(created.id);
      }
      toast.success(`Tag "${created.name}" created & selected`);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to create tag"),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => apiClient.delete(`/api/crm/tags/${id}`),
    onSuccess: (_res, deletedId) => {
      if (selectedTagIds.includes(deletedId)) {
        onToggleTag(deletedId);
      }
      qc.invalidateQueries({ queryKey: ["crm-tags"] });
      qc.invalidateQueries({ queryKey: ["erp-leads"] });
      toast.success("Tag deleted");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to delete tag"),
  });

  return (
    <AppPopup
      visible={visible}
      onClose={onClose}
      title="Custom Lead Tags & Colors"
      subtitle="Create custom tags with your own colors and click any tag to attach or remove it from this lead."
      size="md"
      footer={
        <Button type="button" onClick={onClose}>
          <Check size={13} /> Done
        </Button>
      }
    >
      <div className="space-y-4">
        {!isReadOnly && (
          <div className="p-3 rounded-sm border border-border bg-muted/25 space-y-2.5">
            <Label>Create New Custom Tag</Label>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Hot Lead, VIP, Demo Scheduled..."
                className="flex-1 min-w-[180px]"
              />
              <input
                type="color"
                value={colorHex}
                onChange={(e) => setColorHex(e.target.value)}
                title="Pick custom color"
                className="w-9 h-9 rounded-sm border border-border bg-surface cursor-pointer p-0.5"
              />
              <Button
                type="button"
                size="sm"
                isLoading={createMut.isPending}
                disabled={!name.trim()}
                onClick={() => createMut.mutate()}
              >
                <Plus size={13} /> Add Tag
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10.5px] text-muted-foreground mr-1">Quick Colors:</span>
              {COLOR_PRESETS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColorHex(hex)}
                  className={`w-5 h-5 rounded-full border cursor-pointer transition-transform ${
                    colorHex === hex ? "scale-110 ring-2 ring-offset-1 ring-primary border-white" : "border-border"
                  }`}
                  style={{ backgroundColor: hex }}
                  title={hex}
                />
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Label>Available Tags (Click to Select / Deselect)</Label>
          {isLoading ? (
            <p className="text-xs text-muted-foreground">Loading tags...</p>
          ) : tags.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center border border-dashed border-border rounded-sm">
              No custom tags yet. Create your first tag above.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2 max-h-60 overflow-y-auto p-1">
              {tags.map((t) => {
                const selected = selectedTagIds.includes(t.id);
                return (
                  <div
                    key={t.id}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border text-xs font-bold transition-all ${
                      selected ? "ring-2 ring-primary/40" : "opacity-80 hover:opacity-100"
                    }`}
                    style={{
                      borderColor: t.colorHex,
                      color: t.colorHex,
                      backgroundColor: selected ? `${t.colorHex}18` : "transparent",
                    }}
                  >
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => onToggleTag(t.id)}
                      className="inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Tag size={11} />
                      <span>{t.name}</span>
                      {selected && <Check size={11} />}
                    </button>
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={() => deleteMut.mutate(t.id)}
                        title={`Delete tag ${t.name}`}
                        className="ml-1 opacity-60 hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 size={11} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppPopup>
  );
}
