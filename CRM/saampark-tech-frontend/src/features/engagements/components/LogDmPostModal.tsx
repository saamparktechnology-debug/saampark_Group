"use client";

import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { AppPopup } from "@/common/components/AppPopup";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import { Textarea } from "@/common/components/ui/textarea";
import { SearchableSelect } from "@/common/components/SearchableSelect";
import { useLogDeliverableProgress, type CycleDeliverableItem } from "../hooks/useEngagements";

interface LogDmPostModalProps {
  open: boolean;
  onClose: () => void;
  clientName: string;
  deliverables: CycleDeliverableItem[];
  defaultDeliverableId?: string;
  defaultPlatform?: string;
}

export function LogDmPostModal({
  open,
  onClose,
  clientName,
  deliverables,
  defaultDeliverableId,
  defaultPlatform,
}: LogDmPostModalProps) {
  const logMut = useLogDeliverableProgress();
  const [deliverableId, setDeliverableId] = useState(defaultDeliverableId || deliverables[0]?.id || "");
  const [postTitle, setPostTitle] = useState("");
  const [platform, setPlatform] = useState(defaultPlatform || "Meta");
  const [postStatus, setPostStatus] = useState("Posted");
  const [proofUrl, setProofUrl] = useState("");
  const [contentPreview, setContentPreview] = useState("");
  const [views, setViews] = useState(0);
  const [likes, setLikes] = useState(0);
  const [shares, setShares] = useState(0);
  const [reach, setReach] = useState(0);
  const [leads, setLeads] = useState(0);
  const [remarks, setRemarks] = useState("");
  const [proofFiles, setProofFiles] = useState<File[]>([]);

  useEffect(() => {
    if (open) {
      if (defaultPlatform) setPlatform(defaultPlatform);
      if (defaultDeliverableId) setDeliverableId(defaultDeliverableId);
    }
  }, [open, defaultPlatform, defaultDeliverableId]);

  const selectedId = deliverableId || deliverables[0]?.id || "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) {
      toast.error("Select a deliverable service quota");
      return;
    }
    if (!postTitle.trim()) {
      toast.error("Enter post / creative title");
      return;
    }
    try {
      await logMut.mutateAsync({
        id: selectedId,
        quantityAdded: 1,
        proofUrl: proofUrl.trim() || undefined,
        remarks: remarks.trim() || undefined,
        proofFiles,
        platform,
        postTitle: postTitle.trim(),
        postStatus,
        contentPreview: contentPreview.trim() || undefined,
        views: Number(views || 0),
        likes: Number(likes || 0),
        shares: Number(shares || 0),
        reach: Number(reach || 0),
        leads: Number(leads || 0),
      });
      toast.success("Deliverable post & performance metrics logged!");
      setPostTitle("");
      setProofUrl("");
      setContentPreview("");
      setRemarks("");
      setProofFiles([]);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to log post");
    }
  };

  return (
    <AppPopup
      visible={open}
      onClose={onClose}
      title="Publish / Log Digital Marketing Post"
      subtitle={`Client: ${clientName} — auto-transitions retainer Pending → Action → Completed`}
      size="lg"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="dm-log-post-form" isLoading={logMut.isPending}>
            <Send size={13} /> Log Deliverable Post
          </Button>
        </>
      }
    >
      <form id="dm-log-post-form" onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label required>Service Deliverable Quota</Label>
            <SearchableSelect
              value={selectedId}
              onChange={setDeliverableId}
              isClearable={false}
              options={deliverables.map((d) => ({
                value: d.id,
                label: d.title,
                badge: `${d.completedCount}/${d.targetCount} ${d.unitLabel}`,
              }))}
            />
          </div>
          <div>
            <Label required>Platform</Label>
            <SearchableSelect
              value={platform}
              onChange={setPlatform}
              isClearable={false}
              options={[
                { value: "Meta", label: "Meta (FB + IG)" },
                { value: "Instagram", label: "Instagram" },
                { value: "Facebook", label: "Facebook" },
                { value: "YouTube", label: "YouTube / Shorts" },
                { value: "LinkedIn", label: "LinkedIn" },
              ]}
            />
          </div>
          <div>
            <Label required>Post / Creative Title</Label>
            <Input
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder="e.g. Weekend Offer Carousel / Brand Reel #1"
            />
          </div>
          <div>
            <Label>Post Status</Label>
            <SearchableSelect
              value={postStatus}
              onChange={setPostStatus}
              isClearable={false}
              options={[
                { value: "Posted", label: "Posted (Live)" },
                { value: "Scheduled", label: "Scheduled" },
                { value: "In Review", label: "In Review" },
                { value: "Draft", label: "Draft" },
              ]}
            />
          </div>
          <div>
            <Label>Live Post URL</Label>
            <Input
              value={proofUrl}
              onChange={(e) => setProofUrl(e.target.value)}
              placeholder="https://instagram.com/p/..."
            />
          </div>
          <div>
            <Label>Creative Image URL (Optional)</Label>
            <Input
              value={contentPreview}
              onChange={(e) => setContentPreview(e.target.value)}
              placeholder="https://... or upload file below"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-3 rounded-sm border border-border bg-muted/20">
          <div>
            <Label>Views</Label>
            <Input type="number" min={0} value={views} onChange={(e) => setViews(Number(e.target.value || 0))} />
          </div>
          <div>
            <Label>Likes</Label>
            <Input type="number" min={0} value={likes} onChange={(e) => setLikes(Number(e.target.value || 0))} />
          </div>
          <div>
            <Label>Shares</Label>
            <Input type="number" min={0} value={shares} onChange={(e) => setShares(Number(e.target.value || 0))} />
          </div>
          <div>
            <Label>Reach</Label>
            <Input type="number" min={0} value={reach} onChange={(e) => setReach(Number(e.target.value || 0))} />
          </div>
          <div>
            <Label>Leads</Label>
            <Input type="number" min={0} value={leads} onChange={(e) => setLeads(Number(e.target.value || 0))} />
          </div>
        </div>

        <div>
          <Label>Upload Creative Proof (Image / Video)</Label>
          <Input
            type="file"
            multiple
            accept="image/*,video/*"
            onChange={(e) => setProofFiles(Array.from(e.target.files ?? []))}
          />
        </div>

        <div>
          <Label>Remarks / Notes</Label>
          <Textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Campaign notes, ad boost details..." />
        </div>
      </form>
    </AppPopup>
  );
}
