'use client';

import React from 'react';
import { ShieldCheck, Sparkles, Award, Zap, Code2, TrendingUp, Users, CheckCircle2 } from 'lucide-react';
import styles from './GlassTrustMarquee.module.css';

const TRUST_BADGES = [
  {
    icon: Award,
    title: 'ISO 9001:2015 CERTIFIED',
    subtitle: 'Government Recognised Quality Standards',
    tone: 'brand' as const,
  },
  {
    icon: Code2,
    title: '100% CODE & IP OWNERSHIP',
    subtitle: 'Full Commercial Rights Delivered',
    tone: 'secondary' as const,
  },
  {
    icon: Zap,
    title: 'RAPID 5-7 DAY SPRINTS',
    subtitle: 'Agile Delivery with Live Staging URL',
    tone: 'brand' as const,
  },
  {
    icon: ShieldCheck,
    title: 'ENTERPRISE-GRADE SECURITY',
    subtitle: 'SSL, Cloudflare & OWASP Compliant',
    tone: 'lime' as const,
  },
  {
    icon: TrendingUp,
    title: '₹1.2CR+ CLIENT REVENUE GENERATED',
    subtitle: 'Proven Multi-Industry ROI',
    tone: 'brand' as const,
  },
  {
    icon: Users,
    title: '1,248+ VERIFIED BUSINESS CLIENTS',
    subtitle: 'Rated 4.9/5 Across Google & Clutch',
    tone: 'secondary' as const,
  },
  {
    icon: Sparkles,
    title: '39+ DEDICATED DIGITAL SERVICES',
    subtitle: 'Web, Mobile, Software & Legal Setup',
    tone: 'brand' as const,
  },
  {
    icon: CheckCircle2,
    title: 'TRANSPARENT FIXED PRICING',
    subtitle: 'Starting ₹499 with Zero Hidden Costs',
    tone: 'lime' as const,
  },
];

export function GlassTrustMarquee({ inlineNav = false }: { inlineNav?: boolean }) {
  // Duplicate for smooth seamless infinite scroll loop
  const duplicatedBadges = [...TRUST_BADGES, ...TRUST_BADGES];

  return (
    <div
      className={inlineNav ? styles.inlineNavMarquee : styles.marqueeSection}
      aria-label="Trust and Certifications"
    >
      <div className={styles.fadeLeft} />
      <div className={styles.fadeRight} />
      
      <div className={inlineNav ? styles.inlineTrack : styles.track}>
        {duplicatedBadges.map((badge, idx) => {
          const Icon = badge.icon;
          const accent =
            badge.tone === 'lime'
              ? '#10B981'
              : badge.tone === 'brand'
              ? 'var(--color-brand)'
              : 'var(--color-sage, #9CAF88)';
          const darkNeutralAccent =
            badge.tone === 'lime'
              ? '#10B981'
              : badge.tone === 'brand'
              ? 'var(--color-brand)'
              : 'var(--color-text-secondary)';
          return (
            <div key={idx} className={inlineNav ? styles.inlinePillItem : styles.pillItem}>
              <div
                className={`${inlineNav ? styles.inlineIconCircle : styles.iconCircle} ${
                  badge.tone === 'secondary' ? styles.toneSecondary : badge.tone === 'lime' ? styles.toneLime : styles.toneBrand
                }`}
              >
                <Icon size={inlineNav ? 12 : 16} />
              </div>
              <div className={styles.textGroup}>
                <span className={inlineNav ? styles.inlinePillTitle : styles.pillTitle}>{badge.title}</span>
                {!inlineNav && <span className={styles.pillSubtitle}>{badge.subtitle}</span>}
              </div>
              <div
                className={`${styles.ambientGlow} ${
                  badge.tone === 'secondary' ? styles.glowSecondary : badge.tone === 'lime' ? styles.glowLime : styles.glowBrand
                }`}
                style={{ '--tone-fallback': accent || darkNeutralAccent } as React.CSSProperties}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
