"use client";

import { ExternalLink, Eye, Heart, Share2, Users } from "lucide-react";
import { AppPopup } from "@/common/components/AppPopup";
import { Badge } from "@/common/components/ui/badge";
import { resolveUploadUrl } from "@/common/utility/apiClient";
import type { DeliverableLogItem } from "../hooks/useEngagements";

export interface DmPostViewItem {
  deliverableTitle: string;
  log: DeliverableLogItem;
}

export function CreativePreviewModal({
  item,
  onClose,
}: {
  item: DmPostViewItem | null;
  onClose: () => void;
}) {
  if (!item) return null;
  const m = item.log.metricsJson || {};
  const firstImg = item.log.proofAttachmentsJson?.find((a) => a.mediaType === "image")?.url;
  const previewSrc = m.contentPreview
    ? resolveUploadUrl(m.contentPreview)
    : firstImg
      ? resolveUploadUrl(firstImg)
      : null;

  return (
    <AppPopup
      visible={Boolean(item)}
      onClose={onClose}
      title={m.postTitle || item.deliverableTitle}
      subtitle={`${m.platform || "Meta"} • ${m.postStatus || "Posted"} • ${new Date(item.log.loggedAt).toLocaleString("en-IN")}`}
      size="md"
    >
      <div className="space-y-4">
        {previewSrc ? (
          <div className="rounded-sm border border-border overflow-hidden bg-muted/20 flex items-center justify-center max-h-80">
            <img src={previewSrc} alt={m.postTitle || "Creative"} className="max-h-80 w-auto object-contain" />
          </div>
        ) : (
          <div className="rounded-sm border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
            No creative image attached for this deliverable log.
          </div>
        )}

        <div className="grid grid-cols-4 gap-2">
          <div className="p-2.5 rounded-sm border border-border bg-muted/20 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase text-muted-foreground">
              <Eye size={11} /> Views
            </div>
            <div className="text-sm font-black mt-0.5">{Number(m.views || 0).toLocaleString("en-IN")}</div>
          </div>
          <div className="p-2.5 rounded-sm border border-border bg-muted/20 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase text-muted-foreground">
              <Heart size={11} /> Likes
            </div>
            <div className="text-sm font-black mt-0.5">{Number(m.likes || 0).toLocaleString("en-IN")}</div>
          </div>
          <div className="p-2.5 rounded-sm border border-border bg-muted/20 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase text-muted-foreground">
              <Share2 size={11} /> Reach
            </div>
            <div className="text-sm font-black mt-0.5">{Number(m.reach || 0).toLocaleString("en-IN")}</div>
          </div>
          <div className="p-2.5 rounded-sm border border-border bg-muted/20 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase text-muted-foreground">
              <Users size={11} /> Leads
            </div>
            <div className="text-sm font-black text-emerald-600 mt-0.5">{Number(m.leads || 0).toLocaleString("en-IN")}</div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Badge tone="blue">{item.deliverableTitle}</Badge>
            {item.log.completedBy?.fullName && (
              <span className="text-muted-foreground">Logged by {item.log.completedBy.fullName}</span>
            )}
          </div>
          {item.log.proofUrl && (
            <a
              href={item.log.proofUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-primary font-bold hover:underline"
            >
              Open Live Post <ExternalLink size={12} />
            </a>
          )}
        </div>

        {item.log.remarks && (
          <div className="p-2.5 rounded-sm bg-muted/30 border border-border text-xs text-muted-foreground">
            <b className="text-foreground">Notes:</b> {item.log.remarks}
          </div>
        )}
      </div>
    </AppPopup>
  );
}
