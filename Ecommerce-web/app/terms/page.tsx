import type { Metadata } from 'next';
import Link from 'next/link';
import {
  FileText,
  ShieldCheck,
  CreditCard,
  RefreshCw,
  Scale,
  Mail,
  Phone,
  MapPin,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { CONTACT } from '@/lib/data/services';
import styles from '../privacy/PrivacyPage.module.css';

export const metadata: Metadata = {
  title: 'Terms & Conditions — Saampark Technology and Research Private Limited',
  description:
    'Official Terms and Conditions, Refund Policy, and Cancellation Policy for Saampark Technology and Research Private Limited (www.saampark.com).',
  alternates: { canonical: 'https://www.saampark.com/terms' },
};

const LAST_UPDATED = 'December 26, 2026';

export default function TermsPage() {
  return (
    <div className={styles.page}>
      <section className={styles.heroBanner}>
        <div className="container" style={{ textAlign: 'center' }}>
          <div className={styles.heroBadge}>
            <Scale size={15} />
            Saampark Technology and Research Private Limited
          </div>
          <h1 className="text-display-lg" style={{ marginBottom: 14 }}>
            Terms &amp; Conditions
          </h1>
          <p
            className="text-body-lg"
            style={{ color: 'rgba(255,255,255,0.78)', maxWidth: 700, margin: '0 auto' }}
          >
            These Terms and Conditions govern your access to and use of{' '}
            <strong>www.saampark.com</strong> and all software, consultancy, e-commerce, and
            educational services operated by{' '}
            <strong>Saampark Technology and Research Private Limited</strong> (CIN:{' '}
            <strong>U58200WB2025PTC285223</strong>).
          </p>
          <div className={styles.heroMeta}>
            <span className={styles.heroMetaItem}>
              <Clock size={14} /> Last Updated: {LAST_UPDATED}
            </span>
            <span className={styles.heroMetaItem}>
              <ShieldCheck size={14} /> Registered in India · West Bengal
            </span>
          </div>
        </div>
      </section>

      <section className={`container ${styles.contentWrap}`}>
        <div className={styles.layout}>
          <article className={styles.mainCard}>
            <section id="acceptance" className={styles.section}>
              <div className={styles.sectionHeader}>
                <span className={styles.sectionIcon}>
                  <FileText size={18} />
                </span>
                <h2 className={styles.sectionTitle}>1. Acceptance of Terms &amp; Legal Entity</h2>
              </div>
              <p className={styles.paragraph}>
                This website (<strong>www.saampark.com</strong>) and its connected digital platforms
                are owned and operated by{' '}
                <strong>Saampark Technology and Research Private Limited</strong>, a company
                incorporated under the Companies Act, 2013 with Corporate Identity Number (CIN){' '}
                <strong>U58200WB2025PTC285223</strong> and registered office at{' '}
                <strong>Balichak, Debra, Paschim Medinipur, West Bengal - 721124, India</strong>.
              </p>
              <p className={styles.paragraph}>
                By accessing our website, placing an order, booking a service, or making a payment,
                you agree to be bound by these Terms &amp; Conditions and our{' '}
                <Link href="/privacy" style={{ color: '#2563eb', fontWeight: 600 }}>
                  Privacy Policy
                </Link>
                .
              </p>
            </section>

            <section id="services" className={styles.section}>
              <div className={styles.sectionHeader}>
                <span className={styles.sectionIcon}>
                  <CheckCircle2 size={18} />
                </span>
                <h2 className={styles.sectionTitle}>2. Services &amp; Pricing</h2>
              </div>
              <p className={styles.paragraph}>
                <strong>Saampark Technology and Research Private Limited</strong> provides custom
                software development, web &amp; mobile applications, ERP/CRM systems, digital
                marketing &amp; consultancy services, and online courses through{' '}
                <strong>Saampark Education</strong>.
              </p>
              <p className={styles.paragraph}>
                All service prices are displayed in Indian Rupees (INR) and are subject to
                applicable GST or statutory taxes as stated on the checkout summary and official
                tax invoice.
              </p>
            </section>

            <section id="payments" className={styles.section}>
              <div className={styles.sectionHeader}>
                <span className={styles.sectionIcon}>
                  <CreditCard size={18} />
                </span>
                <h2 className={styles.sectionTitle}>3. Payments &amp; Billing</h2>
              </div>
              <p className={styles.paragraph}>
                Payments on our platform are processed securely via authorized payment gateways
                (including UPI, PhonePe Payment Gateway, debit/credit cards, and netbanking). We do
                not store your full card numbers, CVV, or UPI PIN on our servers.
              </p>
              <p className={styles.paragraph}>
                Orders and milestone bookings are confirmed only upon successful payment
                authorization and verification.
              </p>
            </section>

            <section id="refunds" className={styles.section}>
              <div className={styles.sectionHeader}>
                <span className={styles.sectionIcon}>
                  <RefreshCw size={18} />
                </span>
                <h2 className={styles.sectionTitle}>4. Refund &amp; Cancellation Policy</h2>
              </div>
              <p className={styles.paragraph}>
                We strive to deliver transparent and reliable digital services. Cancellations and
                refunds are governed by the following rules:
              </p>
              <div className={styles.roleGrid}>
                <div className={styles.roleBox}>
                  <h3 className={styles.roleTitle}>Before Project / Service Kickoff</h3>
                  <p className={styles.roleDesc}>
                    Requests for cancellation submitted within 48 hours of booking and prior to
                    commencement of development or onboarding work are eligible for a full refund
                    after deducting payment gateway processing charges, if any.
                  </p>
                </div>
                <div className={styles.roleBox}>
                  <h3 className={styles.roleTitle}>Ongoing Projects &amp; Digital Products</h3>
                  <p className={styles.roleDesc}>
                    Once work has commenced or digital deliverables / source code / course access
                    have been provisioned, fees for completed milestones or delivered digital
                    services are non-refundable unless otherwise agreed in writing.
                  </p>
                </div>
                <div className={styles.roleBox}>
                  <h3 className={styles.roleTitle}>Duplicate / Failed Transactions</h3>
                  <p className={styles.roleDesc}>
                    Any amount debited twice or for a failed transaction will be verified and
                    refunded to the original payment method within 5 to 7 working days.
                  </p>
                </div>
              </div>
            </section>

            <section id="ip-liability" className={styles.section}>
              <div className={styles.sectionHeader}>
                <span className={styles.sectionIcon}>
                  <Scale size={18} />
                </span>
                <h2 className={styles.sectionTitle}>5. Intellectual Property &amp; Governing Law</h2>
              </div>
              <p className={styles.paragraph}>
                All website content, brand marks, trademarks, software, and documentation belong to{' '}
                <strong>Saampark Technology and Research Private Limited</strong> unless explicitly
                transferred under a signed client agreement.
              </p>
              <p className={styles.paragraph}>
                These Terms are governed by the laws of India, and any disputes shall be subject to
                the exclusive jurisdiction of the competent courts in Paschim Medinipur, West
                Bengal, India.
              </p>
            </section>
          </article>

          <aside className={styles.sidebar}>
            <div className={styles.sideCard}>
              <h3 className={styles.sideTitle}>
                <FileText size={17} /> Quick Navigation
              </h3>
              <nav className={styles.tocLinks}>
                <a href="#acceptance" className={styles.tocLink}>1. Acceptance &amp; Entity</a>
                <a href="#services" className={styles.tocLink}>2. Services &amp; Pricing</a>
                <a href="#payments" className={styles.tocLink}>3. Payments &amp; Billing</a>
                <a href="#refunds" className={styles.tocLink}>4. Refund &amp; Cancellation</a>
                <a href="#ip-liability" className={styles.tocLink}>5. IP &amp; Governing Law</a>
              </nav>
            </div>

            <div className={styles.sideCard}>
              <h3 className={styles.sideTitle}>
                <ShieldCheck size={17} /> Company &amp; Support Details
              </h3>
              <div className={styles.contactStack}>
                <div>
                  <strong style={{ color: 'var(--color-text-primary)', display: 'block', marginBottom: 4 }}>
                    Saampark Technology and Research Private Limited
                  </strong>
                  <span>CIN: U58200WB2025PTC285223</span>
                </div>
                <a href={`mailto:${CONTACT.str.email}`} className={styles.contactRow}>
                  <Mail size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{CONTACT.str.email}</span>
                </a>
                <a href={CONTACT.str.tel1} className={styles.contactRow}>
                  <Phone size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>+91 {CONTACT.str.phone1} / {CONTACT.str.landline}</span>
                </a>
                <div className={styles.contactRow}>
                  <MapPin size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{CONTACT.group.address}</span>
                </div>
                <Link
                  href="/contact"
                  style={{
                    marginTop: 6,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '10px 14px',
                    borderRadius: 12,
                    background: 'var(--color-primary, #2563eb)',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: 13,
                    textDecoration: 'none',
                  }}
                >
                  Contact Support Team
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
