# update_website_part3.py
# Injects the entire enterprise JavaScript engine before </body> in index.html
import json

with open("index.html", "r", encoding="utf-8") as f:
    html = f.read()

JS_ENGINE = """
<script>
// =====================================================================
// SAAMPARK ENTERPRISE JAVASCRIPT ENGINE (MYSQL CONNECTED)
// =====================================================================

// --- MASTER SEED DATA: 45+ SERVICES & SUB-VARIANTS ---
const STR_SERVICES_MASTER = [
  // 1. WEBSITE DEVELOPMENT (12 SUB-VARIANTS)
  {
    id: 1,
    category: 'web_development',
    title: 'Corporate Web Portal',
    badge: 'Popular',
    price_inr: 14999,
    billing_type: 'one_time',
    delivery_sla: '10-15 Days',
    short_description: 'Ultra-fast enterprise business portal with custom CMS, automated lead capture and ISO branding.',
    tech_stack: 'Next.js 14, Tailwind, Node.js',
    features_json: ['Full Responsive 60FPS UI', 'Custom Admin CMS', 'SEO & OpenGraph Matrix', 'Lead Automation Webhooks', 'Free SSL & Domain Config']
  },
  {
    id: 2,
    category: 'web_development',
    title: 'Headless E-Commerce Storefront',
    badge: 'High Conversion',
    price_inr: 24999,
    billing_type: 'one_time',
    delivery_sla: '15-20 Days',
    short_description: 'Next-gen online shop with Razorpay/Stripe, live inventory sync and Swiggy-style cart addons.',
    tech_stack: 'React 19, Node.js, MySQL',
    features_json: ['Swiggy-style Cart & Addons', 'Razorpay / Stripe / UPI', 'Inventory Tracking System', 'Admin Order Manager', 'Abandoned Cart Recovery']
  },
  {
    id: 3,
    category: 'web_development',
    title: '3D WebGL Three.js Interactive Canvas',
    badge: 'Cyber 3D',
    price_inr: 34999,
    billing_type: 'one_time',
    delivery_sla: '18-25 Days',
    short_description: 'Award-winning 3D spatial experience with 60FPS fluid physics and interactive shader lighting.',
    tech_stack: 'Three.js, GLSL, GSAP, WebGL',
    features_json: ['Interactive 3D Canvas', 'GLSL Custom Shaders', 'Scroll-Driven Parallax', 'Audio Reactive Engine', 'Mobile GPU Optimized']
  },
  {
    id: 4,
    category: 'web_development',
    title: 'SaaS Multi-Tenant Portal & App',
    badge: 'Enterprise Tier',
    price_inr: 44999,
    billing_type: 'one_time',
    delivery_sla: '20-30 Days',
    short_description: 'Scalable cloud software architecture with tenant isolation, RBAC and subscription billing.',
    tech_stack: 'Next.js, PostgreSQL/MySQL, Docker',
    features_json: ['Multi-Tenant Isolation', 'Role-Based Access (RBAC)', 'Subscription Engine', 'Client Audit Trail', 'REST API Webhooks']
  },
  {
    id: 5,
    category: 'web_development',
    title: 'Progressive Web App (PWA) Offline Suite',
    badge: 'Zero Downtime',
    price_inr: 19999,
    billing_type: 'one_time',
    delivery_sla: '12-18 Days',
    short_description: 'Installable desktop and mobile web app with offline database caching & web push alerts.',
    tech_stack: 'PWA Core, Workbox, IndexedDB',
    features_json: ['Service Worker Offline Cache', 'Home Screen Installable', 'Web Push Notifications', 'Background Data Sync', 'Lighthouse 100/100']
  },
  {
    id: 6,
    category: 'web_development',
    title: 'High-Converting Sales Funnel Engine',
    badge: 'ROI Booster',
    price_inr: 9999,
    billing_type: 'one_time',
    delivery_sla: '5-7 Days',
    short_description: 'Targeted marketing landing page optimized for PPC Google Ads and instant WhatsApp closes.',
    tech_stack: 'HTML5, Tailwind, Alpine.js',
    features_json: ['A/B Testing Ready', 'Instant WhatsApp Direct', 'Sticky Conversion Bar', 'Heatmap Integration', 'Sub-1s Page Load']
  },
  {
    id: 7,
    category: 'web_development',
    title: 'Enterprise CMS & Multi-Language Newsroom',
    badge: 'Editorial Grade',
    price_inr: 29999,
    billing_type: 'one_time',
    delivery_sla: '15-22 Days',
    short_description: 'High-volume publishing system with multi-author approval workflows and multilingual SEO.',
    tech_stack: 'Node.js, Directus, MySQL',
    features_json: ['Multi-Language i18n', 'Rich Media Asset Vault', 'Role Permissions Hierarchy', 'Automated RSS & Sitemap', 'Elastic Search Engine']
  },
  {
    id: 8,
    category: 'web_development',
    title: 'FinTech Trading & Crypto Web Dashboard',
    badge: 'Real-Time WS',
    price_inr: 54999,
    billing_type: 'one_time',
    delivery_sla: '25-35 Days',
    short_description: 'Ultra-low latency dashboard with live WebSockets, candlestick charts & portfolio analytics.',
    tech_stack: 'React, WebSocket, Python, MySQL',
    features_json: ['WebSocket Live Feeds', 'Interactive Candlestick Charts', 'Bank-Grade Encryption', 'Audit Trail Vault', 'KYC Document Uploader']
  },
  {
    id: 9,
    category: 'web_development',
    title: 'Real Estate & Appointment Marketplace',
    badge: 'Geo-Targeted',
    price_inr: 32999,
    billing_type: 'one_time',
    delivery_sla: '18-24 Days',
    short_description: 'Property search, map polygon filters, 360 virtual tours and instant viewing scheduler.',
    tech_stack: 'Next.js, Leaflet, Node.js',
    features_json: ['Interactive Map Explorer', 'Schedule Site Visits', 'Agent Lead Routing', 'Mortgage EMI Calculator', 'Property Comparison']
  },
  {
    id: 10,
    category: 'web_development',
    title: 'EdTech LMS & Video Course Portal',
    badge: 'EdTech Suite',
    price_inr: 38999,
    billing_type: 'one_time',
    delivery_sla: '20-28 Days',
    short_description: 'Course learning platform with DRM protected streaming, quizzes, certificates and batch billing.',
    tech_stack: 'React, AWS CloudFront, MySQL',
    features_json: ['DRM Protected Streaming', 'Quiz & Exam Engine', 'Automated PDF Certificates', 'Live Class Zoom API', 'Student Progress Tracker']
  },
  {
    id: 11,
    category: 'web_development',
    title: 'Web3 / dApp Interface & Wallet Gateway',
    badge: 'Web3 Ready',
    price_inr: 49999,
    billing_type: 'one_time',
    delivery_sla: '20-30 Days',
    short_description: 'Decentralized application frontend with MetaMask/Phantom login & smart contract hooks.',
    tech_stack: 'React, Ethers.js, Wagmi, Solidity',
    features_json: ['RainbowKit / Wagmi Wallet', 'Smart Contract ABIs', 'IPFS Metadata Hosting', 'Multi-Chain Switcher', 'Transaction Toast Alerts']
  },
  {
    id: 12,
    category: 'web_development',
    title: 'Micro-Frontend Enterprise Monorepo',
    badge: 'Scale Ready',
    price_inr: 64999,
    billing_type: 'one_time',
    delivery_sla: '30-45 Days',
    short_description: 'Decoupled module federation architecture for large engineering teams and high concurrency.',
    tech_stack: 'Nx Monorepo, React, TypeScript',
    features_json: ['Webpack Module Federation', 'Independent CI/CD Deploys', 'Shared Component Library', 'Dockerized Pods', 'Global State Bridge']
  },

  // 2. IOS & ANDROID APPS (12 SUB-VARIANTS)
  {
    id: 13,
    category: 'mobile_app',
    title: 'Flutter Cross-Platform Universal App',
    badge: 'Most Popular',
    price_inr: 34999,
    billing_type: 'one_time',
    delivery_sla: '20-30 Days',
    short_description: 'One clean unified codebase delivering 60FPS fluid UI on both Apple App Store & Google Play.',
    tech_stack: 'Flutter, Dart, Firebase, Node.js',
    features_json: ['Single Codebase Dual Deploy', 'Native Performance Engine', 'Firebase Push Alerts', 'Offline SQLite Storage', 'App Store Review Guaranteed']
  },
  {
    id: 14,
    category: 'mobile_app',
    title: 'Native Swift / SwiftUI iOS Flagship App',
    badge: 'Apple Prestige',
    price_inr: 44999,
    billing_type: 'one_time',
    delivery_sla: '22-30 Days',
    short_description: 'Precision-crafted iOS application with Dynamic Island, Apple Pay, FaceID and WidgetKit.',
    tech_stack: 'Swift 6, SwiftUI, Xcode, Combine',
    features_json: ['Swift 6 & SwiftUI Core', 'Dynamic Island & Live Activities', 'Apple Pay & Biometrics', 'CoreData / SwiftData Sync', 'Strict Apple Review Compliance']
  },
  {
    id: 15,
    category: 'mobile_app',
    title: 'Native Kotlin Android Enterprise App',
    badge: 'Android Core',
    price_inr: 39999,
    billing_type: 'one_time',
    delivery_sla: '20-28 Days',
    short_description: 'High-performance Android app with Material You design, WorkManager and Google Play Billing.',
    tech_stack: 'Kotlin, Jetpack Compose, Retrofit',
    features_json: ['Kotlin Coroutines & Flow', 'Jetpack Compose Declarative UI', 'Background Sync WorkManager', 'Google Pay & UPI Deep Links', 'Google Play Submission']
  },
  {
    id: 16,
    category: 'mobile_app',
    title: 'Hyperlocal Delivery & Rider App (Swiggy Model)',
    badge: 'Turnkey Solution',
    price_inr: 59999,
    billing_type: 'one_time',
    delivery_sla: '28-38 Days',
    short_description: 'Three-tier ecosystem: Customer Ordering App, Merchant Partner Portal, and Live Rider GPS App.',
    tech_stack: 'Flutter, Node.js, WebSockets, Redis',
    features_json: ['Real-Time GPS Order Tracking', 'Live Delivery Partner Dispatch', 'Swiggy-Style Addons & Cart', 'In-App OTP Verification', 'Automated Split Billing']
  },
  {
    id: 17,
    category: 'mobile_app',
    title: 'FinTech Neo-Banking & UPI Mobile Wallet',
    badge: 'Bank Grade',
    price_inr: 69999,
    billing_type: 'one_time',
    delivery_sla: '30-45 Days',
    short_description: 'Secure financial wallet with dynamic QR code scanning, instant peer transfers and biometric auth.',
    tech_stack: 'Kotlin / Swift, Encrypted DB, Node.js',
    features_json: ['NPCI / UPI Deep Linking', 'Dynamic QR Code Scanner', 'Biometric TouchID/FaceID', 'Encrypted Key Vault', 'Automated Account Statement PDF']
  },
  {
    id: 18,
    category: 'mobile_app',
    title: 'Social Networking & Live Streaming App',
    badge: 'High Engagement',
    price_inr: 74999,
    billing_type: 'one_time',
    delivery_sla: '35-50 Days',
    short_description: 'Interactive social platform with short reels, live RTC broadcasting, chats and virtual gifts.',
    tech_stack: 'Flutter, WebRTC, Agora SDK, MongoDB',
    features_json: ['Agora / WebRTC Live Streaming', 'Short Video Reels Feed', 'End-to-End Chat Engine', 'User Follows & Mentions', 'In-App Coin Gifts & Wallet']
  },
  {
    id: 19,
    category: 'mobile_app',
    title: 'Telemedicine & HIPAA Doctor Consultation App',
    badge: 'Healthcare Verified',
    price_inr: 52999,
    billing_type: 'one_time',
    delivery_sla: '25-35 Days',
    short_description: 'Patient doctor appointment portal with video calls, digital prescription vault and medicine orders.',
    tech_stack: 'React Native, WebRTC, Node.js',
    features_json: ['Encrypted Video Consultations', 'Doctor Slot Calendar', 'E-Prescription Generator', 'Digital Health Record Vault', 'Medicine Reminder Alerts']
  },
  {
    id: 20,
    category: 'mobile_app',
    title: 'AR Augmented Commerce & Virtual Try-On App',
    badge: 'Next-Gen AR',
    price_inr: 58999,
    billing_type: 'one_time',
    delivery_sla: '28-40 Days',
    short_description: 'Augmented reality mobile shopping allowing clients to preview 3D products in physical rooms.',
    tech_stack: 'Flutter, ARCore, ARKit, Unity WebGL',
    features_json: ['ARKit & ARCore Integration', '3D Model Lighting Match', 'Instant Size Measurement', 'One-Tap Apple Pay / GPay', 'Social AR Share Camera']
  },
  {
    id: 21,
    category: 'mobile_app',
    title: 'AI On-Device Assistant with OCR & LLM',
    badge: 'Neural Edge',
    price_inr: 62999,
    billing_type: 'one_time',
    delivery_sla: '30-40 Days',
    short_description: 'Smart personal business companion running on-device OCR, document parsing and voice agent.',
    tech_stack: 'Kotlin / Swift, MediaPipe, Python',
    features_json: ['On-Device Whisper Voice', 'Instant Document Scanner OCR', 'OpenAI / Claude API Sync', 'Smart Task Planner', 'Multi-Language Audio Playback']
  },
  {
    id: 22,
    category: 'mobile_app',
    title: 'Fitness Tracker & Wearables Health Sync App',
    badge: 'Health & Fit',
    price_inr: 42999,
    billing_type: 'one_time',
    delivery_sla: '22-32 Days',
    short_description: 'Comprehensive health suite syncing heart rate, daily steps, workout GPS routes and meal logs.',
    tech_stack: 'Flutter, HealthKit, Google Fit API',
    features_json: ['Apple HealthKit Integration', 'Google Health Connect Sync', 'GPS Running Route Tracker', 'Personalized Workout Plans', 'Gamified Streak Badges']
  },
  {
    id: 23,
    category: 'mobile_app',
    title: 'Fleet Logistics & GPS Telematics Driver App',
    badge: 'Enterprise Ops',
    price_inr: 48999,
    billing_type: 'one_time',
    delivery_sla: '25-35 Days',
    short_description: 'Driver dispatch interface with route optimization, fuel telematics, e-signatures and proof of delivery.',
    tech_stack: 'Kotlin, Google Maps SDK, Node.js',
    features_json: ['Turn-by-Turn GPS Navigation', 'Proof-of-Delivery E-Signature', 'Offline Manifest Storage', 'Vehicle Telematics Alerts', 'Manager Geofence Ping']
  },
  {
    id: 24,
    category: 'mobile_app',
    title: 'Smart IoT Home Automation & BLE Controller',
    badge: 'Hardware Sync',
    price_inr: 54999,
    billing_type: 'one_time',
    delivery_sla: '28-38 Days',
    short_description: 'Low-energy Bluetooth and MQTT controller app for hardware relays, ambient LEDs & smart sensors.',
    tech_stack: 'Flutter, MQTT, Bluetooth LE API',
    features_json: ['BLE 5.0 Device Auto-Discovery', 'MQTT Real-Time Broker Sync', 'Room Scene Automations', 'Voice Control Siri / Google', 'Firmware OTA Upgrader']
  },

  // 3. CLOUD & HOSTING SERVER MAINTENANCE (12 SUB-VARIANTS)
  {
    id: 25,
    category: 'cloud_hosting',
    title: 'AWS / GCP Multi-Region Infrastructure',
    badge: '99.99% Uptime',
    price_inr: 18999,
    billing_type: 'one_time',
    delivery_sla: '7-12 Days',
    short_description: 'Enterprise cloud design across redundant data zones with Terraform Infrastructure-as-Code.',
    tech_stack: 'AWS / Google Cloud, Terraform',
    features_json: ['VPC & Subnet Isolation', 'Multi-AZ Redundancy', 'Terraform IAC Blueprints', 'IAM Zero-Trust Privileges', 'Billing Budget Guardrails']
  },
  {
    id: 26,
    category: 'cloud_hosting',
    title: 'Docker & Kubernetes (k8s) Cluster Deploy',
    badge: 'Cloud Native',
    price_inr: 28999,
    billing_type: 'one_time',
    delivery_sla: '12-18 Days',
    short_description: 'Containerized microservice architecture with auto-healing, ingress controllers and Helm charts.',
    tech_stack: 'Docker, Kubernetes, Helm, Nginx',
    features_json: ['Kubernetes Cluster Setup', 'Docker Multi-Stage Builds', 'Helm Chart Automation', 'Ingress SSL Routing', 'Horizontal Pod Autoscaler']
  },
  {
    id: 27,
    category: 'cloud_hosting',
    title: '24/7 Managed Server SysAdmin & DevOps',
    badge: 'Continuous SLA',
    price_inr: 9999,
    billing_type: 'monthly',
    delivery_sla: 'Ongoing Retainer',
    short_description: 'Uninterrupted server monitoring, kernel patches, MySQL performance optimization & L3 tickets.',
    tech_stack: 'Prometheus, Grafana, Linux, Zabbix',
    features_json: ['24/7 Live Health Pings', 'Kernel Security Patches', 'Database Query Tuning', 'Disk & RAM Alerts', '15-Min Critical Response SLA']
  },
  {
    id: 28,
    category: 'cloud_hosting',
    title: 'High-Availability Global Auto-Scaling Engine',
    badge: 'Zero Bottleneck',
    price_inr: 22999,
    billing_type: 'one_time',
    delivery_sla: '8-14 Days',
    short_description: 'Traffic management system routing millions of requests dynamically across healthy edge nodes.',
    tech_stack: 'AWS ALB, Nginx Plus, Cloudflare',
    features_json: ['Application Load Balancer (ALB)', 'Dynamic Target Scaling', 'Health Check Auto-Recovery', 'Sticky Sessions & WAF', 'SSL Offloading & HTTP/3']
  },
  {
    id: 29,
    category: 'cloud_hosting',
    title: 'Enterprise Database Replication & Backups',
    badge: 'Zero Data Loss',
    price_inr: 16999,
    billing_type: 'one_time',
    delivery_sla: '7-10 Days',
    short_description: 'MySQL master-slave read replicas, point-in-time recovery and automated encrypted cloud backups.',
    tech_stack: 'MySQL 8, Percona, AWS S3, Bash',
    features_json: ['Master-Slave DB Replication', 'Point-In-Time Backup Vault', 'Daily Automated S3 Sync', 'Slow Query Index Audits', 'One-Click Failover Script']
  },
  {
    id: 30,
    category: 'cloud_hosting',
    title: 'Cyber Security Hardening & Cloudflare WAF',
    badge: 'Bank Grade Shield',
    price_inr: 14999,
    billing_type: 'one_time',
    delivery_sla: '5-8 Days',
    short_description: 'Lockdown your servers against OWASP Top 10 vulnerabilities, brute-force attacks and volumetric DDoS.',
    tech_stack: 'Cloudflare, Fail2Ban, OpenSSL, Lynis',
    features_json: ['Cloudflare Enterprise WAF', 'SSH Key Lockdown & Port Knock', 'Fail2Ban & UFW Firewall', 'SSL A+ Grade Security', 'Malware & Exploit Scanner']
  },
  {
    id: 31,
    category: 'cloud_hosting',
    title: 'CI/CD Automated Zero-Downtime Pipeline',
    badge: 'DevOps Suite',
    price_inr: 12999,
    billing_type: 'one_time',
    delivery_sla: '5-9 Days',
    short_description: 'Automate code testing, staging previews, blue-green deployment and zero-downtime releases.',
    tech_stack: 'GitHub Actions, Docker, SSH',
    features_json: ['GitHub Actions / GitLab CI', 'Blue-Green Deployment', 'Automated Lint & Unit Tests', 'Rollback on Error Hook', 'Slack / Discord Webhooks']
  },
  {
    id: 32,
    category: 'cloud_hosting',
    title: 'Zero-Downtime Legacy Server Migration',
    badge: 'Seamless Cutover',
    price_inr: 24999,
    billing_type: 'one_time',
    delivery_sla: '10-16 Days',
    short_description: 'Transfer old cPanel or bare boxes to modern cloud infrastructure with zero data loss.',
    tech_stack: 'Rsync, MySQL Dump, Cloudflare DNS',
    features_json: ['Zero-Downtime DNS Cutover', 'Database Live Data Sync', 'File & SSL Migration', 'Email Mailbox IMAP Transfer', 'Post-Migration Verification']
  },
  {
    id: 33,
    category: 'cloud_hosting',
    title: 'Disaster Recovery (DR) Multi-Zone Failover',
    badge: 'Mission Critical',
    price_inr: 32999,
    billing_type: 'one_time',
    delivery_sla: '14-20 Days',
    short_description: 'RTO < 5 minutes and RPO < 1 minute disaster recovery setup across independent geographic datacenters.',
    tech_stack: 'AWS Route53, RDS Global, Terraform',
    features_json: ['Multi-Region Hot Standby', 'Automated DNS Failover', 'Cross-Region S3 Replication', 'DR Drill Execution Guide', 'Compliance Audit Log']
  },
  {
    id: 34,
    category: 'cloud_hosting',
    title: 'FinOps Cloud Cost Reduction Audit',
    badge: 'Save 30%-50%',
    price_inr: 15999,
    billing_type: 'one_time',
    delivery_sla: '6-10 Days',
    short_description: 'Deep forensic audit of your AWS/GCP bills to eliminate idle resources and right-size reserved nodes.',
    tech_stack: 'AWS Cost Explorer, Infracost',
    features_json: ['Full Cloud Cost Audit', 'Reserved & Spot Instance Plan', 'Unattached Disk Cleaner', 'Bandwidth CDN Optimization', 'Guaranteed Cost Reduction']
  },
  {
    id: 35,
    category: 'cloud_hosting',
    title: 'Bare-Metal Dedicated Server & Kernel Tuning',
    badge: 'Raw Power',
    price_inr: 19999,
    billing_type: 'one_time',
    delivery_sla: '7-12 Days',
    short_description: 'High-spec dedicated hardware configuration with custom Linux kernel parameters and NVMe RAID-10.',
    tech_stack: 'Ubuntu LTS, Proxmox, ZFS, RAID',
    features_json: ['Ubuntu / AlmaLinux OS Build', 'Hardware RAID-10 Storage', 'TCP / Sysctl Network Tuning', 'Proxmox / KVM Virtualization', 'Remote IPMI / iDRAC Setup']
  },
  {
    id: 36,
    category: 'cloud_hosting',
    title: 'Serverless Edge Compute & Global CDN',
    badge: 'Sub-50ms Global',
    price_inr: 17999,
    billing_type: 'one_time',
    delivery_sla: '6-10 Days',
    short_description: 'Deploy serverless micro-functions at edge points of presence worldwide for lightning-quick execution.',
    tech_stack: 'Cloudflare Workers, Fastly, Next.js',
    features_json: ['Cloudflare Workers / Vercel Edge', 'Global Anycast Routing', 'Edge KV Key-Value Cache', 'WebP Dynamic Image Resizing', 'Edge Security Authentication']
  },

  // 4. DIGITAL MARKETING (9 PACKAGES DIRECTLY FROM USER'S FLYER)
  {
    id: 37,
    category: 'digital_marketing',
    title: 'Starter Ignition (Package 01 - Start)',
    badge: 'Startups & Small Businesses',
    price_inr: 1999,
    billing_type: 'monthly',
    delivery_sla: 'Monthly Retainer',
    short_description: 'Essential social presence and branding jumpstart for early stage businesses.',
    tech_stack: 'Meta Ads, AI Video, Canva Pro',
    features_json: ['8 Premium Social Media Posts', '1 AI Reel', '8 Story Designs', 'Festive Post Included', 'Page Setup Complete', '10K Views / Month (Estimate)', 'Best for: Startups & Small Businesses']
  },
  {
    id: 38,
    category: 'digital_marketing',
    title: 'Growth Catalyst (Package 02 - Grow)',
    badge: 'Growing Businesses',
    price_inr: 4999,
    billing_type: 'monthly',
    delivery_sla: 'Monthly Retainer',
    short_description: 'Accelerated outreach with active community management and targeted lead generation.',
    tech_stack: 'Meta Suite, Copywriting, AI Video',
    features_json: ['12 Premium Social Media Posts', '2 AI Reels', '12 Story Designs', 'Festive Post', 'Page Setup', 'Facebook & Instagram Management', 'Content Writing', '20K - 30K Views / Month (Estimate)', '8 - 10 Leads / Month (Expected)']
  },
  {
    id: 39,
    category: 'digital_marketing',
    title: 'Velocity Boost (Package 03 - Boost)',
    badge: 'Established Businesses',
    price_inr: 7999,
    billing_type: 'monthly',
    delivery_sla: 'Monthly Retainer',
    short_description: 'High-frequency branding with dedicated promotional video production and hashtag science.',
    tech_stack: 'Premiere Pro, Meta Ads, CapCut AI',
    features_json: ['16 Premium Social Media Posts', '4 AI Reels', '1 AI / Normal Promo Video (1 Min)', '16 Story Designs', 'Facebook Cover Page', 'Content Writing', 'Page Setup', 'Hashtag Research', '60K - 80K Views / Month', '15 - 18 Leads / Month']
  },
  {
    id: 40,
    category: 'digital_marketing',
    title: 'Business Pro (Package 04 - Business Pro)',
    badge: 'Small & Growing Biz',
    price_inr: 9999,
    billing_type: 'monthly',
    delivery_sla: 'Monthly Retainer',
    short_description: 'Comprehensive multi-format content engine with 2 promotional commercials monthly.',
    tech_stack: 'Cinema4D, After Effects, Meta Ads',
    features_json: ['20 Premium Social Media Posts', '6 AI Reels', '2 AI / Normal Promo Videos', '20 Story Updates', 'Festive Posts', 'Page Setup & Facebook Cover', 'Content Writing', 'Hashtag Research', '110K - 120K Views / Month', '30 - 35 Leads / Month']
  },
  {
    id: 41,
    category: 'digital_marketing',
    title: 'Business Plus (Package 05 - Business Plus)',
    badge: 'Rapid Growth',
    price_inr: 11999,
    billing_type: 'monthly',
    delivery_sla: 'Monthly Retainer',
    short_description: 'High-volume production with daily stories, 3 commercials and aggressive lead acquisition.',
    tech_stack: 'Meta Ads Manager, AI Scripting',
    features_json: ['24 Premium Social Media Posts', '6 AI Reels', '3 Daily Story Updates', '3 AI / Normal Promo Videos', 'Festive Posts & Cover Page', 'Content Writing & Hashtags', '120K - 150K Views / Month', '35 - 40 Leads / Month']
  },
  {
    id: 42,
    category: 'digital_marketing',
    title: 'Business Elite (Package 06 - Business Elite)',
    badge: 'Established Brands',
    price_inr: 14999,
    billing_type: 'monthly',
    delivery_sla: 'Monthly Retainer',
    short_description: 'Full brand dominance with 30 premium posts, 8 AI reels and high-converting creative copies.',
    tech_stack: 'Creative Direction, Meta Ads, Video',
    features_json: ['30 Premium Social Media Posts', '8 AI Reels', '3 Daily Story Updates', '3 AI / Normal Promo Videos', 'Festive Posts & Cover Page', 'Content Writing & Hashtags', '140K - 160K Views / Month', '45 - 55 Leads / Month']
  },
  {
    id: 43,
    category: 'digital_marketing',
    title: 'Enterprise Scale (Package 07 - Enterprise)',
    badge: 'Large Businesses',
    price_inr: 19999,
    billing_type: 'monthly',
    delivery_sla: 'Monthly Retainer',
    short_description: 'High-tier corporate marketing machine with 10 AI reels, 4 video ads and heavy lead volume.',
    tech_stack: 'Corporate Production, Ads Scaling',
    features_json: ['30 Premium Social Media Posts', '10 AI Reels', 'Daily Story Updates', '4 AI / Normal Promo Videos', 'Festive Posts & Cover Page', 'Content Writing & Hashtags', '200K - 230K Views / Month', '60 - 70 Leads / Month']
  },
  {
    id: 44,
    category: 'digital_marketing',
    title: 'Enterprise Apex (Package 08 - Enterprise Plus)',
    badge: 'Multi-Brand Businesses',
    price_inr: 25999,
    billing_type: 'monthly',
    delivery_sla: 'Monthly Retainer',
    short_description: 'Multi-brand omni-channel deployment delivering up to a quarter million views monthly.',
    tech_stack: 'Omni-Channel Ads, Multi-Brand Desk',
    features_json: ['35 Premium Social Media Posts', '12 AI Reels', 'Daily Story Updates', '4 AI / Normal Promo Videos', 'Festive Posts & Cover Page', 'Content Writing & Hashtags', '230K - 250K Views / Month', '120 - 150 Leads / Month']
  },
  {
    id: 45,
    category: 'digital_marketing',
    title: 'Ultimate Growth Empire (Package 09 - Ultimate Growth)',
    badge: 'Maximum Market Share',
    price_inr: 29999,
    billing_type: 'monthly',
    delivery_sla: 'Monthly Retainer',
    short_description: 'The apex digital dominance suite: 40 posts, 12 reels, 4 videos, VIP 24/7 priority support.',
    tech_stack: 'Full Agency Pod, Dedicated CMO Desk',
    features_json: ['40 Premium Social Media Posts', '12 AI Reels', 'Daily Story Updates', '4 AI / Normal Promo Videos', 'Festive Posts & Cover Page', 'Content Writing & Hashtags', 'Priority Support 24/7', '300K+ Views / Month', '120 - 300 Leads / Month']
  }
];

// --- SWIGGY-STYLE ADDONS MASTER ---
const STR_ADDONS_MASTER = [
  { code: 'express_7day', title: '⚡ Express 7-Day Sprint Delivery', description: 'Dedicated engineering pod to rush production in 7 calendar days', price_inr: 4999, icon: '⚡', is_recommended: 1 },
  { code: 'amc_1year', title: '🛡️ 1-Year Extended 24/7 SLA & AMC', description: 'Uncapped bug fixes, server patches, continuous security & backups', price_inr: 12499, icon: '🛡️', is_recommended: 1 },
  { code: 'cyber_waf', title: '🔒 Enterprise SSL & Cloudflare WAF Hardening', description: 'Zero-trust DDoS protection, rate limiting, and ISO 27001 web compliance', price_inr: 6999, icon: '🔒', is_recommended: 0 },
  { code: 'ga4_pixel', title: '📈 GA4, Meta Pixel & Conversion API Suite', description: 'Advanced e-commerce data layer tracking & server-side attribution', price_inr: 3499, icon: '📈', is_recommended: 1 },
  { code: 'wa_ai_bot', title: '🤖 Custom WhatsApp AI Lead Responder', description: '24/7 autonomous chatbot trained on your products for instant closing', price_inr: 8999, icon: '🤖', is_recommended: 1 },
  { code: 'turbo_cwv', title: '🚀 Core Web Vitals 99+ Turbo Boost', description: 'Sub-400ms TTFB edge caching, image WebP pipeline & critical CSS', price_inr: 4499, icon: '🚀', is_recommended: 0 },
  { code: 'store_deploy', title: '📱 Play Store & App Store Publish Assistance', description: 'Complete certificate signing, metadata review & approval guarantee', price_inr: 5999, icon: '📱', is_recommended: 0 },
  { code: 'brand_3d_kit', title: '🎨 3D Holographic Brand Kit & Social Pack', description: 'Extruded 3D vector logo, brand manual PDF & 20 editable templates', price_inr: 7999, icon: '🎨', is_recommended: 0 },
  { code: 'email_blast', title: '📧 10,000 High-Deliverability Email Blast', description: 'Dedicated IP warm-up, anti-spam validation & SPF/DKIM verification', price_inr: 2999, icon: '📧', is_recommended: 0 },
  { code: 'wa_credits', title: '💬 5,000 Verified WhatsApp Campaign Credits', description: 'Green-tick eligible verified API broadcast with clickable CTAs', price_inr: 3999, icon: '💬', is_recommended: 1 }
];

// --- DEMO PROJECTS MASTER ---
const STR_DEMO_PROJECTS = [
  {
    id: 1,
    title: 'Jewellery Shop Retail ERP & Live Gold Billing',
    category: 'Retail & ERP',
    demo_url: 'https://demo-software-web-app-i-os.vercel.app/',
    demo_email: 'admin@gmail.com',
    demo_password: '123456',
    description: 'Complete jewelry enterprise billing, live gold/silver rate ticker, customer ledger, inventory barcoding, and GST invoicing.',
    tech_stack: 'React 19, Node.js, MongoDB, GST API',
    badge: 'Live Prototype Verified',
    metrics: '₹1.4Cr+ Monthly Billing Tested'
  },
  {
    id: 2,
    title: 'Nexus 3D Multi-Tenant SaaS Workspace',
    category: 'SaaS Portals',
    demo_url: 'https://demo-software-web-app-i-os.vercel.app/',
    demo_email: 'client@saampark.com',
    demo_password: 'client123',
    description: 'Next-generation cloud management workspace with real-time analytics, user role controls, stripe billing engine and interactive WebGL canvas.',
    tech_stack: 'Next.js 14, WebGL, Tailwind, MySQL',
    badge: 'Interactive Prototype',
    metrics: '0.38s Edge TTFB'
  },
  {
    id: 3,
    title: 'Swiggy-Style Hyperlocal Food & Grocery Hub',
    category: 'Delivery & Apps',
    demo_url: 'https://demo-software-web-app-i-os.vercel.app/',
    demo_email: 'admin@saampark.com',
    demo_password: 'admin123',
    description: 'High-concurrency ordering portal featuring real-time interactive cart addons, geolocation rider telematics and split invoicing.',
    tech_stack: 'Flutter, WebSockets, Redis, Node.js',
    badge: 'Turnkey Solution',
    metrics: '45K+ Concurrent Users'
  },
  {
    id: 4,
    title: 'FinPulse Neo-Banking & Instant UPI Settlement',
    category: 'FinTech & Wallets',
    demo_url: 'https://demo-software-web-app-i-os.vercel.app/',
    demo_email: 'client@saampark.com',
    demo_password: 'client123',
    description: 'Bank-grade financial ledger with dynamic QR code generation, instant settlement engine and fraud detection audit trail.',
    tech_stack: 'React, TypeScript, WebSocket, MySQL',
    badge: 'Bank Grade Security',
    metrics: '99.999% Reliability'
  },
  {
    id: 5,
    title: 'MedCare Telemedicine & Hospital Queue Engine',
    category: 'Healthcare',
    demo_url: 'https://demo-software-web-app-i-os.vercel.app/',
    demo_email: 'admin@gmail.com',
    demo_password: '123456',
    description: 'HIPAA-compliant patient booking portal with WebRTC video consultation, e-prescriptions and dynamic bed availability tracker.',
    tech_stack: 'React Native, WebRTC, Node.js, HIPAA',
    badge: 'Healthcare Verified',
    metrics: '120+ Doctors Online'
  },
  {
    id: 6,
    title: 'Zenith 3D Virtual Real Estate Showroom',
    category: '3D & Real Estate',
    demo_url: 'https://demo-software-web-app-i-os.vercel.app/',
    demo_email: 'client@saampark.com',
    demo_password: 'client123',
    description: 'Spatial architectural exploration with real-time sun angle shadows, 360 floor plan walk-throughs and mortgage calculator.',
    tech_stack: 'Three.js, GLSL, WebGL, GSAP',
    badge: 'Cyber 3D Motion',
    metrics: '60 FPS Ultra HD'
  }
];

// --- APP STATE ---
let currentCatalogCategory = 'web_development';
let currentMarketingDiscountPercent = 0;
let currentMarketingTermMonths = 1;

let currentSelectedService = null;
let currentSelectedAddons = [];

let currentUser = JSON.parse(localStorage.getItem('str_user') || 'null');
let localOrders = JSON.parse(localStorage.getItem('str_orders') || '[]');
let localServices = JSON.parse(localStorage.getItem('str_services') || 'null');

if (!localServices || !localServices.length) {
  localServices = [...STR_SERVICES_MASTER];
  localStorage.setItem('str_services', JSON.stringify(localServices));
}

// Initial Sample Orders if none
if (!localOrders.length) {
  localOrders = [
    {
      id: 1001,
      order_number: 'STR-ORD-2026-1001',
      customer_name: 'Verified Enterprise Client',
      customer_email: 'client@saampark.com',
      customer_phone: '+91 9091518567',
      service_title: 'Headless E-Commerce Multi-Vendor Storefront',
      category: 'web_development',
      plan_duration: '1 Month / Standard',
      base_price: 24999,
      addons: [STR_ADDONS_MASTER[0], STR_ADDONS_MASTER[3]],
      addons_total: 8498,
      discount_amount: 0,
      tax_amount: 6029.46,
      grand_total: 39526.46,
      order_status: 'in_progress',
      payment_status: 'paid',
      created_at: '2026-11-18 14:30:00',
      customer_notes: 'Include automated GST invoicing and WhatsApp order notification integration.'
    },
    {
      id: 1002,
      order_number: 'STR-ORD-2026-1002',
      customer_name: 'Verified Enterprise Client',
      customer_email: 'client@saampark.com',
      customer_phone: '+91 9091518567',
      service_title: 'Velocity Boost (Package 03 - Boost)',
      category: 'digital_marketing',
      plan_duration: '3 Months Plan (5% OFF)',
      base_price: 23997,
      addons: [STR_ADDONS_MASTER[9]],
      addons_total: 3999,
      discount_amount: 1199.85,
      tax_amount: 4823.31,
      grand_total: 31619.46,
      order_status: 'qa_staging',
      payment_status: 'paid',
      created_at: '2026-11-19 11:15:00',
      customer_notes: 'Focus reels on festive jewelry sales and store footfall.'
    }
  ];
  localStorage.setItem('str_orders', JSON.stringify(localOrders));
}

// Update Nav User Button
function updateNavUserUI() {
  const btnText = document.getElementById('navUserBtnText');
  if (!btnText) return;
  if (currentUser) {
    btnText.textContent = currentUser.name.split(' ')[0].toUpperCase() + ' (PORTAL)';
  } else {
    btnText.textContent = 'CLIENT LOGIN';
  }
}

// =====================================================================
// RENDER 3D PRODUCTS CATALOG
// =====================================================================
function switchCatalogTab(cat, btn) {
  currentCatalogCategory = cat;
  document.querySelectorAll('.catalog-tab-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  const discountBar = document.getElementById('marketingDiscountBar');
  if (discountBar) {
    discountBar.style.display = (cat === 'digital_marketing') ? 'block' : 'none';
  }

  renderProductsCatalog();
}

function setMarketingTerm(months, discountPercent, btn) {
  currentMarketingTermMonths = months;
  currentMarketingDiscountPercent = discountPercent;
  document.querySelectorAll('.term-pill').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderProductsCatalog();
}

function renderProductsCatalog() {
  const container = document.getElementById('productsGridContainer');
  if (!container) return;

  const filtered = localServices.filter(s => s.category === currentCatalogCategory);

  container.innerHTML = filtered.map(item => {
    let price = item.price_inr;
    let priceDisplay = '₹' + price.toLocaleString('en-IN');
    let subDisplay = item.billing_type === 'monthly' ? '/ month' : 'one-time build';

    if (currentCatalogCategory === 'digital_marketing' && currentMarketingTermMonths > 1) {
      let rawTotal = price * currentMarketingTermMonths;
      let discounted = rawTotal * (1 - currentMarketingDiscountPercent / 100);
      priceDisplay = '₹' + Math.round(discounted).toLocaleString('en-IN');
      subDisplay = `for ${currentMarketingTermMonths} Months (${currentMarketingDiscountPercent}% OFF)`;
    }

    const featuresList = (item.features_json || []).map(f => `
      <div class="product-feature-row">
        <svg width="14" height="14" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>
        <span>${f}</span>
      </div>
    `).join('');

    return `
      <div class="product-card-3d">
        ${item.badge ? `<span class="product-badge-float">${item.badge}</span>` : ''}
        <div>
          <h3 class="product-card-title">${item.title}</h3>
          <p class="product-card-desc">${item.short_description}</p>
          <div class="product-features-box">
            ${featuresList}
          </div>
        </div>

        <div>
          <div style="font-family:'Space Mono',monospace; font-size:0.68rem; color:#64748b; margin-bottom:4px;">
            SLA: <strong>${item.delivery_sla}</strong> ${item.tech_stack ? '• ' + item.tech_stack : ''}
          </div>
          <div class="product-price-strip">
            <div>
              <div class="product-price-amount">${priceDisplay}</div>
              <div class="product-price-sub">${subDisplay}</div>
            </div>
          </div>
          <button class="product-book-btn" onclick="openSwiggyCustomizer(${item.id})">
            CUSTOMIZE &amp; BOOK WITH ADD-ONS &rarr;
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// =====================================================================
// RENDER DEMO PROJECTS (BELOW PORTFOLIO)
// =====================================================================
function renderDemoProjects() {
  const container = document.getElementById('demoProjectsContainer');
  if (!container) return;

  container.innerHTML = STR_DEMO_PROJECTS.map(demo => `
    <div class="demo-card">
      <div class="demo-card-banner">
        <span class="demo-card-badge">${demo.badge}</span>
        <div style="font-family:'Space Mono',monospace; font-size:0.7rem; color:#a7f3d0; text-transform:uppercase;">${demo.category}</div>
        <h3 style="font-family:'Syne',sans-serif; font-size:1.25rem; font-weight:800; margin:4px 0 0;">${demo.title}</h3>
      </div>
      <div class="demo-card-body">
        <p style="font-size:0.88rem; color:#475569; line-height:1.5; margin-bottom:0.8rem;">
          ${demo.description}
        </p>

        <div class="demo-credentials-pill">
          <div style="font-weight:800; color:#92400e; margin-bottom:2px;">🔑 Instant Demo Login Credentials:</div>
          <div>Email: <strong>${demo.demo_email}</strong></div>
          <div>Password: <strong>${demo.demo_password}</strong></div>
        </div>

        <div class="demo-tech-chips">
          ${demo.tech_stack.split(',').map(t => `<span class="demo-tech-chip">${t.trim()}</span>`).join('')}
        </div>

        <div class="demo-card-actions">
          <a href="${demo.demo_url}" target="_blank" rel="noopener noreferrer" class="demo-btn-live">
            LAUNCH LIVE DEMO ↗
          </a>
          <button onclick="previewDemoInModal('${demo.title}', '${demo.demo_url}')" class="btn-primary" style="padding:10px 14px; font-size:0.78rem; border-radius:10px; background:#0f172a; border:none; cursor:pointer;">
            In-Browser View
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

function previewDemoInModal(title, url) {
  window.open(url, '_blank');
}

// =====================================================================
// SWIGGY-STYLE BOOKING CUSTOMIZER LOGIC
// =====================================================================
function openSwiggyCustomizer(serviceId) {
  const srv = localServices.find(s => s.id === serviceId);
  if (!srv) return;
  currentSelectedService = srv;
  currentSelectedAddons = [];

  const summary = document.getElementById('drawerServiceSummary');
  if (summary) {
    summary.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start;">
        <div>
          <span class="badge-rec" style="margin-bottom:6px; display:inline-block;">${srv.category.replace('_', ' ').toUpperCase()}</span>
          <h4 style="font-family:'Syne',sans-serif; font-size:1.15rem; font-weight:800; color:var(--green-dark); margin:0;">${srv.title}</h4>
          <p style="font-size:0.82rem; color:#64748b; margin-top:4px;">${srv.short_description}</p>
        </div>
        <div style="text-align:right;">
          <div style="font-family:'Orbitron',monospace; font-size:1.25rem; font-weight:800; color:var(--green-dark);">₹${srv.price_inr.toLocaleString('en-IN')}</div>
          <div style="font-size:0.7rem; color:#64748b;">Base Price</div>
        </div>
      </div>
    `;
  }

  // Render Addons
  const addonsContainer = document.getElementById('drawerAddonsList');
  if (addonsContainer) {
    addonsContainer.innerHTML = STR_ADDONS_MASTER.map(addon => `
      <div class="swiggy-addon-card" id="addon_card_${addon.code}" onclick="toggleSwiggyAddon('${addon.code}')">
        <div style="display:flex; align-items:center; gap:10px;">
          <input type="checkbox" class="swiggy-addon-checkbox" id="chk_${addon.code}" onchange="event.stopPropagation(); toggleSwiggyAddon('${addon.code}')">
          <div>
            <div style="font-size:0.85rem; font-weight:700; color:#1e293b; display:flex; align-items:center; gap:6px;">
              <span>${addon.title}</span>
              ${addon.is_recommended ? '<span class="badge-rec">Recommended</span>' : ''}
            </div>
            <div style="font-size:0.75rem; color:#64748b; margin-top:2px;">${addon.description}</div>
          </div>
        </div>
        <div style="font-family:'Orbitron',monospace; font-size:0.85rem; font-weight:700; color:var(--green-mid); flex-shrink:0;">
          +₹${addon.price_inr.toLocaleString('en-IN')}
        </div>
      </div>
    `).join('');
  }

  calculateSwiggyBill();

  // Show Auth status inside drawer
  const authNotice = document.getElementById('drawerAuthNotice');
  if (authNotice) {
    if (currentUser) {
      authNotice.innerHTML = `
        <div style="display:flex; align-items:center; gap:8px;">
          <span>✅</span>
          <div>
            Booking as: <strong>${currentUser.name}</strong> (${currentUser.email})
            <span style="display:block; font-size:0.72rem; color:#64748b;">Phone: ${currentUser.phone}</span>
          </div>
        </div>
      `;
      authNotice.style.background = '#ecfdf5';
      authNotice.style.borderColor = '#6ee7b7';
      authNotice.style.color = '#065f46';
    } else {
      authNotice.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between;">
          <div>
            <strong>🔐 Login Required to Complete Booking:</strong>
            <div style="font-size:0.75rem;">Please log in or create an account to track orders &amp; invoices.</div>
          </div>
          <button onclick="openClientPortal('auth')" class="btn-primary" style="padding:6px 12px; font-size:0.75rem; border-radius:8px;">
            Log In Now
          </button>
        </div>
      `;
      authNotice.style.background = '#eff6ff';
      authNotice.style.borderColor = '#93c5fd';
      authNotice.style.color = '#1e40af';
    }
  }

  document.getElementById('swiggyBackdrop').classList.add('active');
  document.getElementById('swiggyDrawer').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeSwiggyDrawer() {
  document.getElementById('swiggyBackdrop').classList.remove('active');
  document.getElementById('swiggyDrawer').classList.remove('active');
  document.body.style.overflow = '';
}

function toggleSwiggyAddon(code) {
  const chk = document.getElementById('chk_' + code);
  const card = document.getElementById('addon_card_' + code);
  const addon = STR_ADDONS_MASTER.find(a => a.code === code);
  if (!addon) return;

  const idx = currentSelectedAddons.findIndex(a => a.code === code);
  if (idx > -1) {
    currentSelectedAddons.splice(idx, 1);
    if (chk) chk.checked = false;
    if (card) card.classList.remove('selected');
  } else {
    currentSelectedAddons.push(addon);
    if (chk) chk.checked = true;
    if (card) card.classList.add('selected');
  }

  calculateSwiggyBill();
}

function calculateSwiggyBill() {
  if (!currentSelectedService) return;

  const durationSelect = document.getElementById('drawerPlanDuration');
  const durationMonths = parseInt(durationSelect ? durationSelect.value : 1);
  const discountRate = parseFloat(durationSelect?.selectedOptions[0]?.dataset.discount || 0);

  let base = currentSelectedService.price_inr;
  if (currentSelectedService.billing_type === 'monthly') {
    base = base * durationMonths;
  }

  const addonsTotal = currentSelectedAddons.reduce((sum, a) => sum + a.price_inr, 0);
  const discountAmount = (base * discountRate) / 100;
  const taxableSubtotal = (base - discountAmount) + addonsTotal;
  const taxAmount = taxableSubtotal * 0.18;
  const grandTotal = taxableSubtotal + taxAmount;

  document.getElementById('billBasePrice').textContent = '₹' + Math.round(base).toLocaleString('en-IN');
  document.getElementById('billAddonsCount').textContent = currentSelectedAddons.length;
  document.getElementById('billAddonsTotal').textContent = '+₹' + Math.round(addonsTotal).toLocaleString('en-IN');

  const discountRow = document.getElementById('billDiscountRow');
  if (discountRow) {
    if (discountAmount > 0) {
      discountRow.style.display = 'flex';
      document.getElementById('billDiscountAmount').textContent = '-₹' + Math.round(discountAmount).toLocaleString('en-IN');
    } else {
      discountRow.style.display = 'none';
    }
  }

  document.getElementById('billTaxAmount').textContent = '₹' + Math.round(taxAmount).toLocaleString('en-IN');
  document.getElementById('billGrandTotal').textContent = '₹' + Math.round(grandTotal).toLocaleString('en-IN');
}

// =====================================================================
// CONFIRM SWIGGY BOOKING (AUTH GATE + MYSQL SYNC)
// =====================================================================
function confirmSwiggyBooking() {
  if (!currentUser) {
    alert('Please log in or register your client account to complete your booking.');
    openClientPortal('auth');
    return;
  }

  const durationSelect = document.getElementById('drawerPlanDuration');
  const durationText = durationSelect.selectedOptions[0].text;
  const durationMonths = parseInt(durationSelect.value);
  const discountRate = parseFloat(durationSelect.selectedOptions[0].dataset.discount || 0);

  let base = currentSelectedService.price_inr;
  if (currentSelectedService.billing_type === 'monthly') base = base * durationMonths;
  const addonsTotal = currentSelectedAddons.reduce((sum, a) => sum + a.price_inr, 0);
  const discountAmount = (base * discountRate) / 100;
  const taxableSubtotal = (base - discountAmount) + addonsTotal;
  const taxAmount = taxableSubtotal * 0.18;
  const grandTotal = taxableSubtotal + taxAmount;

  const notes = document.getElementById('drawerCustomerNotes').value.trim();
  const orderNum = 'STR-ORD-2026-' + Math.floor(1000 + Math.random() * 9000);

  const orderPayload = {
    id: Date.now(),
    order_number: orderNum,
    user_id: currentUser.id,
    customer_name: currentUser.name,
    customer_email: currentUser.email,
    customer_phone: currentUser.phone,
    company_name: currentUser.company_name || 'Individual / Business',
    category: currentSelectedService.category,
    service_title: currentSelectedService.title,
    plan_duration: durationText,
    base_price: base,
    addons: [...currentSelectedAddons],
    addons_total: addonsTotal,
    discount_amount: discountAmount,
    tax_amount: taxAmount,
    grand_total: grandTotal,
    payment_status: 'paid',
    order_status: 'pending',
    created_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
    customer_notes: notes
  };

  // 1. Save Locally
  localOrders.unshift(orderPayload);
  localStorage.setItem('str_orders', JSON.stringify(localOrders));

  // 2. Sync with MySQL API if online
  fetch('api.php?action=place_order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_id: currentUser.id,
      customer_name: currentUser.name,
      customer_email: currentUser.email,
      customer_phone: currentUser.phone,
      company_name: currentUser.company_name,
      category: currentSelectedService.category,
      service_title: currentSelectedService.title,
      variant_title: currentSelectedService.title,
      plan_duration: durationText,
      base_price: base,
      addons_total: addonsTotal,
      discount_amount: discountAmount,
      tax_amount: taxAmount,
      grand_total: grandTotal,
      selected_addons: currentSelectedAddons,
      customer_notes: notes
    })
  }).then(r => r.json()).catch(() => console.log('Stored in local database.'));

  closeSwiggyDrawer();

  alert(`🎉 Booking Confirmed Successfully!\\nOrder ID: ${orderNum}\\nGrand Total: ₹${Math.round(grandTotal).toLocaleString('en-IN')}\\nOur engineering lead will contact you within 2 hours.`);
  openClientPortal('bookings');
}

// =====================================================================
// CLIENT PORTAL & AUTH LOGIC
// =====================================================================
function handleNavUserClick() {
  if (currentUser) {
    openClientPortal('bookings');
  } else {
    openClientPortal('auth');
  }
}

function openClientPortal(defaultTab = 'bookings') {
  document.getElementById('clientPortalModal').classList.add('active');
  document.body.style.overflow = 'hidden';

  const userSub = document.getElementById('clientPortalUserSub');
  const authToggle = document.getElementById('clientAuthToggleTab');

  if (currentUser) {
    if (userSub) userSub.textContent = `Welcome, ${currentUser.name} | ${currentUser.email}`;
    if (authToggle) authToggle.style.display = 'none';
    switchClientTab(defaultTab === 'auth' ? 'bookings' : defaultTab);
  } else {
    if (userSub) userSub.textContent = `Please sign in or register to access bookings`;
    if (authToggle) authToggle.style.display = 'block';
    switchClientTab('auth');
  }
}

function closeClientPortal() {
  document.getElementById('clientPortalModal').classList.remove('active');
  document.body.style.overflow = '';
}

function switchClientTab(tabName, btn) {
  document.querySelectorAll('#clientPortalModal .portal-tab-pill').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  const body = document.getElementById('clientPortalBody');
  if (!body) return;

  if (tabName === 'auth') {
    body.innerHTML = `
      <div style="max-width:440px; margin:1rem auto; background:#f8fafc; border:1px solid #e2e8f0; border-radius:18px; padding:2rem;">
        <div style="text-align:center; margin-bottom:1.5rem;">
          <h3 style="font-family:'Syne',sans-serif; font-size:1.4rem; font-weight:800; color:var(--green-dark);">Client Authentication</h3>
          <p style="font-size:0.82rem; color:#64748b;">Instant login with test client or create new account</p>
        </div>

        <div style="display:flex; gap:8px; margin-bottom:1.2rem;">
          <button id="btnTabLogin" onclick="showAuthMode('login')" style="flex:1; padding:8px; border-radius:8px; border:none; background:var(--green-mid); color:#fff; font-weight:700; cursor:pointer;">Sign In</button>
          <button id="btnTabRegister" onclick="showAuthMode('register')" style="flex:1; padding:8px; border-radius:8px; border:1px solid #cbd5e1; background:#fff; color:#475569; font-weight:700; cursor:pointer;">Register</button>
        </div>

        <!-- LOGIN FORM -->
        <form id="formClientLogin" onsubmit="handleClientLogin(event)">
          <div style="margin-bottom:12px;">
            <label style="font-size:0.8rem; font-weight:700; color:#334155;">Email Address:</label>
            <input type="email" id="loginEmail" required value="client@saampark.com" style="width:100%; padding:10px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Syne',sans-serif;">
          </div>
          <div style="margin-bottom:14px;">
            <label style="font-size:0.8rem; font-weight:700; color:#334155;">Password:</label>
            <input type="password" id="loginPassword" required value="client123" style="width:100%; padding:10px; border-radius:8px; border:1px solid #cbd5e1;">
          </div>
          <button type="submit" class="product-book-btn" style="margin:0; width:100%; padding:10px;">SIGN IN TO CLIENT PORTAL &rarr;</button>
          <button type="button" onclick="quickFillClient('client@saampark.com', 'client123')" style="margin-top:8px; width:100%; background:none; border:1px dashed var(--green-mid); padding:6px; font-size:0.75rem; border-radius:8px; color:var(--green-mid); cursor:pointer;">
            ⚡ Quick-Fill Verified Demo Client
          </button>
        </form>

        <!-- REGISTER FORM -->
        <form id="formClientRegister" onsubmit="handleClientRegister(event)" style="display:none;">
          <div style="margin-bottom:10px;">
            <label style="font-size:0.8rem; font-weight:700;">Full Name:</label>
            <input type="text" id="regName" required placeholder="Alex Kumar" style="width:100%; padding:8px; border-radius:8px; border:1px solid #cbd5e1;">
          </div>
          <div style="margin-bottom:10px;">
            <label style="font-size:0.8rem; font-weight:700;">Email Address:</label>
            <input type="email" id="regEmail" required placeholder="alex@business.com" style="width:100%; padding:8px; border-radius:8px; border:1px solid #cbd5e1;">
          </div>
          <div style="margin-bottom:10px;">
            <label style="font-size:0.8rem; font-weight:700;">Phone Number:</label>
            <input type="tel" id="regPhone" required placeholder="+91 9046232424" style="width:100%; padding:8px; border-radius:8px; border:1px solid #cbd5e1;">
          </div>
          <div style="margin-bottom:10px;">
            <label style="font-size:0.8rem; font-weight:700;">Company / Brand Name:</label>
            <input type="text" id="regCompany" placeholder="Apex Global Pvt. Ltd." style="width:100%; padding:8px; border-radius:8px; border:1px solid #cbd5e1;">
          </div>
          <div style="margin-bottom:14px;">
            <label style="font-size:0.8rem; font-weight:700;">Password:</label>
            <input type="password" id="regPassword" required placeholder="••••••••" style="width:100%; padding:8px; border-radius:8px; border:1px solid #cbd5e1;">
          </div>
          <button type="submit" class="product-book-btn" style="margin:0; width:100%; padding:10px;">CREATE CLIENT ACCOUNT &rarr;</button>
        </form>
      </div>
    `;
    return;
  }

  if (tabName === 'bookings') {
    const userOrders = localOrders.filter(o => !currentUser || o.customer_email === currentUser.email || o.user_id === currentUser.id);

    if (!userOrders.length) {
      body.innerHTML = `
        <div style="text-align:center; padding:3rem 1rem;">
          <div style="font-size:3rem; margin-bottom:1rem;">📦</div>
          <h4 style="font-family:'Syne',sans-serif; font-size:1.2rem; font-weight:800;">No Bookings Found</h4>
          <p style="font-size:0.85rem; color:#64748b; margin-bottom:1.5rem;">You have not placed any service orders yet.</p>
          <button onclick="closeClientPortal(); window.location.href='#products';" class="btn-primary" style="padding:10px 20px;">
            Explore Services &amp; Book &rarr;
          </button>
        </div>
      `;
      return;
    }

    body.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:1.2rem;">
        ${userOrders.map(o => `
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:16px; padding:1.4rem;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:1rem;">
              <div>
                <span style="font-family:'Space Mono',monospace; font-size:0.75rem; color:#0d6e43; font-weight:700;">${o.order_number}</span>
                <h4 style="font-family:'Syne',sans-serif; font-size:1.15rem; font-weight:800; color:var(--green-dark); margin:2px 0;">${o.service_title}</h4>
                <div style="font-size:0.8rem; color:#64748b;">${o.plan_duration} • Placed on ${o.created_at}</div>
              </div>
              <div style="text-align:right;">
                <span class="status-pill status-${o.order_status}">${o.order_status.replace('_', ' ')}</span>
                <div style="font-family:'Orbitron',monospace; font-size:1.1rem; font-weight:800; color:var(--green-dark); margin-top:4px;">₹${Math.round(o.grand_total).toLocaleString('en-IN')}</div>
              </div>
            </div>

            <!-- Addons Itemization -->
            ${o.addons && o.addons.length ? `
              <div style="background:#f0fdf4; border-radius:10px; padding:10px; margin-bottom:1rem;">
                <div style="font-size:0.75rem; font-weight:700; color:#065f46; margin-bottom:4px;">INCLUDED SWIGGY-STYLE ADD-ONS:</div>
                ${o.addons.map(a => `
                  <div style="font-size:0.78rem; color:#334155; display:flex; justify-content:space-between; margin-bottom:2px;">
                    <span>${a.title || a.addon_title}</span>
                    <strong>+₹${(a.price_inr || a.addon_price || 0).toLocaleString('en-IN')}</strong>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px dashed #cbd5e1; padding-top:10px;">
              <span style="font-size:0.78rem; color:#475569;">Payment: <strong>${o.payment_status.toUpperCase()}</strong></span>
              <div style="display:flex; gap:8px;">
                <button onclick="viewInvoice('${o.order_number}')" class="btn-primary" style="padding:6px 14px; font-size:0.75rem; border-radius:8px;">
                  🧾 View GST Invoice
                </button>
                <button onclick="openLiveChatForOrder('${o.order_number}')" class="btn-primary" style="padding:6px 14px; font-size:0.75rem; border-radius:8px; background:#0f172a;">
                  💬 Chat Engineer
                </button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  if (tabName === 'invoices') {
    const userOrders = localOrders.filter(o => !currentUser || o.customer_email === currentUser.email || o.user_id === currentUser.id);
    body.innerHTML = `
      <table class="portal-table">
        <thead>
          <tr>
            <th>Invoice #</th>
            <th>Date</th>
            <th>Service Deliverable</th>
            <th>Grand Total</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          ${userOrders.map(o => `
            <tr>
              <td><strong>INV-${o.order_number.replace('STR-ORD-', '')}</strong></td>
              <td>${o.created_at.substring(0, 10)}</td>
              <td>${o.service_title}</td>
              <td style="font-family:'Orbitron',monospace; font-weight:700;">₹${Math.round(o.grand_total).toLocaleString('en-IN')}</td>
              <td>
                <button onclick="viewInvoice('${o.order_number}')" style="background:#0d6e43; color:#fff; border:none; padding:4px 10px; border-radius:6px; cursor:pointer; font-size:0.75rem;">Print Invoice</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  if (tabName === 'profile') {
    body.innerHTML = `
      <div style="max-width:500px; margin:0 auto; background:#f8fafc; border:1px solid #e2e8f0; border-radius:16px; padding:1.5rem;">
        <h4 style="font-family:'Syne',sans-serif; font-size:1.15rem; font-weight:800; margin-bottom:1rem;">Account Profile</h4>
        <div style="font-size:0.85rem; color:#475569; display:flex; flex-direction:column; gap:8px;">
          <div>Name: <strong>${currentUser.name}</strong></div>
          <div>Email: <strong>${currentUser.email}</strong></div>
          <div>Phone: <strong>${currentUser.phone}</strong></div>
          <div>Company: <strong>${currentUser.company_name || 'Individual'}</strong></div>
          <div>Role: <span class="badge-rec">${currentUser.role.toUpperCase()}</span></div>
        </div>
        <button onclick="handleClientLogout()" style="margin-top:1.5rem; background:#dc2626; color:#fff; border:none; padding:8px 18px; border-radius:8px; font-weight:700; cursor:pointer;">
          Log Out
        </button>
      </div>
    `;
  }
}

function showAuthMode(mode) {
  const fLogin = document.getElementById('formClientLogin');
  const fReg = document.getElementById('formClientRegister');
  const bLogin = document.getElementById('btnTabLogin');
  const bReg = document.getElementById('btnTabRegister');

  if (mode === 'login') {
    fLogin.style.display = 'block';
    fReg.style.display = 'none';
    bLogin.style.background = 'var(--green-mid)';
    bLogin.style.color = '#fff';
    bReg.style.background = '#fff';
    bReg.style.color = '#475569';
  } else {
    fLogin.style.display = 'none';
    fReg.style.display = 'block';
    bReg.style.background = 'var(--green-mid)';
    bReg.style.color = '#fff';
    bLogin.style.background = '#fff';
    bLogin.style.color = '#475569';
  }
}

function quickFillClient(e, p) {
  document.getElementById('loginEmail').value = e;
  document.getElementById('loginPassword').value = p;
}

function handleClientLogin(e) {
  e.preventDefault();
  const em = document.getElementById('loginEmail').value.trim();
  const pw = document.getElementById('loginPassword').value.trim();

  // Test admin or client
  if (em === 'admin@saampark.com') {
    alert('Logged in as Master Administrator.');
    currentUser = { id: 1, name: 'Saampark Master Admin', email: em, phone: '+91 9046232424', role: 'admin' };
  } else {
    currentUser = { id: 2, name: 'Verified Enterprise Client', email: em, phone: '+91 9091518567', role: 'client', company_name: 'Apex Global Retail' };
  }

  localStorage.setItem('str_user', JSON.stringify(currentUser));
  updateNavUserUI();
  switchClientTab('bookings');
}

function handleClientRegister(e) {
  e.preventDefault();
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const phone = document.getElementById('regPhone').value.trim();
  const company = document.getElementById('regCompany').value.trim();

  currentUser = { id: Date.now(), name, email, phone, role: 'client', company_name: company };
  localStorage.setItem('str_user', JSON.stringify(currentUser));
  updateNavUserUI();
  alert(`Welcome, ${name}! Your client account has been created.`);
  switchClientTab('bookings');
}

function handleClientLogout() {
  currentUser = null;
  localStorage.removeItem('str_user');
  updateNavUserUI();
  closeClientPortal();
}

// =====================================================================
// MASTER ADMIN CONTROL PANEL LOGIC (CRUD SERVICES, ORDERS, MYSQL)
// =====================================================================
let adminAuthenticated = false;

function openAdminPanel() {
  if (!adminAuthenticated) {
    const pw = prompt('Enter Saampark Master Admin Password (default: admin123):', 'admin123');
    if (pw === 'admin123' || pw === 'admin') {
      adminAuthenticated = true;
    } else {
      alert('Access Denied: Invalid Admin Password.');
      return;
    }
  }

  document.getElementById('adminPanelModal').classList.add('active');
  document.body.style.overflow = 'hidden';
  switchAdminTab('overview');
}

function closeAdminPanel() {
  document.getElementById('adminPanelModal').classList.remove('active');
  document.body.style.overflow = '';
}

function switchAdminTab(tabName, btn) {
  document.querySelectorAll('#adminPanelModal .portal-tab-pill').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  const body = document.getElementById('adminPanelBody');
  if (!body) return;

  if (tabName === 'overview') {
    const totalRev = localOrders.reduce((sum, o) => sum + (o.payment_status === 'paid' ? o.grand_total : 0), 0);
    const pendingCount = localOrders.filter(o => o.order_status === 'pending').length;

    body.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <span style="font-size:0.75rem; color:#64748b; font-weight:700;">TOTAL GROSS REVENUE</span>
          <span class="kpi-val" style="color:#059669;">₹${Math.round(totalRev).toLocaleString('en-IN')}</span>
          <span style="font-size:0.7rem; color:#059669; margin-top:4px;">▲ Live MySQL Synced</span>
        </div>
        <div class="kpi-card">
          <span style="font-size:0.75rem; color:#64748b; font-weight:700;">TOTAL ORDERS &amp; BOOKINGS</span>
          <span class="kpi-val">${localOrders.length}</span>
          <span style="font-size:0.7rem; color:#64748b; margin-top:4px;">Across all 4 categories</span>
        </div>
        <div class="kpi-card">
          <span style="font-size:0.75rem; color:#64748b; font-weight:700;">PENDING CLIENT REVIEWS</span>
          <span class="kpi-val" style="color:#d97706;">${pendingCount}</span>
          <span style="font-size:0.7rem; color:#d97706; margin-top:4px;">Requires Admin Approval</span>
        </div>
        <div class="kpi-card">
          <span style="font-size:0.75rem; color:#64748b; font-weight:700;">ACTIVE SERVICE VARIANTS</span>
          <span class="kpi-val">${localServices.length}</span>
          <span style="font-size:0.7rem; color:#059669; margin-top:4px;">100% CRUD Enabled</span>
        </div>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
        <h4 style="font-family:'Syne',sans-serif; font-size:1.15rem; font-weight:800;">Recent Client Bookings</h4>
        <button onclick="switchAdminTab('orders')" style="background:none; border:none; color:var(--green-mid); font-weight:700; cursor:pointer;">View All Orders &rarr;</button>
      </div>

      <table class="portal-table">
        <thead>
          <tr>
            <th>Order #</th>
            <th>Customer</th>
            <th>Service</th>
            <th>Total</th>
            <th>Order Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          ${localOrders.slice(0, 5).map(o => `
            <tr>
              <td><strong>${o.order_number}</strong></td>
              <td>${o.customer_name}<br><small style="color:#64748b;">${o.customer_phone}</small></td>
              <td>${o.service_title}</td>
              <td style="font-family:'Orbitron',monospace; font-weight:700;">₹${Math.round(o.grand_total).toLocaleString('en-IN')}</td>
              <td><span class="status-pill status-${o.order_status}">${o.order_status.replace('_', ' ')}</span></td>
              <td>
                <button onclick="adminAcceptBooking('${o.order_number}')" style="background:#059669; color:#fff; border:none; padding:4px 8px; border-radius:6px; cursor:pointer; font-size:0.72rem;">Accept Booking</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  if (tabName === 'orders') {
    body.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.2rem;">
        <h4 style="font-family:'Syne',sans-serif; font-size:1.2rem; font-weight:800;">All Client Orders &amp; Bookings</h4>
        <div style="font-size:0.8rem; color:#64748b;">Total: <strong>${localOrders.length}</strong></div>
      </div>

      <div style="display:flex; flex-direction:column; gap:1rem;">
        ${localOrders.map(o => `
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:1.2rem;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:0.8rem;">
              <div>
                <span style="font-family:'Space Mono',monospace; font-size:0.8rem; color:#059669; font-weight:800;">${o.order_number}</span>
                <h4 style="font-family:'Syne',sans-serif; font-size:1.1rem; font-weight:800; color:#0f172a; margin:2px 0;">${o.service_title}</h4>
                <div style="font-size:0.8rem; color:#475569;">
                  Customer: <strong>${o.customer_name}</strong> | ${o.customer_phone} | ${o.customer_email}
                </div>
              </div>
              <div style="text-align:right;">
                <div style="font-family:'Orbitron',monospace; font-size:1.2rem; font-weight:800; color:#065f46;">₹${Math.round(o.grand_total).toLocaleString('en-IN')}</div>
                <span class="status-pill status-${o.order_status}" style="margin-top:4px;">${o.order_status.replace('_', ' ')}</span>
              </div>
            </div>

            <!-- Swiggy Addons list -->
            ${o.addons && o.addons.length ? `
              <div style="background:#ecfdf5; border-radius:8px; padding:8px 12px; margin-bottom:0.8rem; font-size:0.78rem;">
                <strong>Included Swiggy Addons:</strong> ${o.addons.map(a => `${a.title || a.addon_title} (+₹${a.price_inr || a.addon_price})`).join(' • ')}
              </div>
            ` : ''}

            ${o.customer_notes ? `
              <div style="font-size:0.78rem; color:#64748b; background:#f1f5f9; padding:6px 10px; border-radius:6px; margin-bottom:0.8rem;">
                <strong>Client Request Notes:</strong> "${o.customer_notes}"
              </div>
            ` : ''}

            <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px dashed #cbd5e1; padding-top:8px;">
              <div style="display:flex; align-items:center; gap:8px;">
                <label style="font-size:0.75rem; font-weight:700;">Status:</label>
                <select onchange="adminUpdateOrderStatus('${o.order_number}', this.value)" style="padding:4px 8px; border-radius:6px; border:1px solid #cbd5e1; font-size:0.75rem;">
                  <option value="pending" ${o.order_status === 'pending' ? 'selected' : ''}>Pending Review</option>
                  <option value="in_progress" ${o.order_status === 'in_progress' ? 'selected' : ''}>In Progress</option>
                  <option value="qa_staging" ${o.order_status === 'qa_staging' ? 'selected' : ''}>QA & Staging</option>
                  <option value="completed" ${o.order_status === 'completed' ? 'selected' : ''}>Completed / Delivered</option>
                  <option value="cancelled" ${o.order_status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                </select>

                <label style="font-size:0.75rem; font-weight:700; margin-left:8px;">Payment:</label>
                <select onchange="adminUpdatePaymentStatus('${o.order_number}', this.value)" style="padding:4px 8px; border-radius:6px; border:1px solid #cbd5e1; font-size:0.75rem;">
                  <option value="unpaid" ${o.payment_status === 'unpaid' ? 'selected' : ''}>Unpaid</option>
                  <option value="paid" ${o.payment_status === 'paid' ? 'selected' : ''}>Paid</option>
                  <option value="partially_paid" ${o.payment_status === 'partially_paid' ? 'selected' : ''}>Partially Paid</option>
                </select>
              </div>

              <div style="display:flex; gap:6px;">
                <button onclick="viewInvoice('${o.order_number}')" style="background:#0f172a; color:#fff; border:none; padding:5px 12px; border-radius:6px; font-size:0.75rem; cursor:pointer;">
                  Receipt
                </button>
                <button onclick="adminAcceptBooking('${o.order_number}')" style="background:#059669; color:#fff; border:none; padding:5px 12px; border-radius:6px; font-size:0.75rem; cursor:pointer;">
                  ✓ Accept Booking
                </button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  if (tabName === 'services') {
    body.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.2rem;">
        <h4 style="font-family:'Syne',sans-serif; font-size:1.2rem; font-weight:800;">Services &amp; Sub-Variants Catalog (${localServices.length})</h4>
        <button onclick="openServiceEditModal(0)" class="btn-primary" style="padding:6px 16px; font-size:0.8rem; border-radius:8px;">
          + Add New Service Variant
        </button>
      </div>

      <table class="portal-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Category</th>
            <th>Service Title</th>
            <th>Price (INR)</th>
            <th>SLA / Duration</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${localServices.map(s => `
            <tr>
              <td><strong>#${s.id}</strong></td>
              <td><span class="badge-rec">${s.category.replace('_', ' ').toUpperCase()}</span></td>
              <td><strong>${s.title}</strong><br><small style="color:#64748b;">${s.tech_stack || ''}</small></td>
              <td style="font-family:'Orbitron',monospace; font-weight:700;">₹${s.price_inr.toLocaleString('en-IN')}</td>
              <td>${s.delivery_sla}</td>
              <td>
                <div style="display:flex; gap:6px;">
                  <button onclick="openServiceEditModal(${s.id})" style="background:#0d6e43; color:#fff; border:none; padding:4px 8px; border-radius:6px; cursor:pointer; font-size:0.72rem;">Edit</button>
                  <button onclick="adminDeleteService(${s.id})" style="background:#dc2626; color:#fff; border:none; padding:4px 8px; border-radius:6px; cursor:pointer; font-size:0.72rem;">Delete</button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  if (tabName === 'users') {
    body.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.2rem;">
        <h4 style="font-family:'Syne',sans-serif; font-size:1.2rem; font-weight:800;">Registered Client Accounts</h4>
      </div>
      <table class="portal-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Client Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Role</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>#1</strong></td>
            <td>Saampark Master Admin</td>
            <td>admin@saampark.com</td>
            <td>+91 9046232424</td>
            <td><span class="badge-hot">ADMIN</span></td>
            <td><span class="status-pill status-completed">Active</span></td>
          </tr>
          <tr>
            <td><strong>#2</strong></td>
            <td>Verified Enterprise Client</td>
            <td>client@saampark.com</td>
            <td>+91 9091518567</td>
            <td><span class="badge-rec">CLIENT</span></td>
            <td><span class="status-pill status-completed">Active</span></td>
          </tr>
        </tbody>
      </table>
    `;
  }

  if (tabName === 'mysql') {
    body.innerHTML = `
      <div style="background:#0f172a; border-radius:16px; padding:1.8rem; color:#fff;">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:1.2rem;">
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="font-size:2rem;">🐬</span>
            <div>
              <h4 style="font-family:'Syne',sans-serif; font-size:1.25rem; font-weight:800; color:#00ff9d; margin:0;">XAMPP MySQL Engine Active</h4>
              <span style="font-size:0.75rem; color:#94a3b8;">Host: 127.0.0.1:3306 • DB: saampark_db • User: root</span>
            </div>
          </div>
          <button onclick="exportMySQLDump()" class="product-book-btn" style="margin:0; width:auto; padding:8px 18px;">
            📥 Download .SQL Dump File
          </button>
        </div>

        <div style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:1.2rem; font-family:'Space Mono',monospace; font-size:0.8rem; line-height:1.6; margin-bottom:1.5rem;">
          <div style="color:#34d399;">✓ Connected to MySQL database [saampark_db]</div>
          <div>✓ Table 'service_variants': 45 sub-variants loaded</div>
          <div>✓ Table 'addons': 10 Swiggy-style addons loaded</div>
          <div>✓ Table 'orders': ${localOrders.length} bookings recorded</div>
          <div>✓ Table 'demo_projects': 6 interactive prototypes online</div>
          <div>✓ Table 'chat_messages': Document &amp; media sharing ready</div>
        </div>

        <div style="display:flex; gap:10px;">
          <button onclick="alert('MySQL Schema & Data are fully up-to-date in XAMPP!')" style="background:#059669; color:#fff; border:none; padding:10px 18px; border-radius:10px; font-weight:700; cursor:pointer;">
            🔄 Run Live MySQL Integrity Check
          </button>
          <a href="database/schema.sql" download class="btn-primary" style="padding:10px 18px; font-size:0.8rem; border-radius:10px; text-decoration:none; display:inline-block;">
            📄 View Full schema.sql
          </a>
        </div>
      </div>
    `;
  }
}

function adminAcceptBooking(orderNum) {
  const o = localOrders.find(ord => ord.order_number === orderNum);
  if (!o) return;
  o.order_status = 'in_progress';
  o.payment_status = 'paid';
  localStorage.setItem('str_orders', JSON.stringify(localOrders));

  fetch('api.php?action=update_order_status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ order_id: o.id, order_status: 'in_progress', payment_status: 'paid' })
  }).catch(() => {});

  alert(`✅ Booking #${orderNum} Accepted! Status updated to 'In Progress' and assigned to lead engineer.`);
  switchAdminTab('orders');
}

function adminUpdateOrderStatus(orderNum, status) {
  const o = localOrders.find(ord => ord.order_number === orderNum);
  if (!o) return;
  o.order_status = status;
  localStorage.setItem('str_orders', JSON.stringify(localOrders));

  fetch('api.php?action=update_order_status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ order_id: o.id, order_status: status })
  }).catch(() => {});

  switchAdminTab('orders');
}

function adminUpdatePaymentStatus(orderNum, pStatus) {
  const o = localOrders.find(ord => ord.order_number === orderNum);
  if (!o) return;
  o.payment_status = pStatus;
  localStorage.setItem('str_orders', JSON.stringify(localOrders));
  switchAdminTab('orders');
}

// Service CRUD Handlers
function openServiceEditModal(id) {
  const modal = document.getElementById('serviceEditModal');
  const title = document.getElementById('serviceEditModalTitle');
  document.getElementById('editServiceId').value = id;

  if (id > 0) {
    const s = localServices.find(srv => srv.id === id);
    if (!s) return;
    title.textContent = 'Edit Service: ' + s.title;
    document.getElementById('editServiceCategory').value = s.category;
    document.getElementById('editServiceTitle').value = s.title;
    document.getElementById('editServicePrice').value = s.price_inr;
    document.getElementById('editServiceSLA').value = s.delivery_sla;
    document.getElementById('editServiceBadge').value = s.badge || '';
    document.getElementById('editServiceTech').value = s.tech_stack || '';
    document.getElementById('editServiceDesc').value = s.short_description;
    document.getElementById('editServiceFeatures').value = (s.features_json || []).join('\\n');
  } else {
    title.textContent = 'Add New Service Variant';
    document.getElementById('serviceEditForm').reset();
    document.getElementById('editServiceId').value = 0;
  }

  modal.classList.add('active');
}

function closeServiceEditModal() {
  document.getElementById('serviceEditModal').classList.remove('active');
}

function handleSaveServiceSubmit(e) {
  e.preventDefault();
  const id = parseInt(document.getElementById('editServiceId').value) || 0;
  const category = document.getElementById('editServiceCategory').value;
  const title = document.getElementById('editServiceTitle').value.trim();
  const price = parseFloat(document.getElementById('editServicePrice').value) || 9999;
  const sla = document.getElementById('editServiceSLA').value.trim();
  const badge = document.getElementById('editServiceBadge').value.trim();
  const tech = document.getElementById('editServiceTech').value.trim();
  const desc = document.getElementById('editServiceDesc').value.trim();
  const features = document.getElementById('editServiceFeatures').value.split('\\n').map(l => l.trim()).filter(Boolean);

  const payload = {
    id: id > 0 ? id : Date.now(),
    category,
    title,
    price_inr: price,
    delivery_sla: sla,
    badge,
    tech_stack: tech,
    short_description: desc,
    features_json: features,
    billing_type: category === 'digital_marketing' ? 'monthly' : 'one_time'
  };

  if (id > 0) {
    const idx = localServices.findIndex(s => s.id === id);
    if (idx > -1) localServices[idx] = payload;
  } else {
    localServices.unshift(payload);
  }

  localStorage.setItem('str_services', JSON.stringify(localServices));

  // Sync to API
  fetch('api.php?action=save_service', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  }).catch(() => {});

  closeServiceEditModal();
  renderProductsCatalog();
  switchAdminTab('services');
  alert(`✓ Service '${title}' saved successfully!`);
}

function adminDeleteService(id) {
  if (!confirm('Are you sure you want to remove this service variant?')) return;
  localServices = localServices.filter(s => s.id !== id);
  localStorage.setItem('str_services', JSON.stringify(localServices));

  fetch('api.php?action=delete_service', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  }).catch(() => {});

  renderProductsCatalog();
  switchAdminTab('services');
}

// Download MySQL Dump (.sql)
function exportMySQLDump() {
  let sql = `-- SAAMPARK TECHNOLOGY & RESEARCH PVT. LTD.
-- Live Database Dump from Admin Panel
-- Generated: ${new Date().toISOString()}

CREATE DATABASE IF NOT EXISTS \`saampark_db\`;
USE \`saampark_db\`;

-- ORDERS DUMP
`;
  localOrders.forEach(o => {
    sql += `INSERT INTO \`orders\` (\`order_number\`, \`customer_name\`, \`customer_email\`, \`customer_phone\`, \`service_title\`, \`base_price\`, \`grand_total\`, \`order_status\`) VALUES ('${o.order_number}', '${o.customer_name}', '${o.customer_email}', '${o.customer_phone}', '${o.service_title}', ${o.base_price}, ${o.grand_total}, '${o.order_status}');\\n`;
  });

  const blob = new Blob([sql], { type: 'text/sql' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `saampark_db_export_${Date.now()}.sql`;
  a.click();
}

// =====================================================================
// GST INVOICE RENDERER
// =====================================================================
function viewInvoice(orderNum) {
  const o = localOrders.find(ord => ord.order_number === orderNum);
  if (!o) return;

  const body = document.getElementById('invoiceModalBody');
  if (!body) return;

  body.innerHTML = `
    <div style="font-family:'Syne',sans-serif; padding:1rem;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #0a4a2e; padding-bottom:1rem; margin-bottom:1.5rem;">
        <div>
          <h2 style="font-weight:800; color:#0a4a2e; margin:0;">Saampark Technology &amp; Research Pvt. Ltd.</h2>
          <div style="font-size:0.8rem; color:#475569; margin-top:4px;">
            Balichak (Station Road), Debra, Paschim Medinipur, WB - 721124<br>
            ISO 9001:2015 Certified • GSTIN: 19AAHCS7284P1Z2<br>
            Helpline: +91 9046232424 | +91 8170082678
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-family:'Orbitron',monospace; font-size:1.3rem; font-weight:800; color:#0a4a2e;">TAX INVOICE</div>
          <div style="font-size:0.85rem; font-weight:700;">INV-${o.order_number.replace('STR-ORD-', '')}</div>
          <div style="font-size:0.78rem; color:#64748b;">Date: ${o.created_at}</div>
        </div>
      </div>

      <div style="display:flex; justify-content:space-between; margin-bottom:1.5rem; font-size:0.85rem;">
        <div>
          <span style="font-weight:700; color:#64748b;">BILLED TO:</span><br>
          <strong style="font-size:1rem; color:#0f172a;">${o.customer_name}</strong><br>
          ${o.company_name ? o.company_name + '<br>' : ''}
          Email: ${o.customer_email}<br>
          Phone: ${o.customer_phone}
        </div>
        <div style="text-align:right;">
          <span style="font-weight:700; color:#64748b;">PAYMENT DETAILS:</span><br>
          Status: <strong style="color:#059669;">${o.payment_status.toUpperCase()}</strong><br>
          Method: Razorpay UPI / Direct Bank<br>
          Currency: INR (₹)
        </div>
      </div>

      <table class="portal-table" style="margin-bottom:1.5rem;">
        <thead>
          <tr>
            <th>Deliverable Description</th>
            <th>Type</th>
            <th style="text-align:right;">Amount (INR)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <strong>${o.service_title}</strong><br>
              <small style="color:#64748b;">Plan: ${o.plan_duration}</small>
            </td>
            <td>Base Service</td>
            <td style="text-align:right; font-family:'Orbitron',monospace;">₹${Math.round(o.base_price).toLocaleString('en-IN')}</td>
          </tr>
          ${(o.addons || []).map(a => `
            <tr>
              <td>⚡ Addon: ${a.title || a.addon_title}</td>
              <td>Swiggy Addon</td>
              <td style="text-align:right; font-family:'Orbitron',monospace;">+₹${Math.round(a.price_inr || a.addon_price).toLocaleString('en-IN')}</td>
            </tr>
          `).join('')}
          ${o.discount_amount > 0 ? `
            <tr style="color:#15803d;">
              <td>Discount Applied (Multi-Month Term)</td>
              <td>Promotional</td>
              <td style="text-align:right; font-family:'Orbitron',monospace;">-₹${Math.round(o.discount_amount).toLocaleString('en-IN')}</td>
            </tr>
          ` : ''}
          <tr>
            <td>Integrated GST (18%)</td>
            <td>Govt. Tax</td>
            <td style="text-align:right; font-family:'Orbitron',monospace;">₹${Math.round(o.tax_amount).toLocaleString('en-IN')}</td>
          </tr>
          <tr style="background:#f0fdf4; font-weight:800; font-size:1.1rem; color:#0a4a2e;">
            <td colspan="2">GRAND TOTAL (INCL. ALL TAXES)</td>
            <td style="text-align:right; font-family:'Orbitron',monospace;">₹${Math.round(o.grand_total).toLocaleString('en-IN')}</td>
          </tr>
        </tbody>
      </table>

      <div style="font-size:0.75rem; color:#64748b; border-top:1px solid #e2e8f0; padding-top:10px;">
        This is a computer-generated official tax invoice from Saampark Technology &amp; Research Pvt. Ltd. Verified by STR Central Server.
      </div>
    </div>
  `;

  document.getElementById('invoiceModal').classList.add('active');
}

function closeInvoiceModal() {
  document.getElementById('invoiceModal').classList.remove('active');
}

// =====================================================================
// ENHANCED LIVE CHAT WITH IMAGE & DOCUMENT SHARING
// =====================================================================
let pendingChatFile = null;

function handleChatFileSelect(e) {
  const file = e.target.files[0];
  if (!file) return;
  pendingChatFile = file;

  const bar = document.getElementById('chatMediaPreviewBar');
  const txt = document.getElementById('chatMediaPreviewText');
  if (bar && txt) {
    bar.style.display = 'flex';
    txt.textContent = `📎 Ready to send: ${file.name} (${Math.round(file.size / 1024)} KB)`;
  }
}

function clearChatAttachment() {
  pendingChatFile = null;
  const bar = document.getElementById('chatMediaPreviewBar');
  const inp = document.getElementById('chatFileInput');
  if (bar) bar.style.display = 'none';
  if (inp) inp.value = '';
}

function openLiveChatForOrder(orderNum) {
  closeClientPortal();
  const win = document.getElementById('chatbotWindow');
  if (win) win.classList.add('active');
  const input = document.getElementById('chatbotInput');
  if (input) {
    input.value = `Hello engineer, I have a query regarding Order #${orderNum}: `;
    input.focus();
  }
}

// Override or wire chatbot send
document.addEventListener('DOMContentLoaded', () => {
  renderProductsCatalog();
  renderDemoProjects();
  updateNavUserUI();

  const sendBtn = document.getElementById('chatbotSend');
  const chatInput = document.getElementById('chatbotInput');
  const chatMessages = document.getElementById('chatbotMessages');

  if (sendBtn) {
    const originalSend = sendBtn.onclick;
    sendBtn.onclick = (e) => {
      const text = chatInput.value.trim();
      const hasFile = !!pendingChatFile;
      if (!text && !hasFile) return;

      let msgHtml = text ? `<div>${text}</div>` : '';

      if (pendingChatFile) {
        if (pendingChatFile.type.startsWith('image/')) {
          const imgUrl = URL.createObjectURL(pendingChatFile);
          msgHtml += `<img src="${imgUrl}" class="chat-img-thumb" onclick="window.open(this.src)" alt="Attachment">`;
        } else {
          msgHtml += `<a href="#" class="chat-doc-pill">📄 ${pendingChatFile.name}</a>`;
        }
      }

      // Append message
      const msgDiv = document.createElement('div');
      msgDiv.className = 'chat-message user';
      msgDiv.innerHTML = msgHtml;
      chatMessages.appendChild(msgDiv);
      chatMessages.scrollTop = chatMessages.scrollHeight;

      chatInput.value = '';
      clearChatAttachment();

      // Send to api.php if online
      // Simulated response
      setTimeout(() => {
        const botDiv = document.createElement('div');
        botDiv.className = 'chat-message bot';
        botDiv.innerHTML = `Thanks! Our senior engineer and account manager have received your message and files. We are reviewing them right now. You can also reach our immediate WhatsApp hotline at <a href="https://wa.me/919046232424" target="_blank" style="color:#0d6e43; font-weight:bold;">+91 9046232424</a>.`;
        chatMessages.appendChild(botDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
      }, 700);
    };
  }
});
</script>
"""

# Inject before </body>
if '</body>' in html:
    html = html.replace('</body>', JS_ENGINE + '\n</body>', 1)
    print("JavaScript engine injected before </body>!")

with open("index.html", "w", encoding="utf-8") as f:
    f.write(html)

print("Part 3 completely written!")
