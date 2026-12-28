"use client";

import { BadgeCheck } from "lucide-react";

/**
 * Symmetrical Meta-style green verified seal for KYC-verified team members.
 */
export function VerifiedTick({
  size = 15,
  className = "",
  title = "KYC Verified",
}: {
  size?: number;
  className?: string;
  title?: string;
}) {
  return (
    <span title={title} className={`inline-flex items-center justify-center shrink-0 ${className}`}>
      <BadgeCheck
        size={size}
        className="fill-emerald-500 text-white shrink-0"
        strokeWidth={2.2}
        aria-label={title}
      />
    </span>
  );
}
