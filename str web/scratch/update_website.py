# update_website.py
import re
import json

with open("index.html", "r", encoding="utf-8") as f:
    html = f.read()

# =====================================================================
# 1. NEW CSS STYLES (Appended before </style>)
# =====================================================================
NEW_CSS = """
  /* ===================================================================
     SAAMPARK ENTERPRISE ADDITIONS (PRODUCTS, DEMOS, SWIGGY ADDONS, PANELS)
     =================================================================== */

  /* Global Brand Accents & Cyber Utility */
  .badge-hot {
    background: linear-gradient(135deg, #ef4444, #dc2626);
    color: #fff;
    font-size: 0.65rem;
    font-weight: 800;
    padding: 3px 8px;
    border-radius: 999px;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  .badge-rec {
    background: linear-gradient(135deg, #10b981, #059669);
    color: #fff;
    font-size: 0.65rem;
    font-weight: 800;
    padding: 3px 8px;
    border-radius: 999px;
    letter-spacing: 0.5px;
  }

  /* 3D PRODUCTS & SERVICES SECTION */
  .products-catalog-section {
    padding: 6rem 2rem;
    background: radial-gradient(circle at top right, rgba(16,185,129,0.06), transparent 50%),
                radial-gradient(circle at bottom left, rgba(6,78,59,0.08), transparent 50%),
                #f0fdf4;
    position: relative;
    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
  }
  .catalog-header {
    text-align: center;
    max-width: 860px;
    margin: 0 auto 3.5rem;
  }
  .catalog-tabs {
    display: flex;
    justify-content: center;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 2.5rem;
  }
  .catalog-tab-btn {
    background: var(--glass);
    border: 1px solid var(--border);
    padding: 10px 22px;
    border-radius: 999px;
    font-family: 'Orbitron', monospace;
    font-size: 0.85rem;
    font-weight: 700;
    color: var(--text-mid);
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    display: inline-flex;
    align-items: center;
    gap: 8px;
    backdrop-filter: blur(10px);
    box-shadow: var(--shadow-soft);
  }
  .catalog-tab-btn:hover {
    transform: translateY(-2px);
    border-color: var(--green-light);
    color: var(--green-dark);
  }
  .catalog-tab-btn.active {
    background: var(--green-dark);
    color: #00ff9d;
    border-color: #00ff9d;
    box-shadow: 0 0 20px rgba(0, 255, 157, 0.25);
  }

  /* Term Discount Switcher (Flyer Offers) */
  .term-discount-bar {
    background: rgba(10, 74, 46, 0.04);
    border: 1px solid rgba(16, 185, 129, 0.25);
    border-radius: 20px;
    padding: 1.2rem;
    max-width: 880px;
    margin: 0 auto 2.5rem;
    text-align: center;
  }
  .term-discount-pills {
    display: flex;
    justify-content: center;
    gap: 10px;
    flex-wrap: wrap;
    margin-top: 10px;
  }
  .term-pill {
    background: #fff;
    border: 1.5px solid var(--border);
    padding: 8px 16px;
    border-radius: 12px;
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--text-dark);
    cursor: pointer;
    transition: all 0.25s ease;
  }
  .term-pill.active {
    background: var(--green-mid);
    color: #fff;
    border-color: var(--green-mid);
    box-shadow: 0 4px 12px rgba(13, 110, 67, 0.25);
  }
  .bumper-offer-strip {
    background: linear-gradient(135deg, #fffbeb, #fef3c7);
    border: 1px dashed #d97706;
    border-radius: 12px;
    padding: 8px 16px;
    margin-top: 12px;
    font-size: 0.82rem;
    font-weight: 700;
    color: #92400e;
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  /* 3D Products Grid */
  .products-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
    gap: 2rem;
    max-width: 1320px;
    margin: 0 auto;
    perspective: 1000px;
  }
  .product-card-3d {
    background: rgba(255, 255, 255, 0.88);
    backdrop-filter: blur(14px);
    border: 1px solid rgba(16, 185, 129, 0.22);
    border-radius: var(--radius-md);
    padding: 1.8rem;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    transition: transform 0.35s ease, box-shadow 0.35s ease, border-color 0.35s ease;
    box-shadow: 0 10px 30px rgba(10, 74, 46, 0.05);
    overflow: hidden;
  }
  .product-card-3d:hover {
    transform: translateY(-8px) rotateX(2deg) rotateY(-1deg);
    border-color: var(--green-light);
    box-shadow: 0 20px 45px rgba(10, 74, 46, 0.14), 0 0 25px rgba(16, 185, 129, 0.12);
  }
  .product-card-3d::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 4px;
    background: linear-gradient(90deg, #10b981, #00ff9d, #34d399);
    opacity: 0.8;
  }
  .product-badge-float {
    position: absolute;
    top: 1rem; right: 1rem;
    font-family: 'Space Mono', monospace;
    font-size: 0.65rem;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 999px;
    background: rgba(16,185,129,0.12);
    color: var(--green-mid);
    border: 1px solid rgba(16,185,129,0.25);
  }
  .product-card-title {
    font-family: 'Syne', sans-serif;
    font-size: 1.25rem;
    font-weight: 800;
    color: var(--green-dark);
    margin-bottom: 0.5rem;
    line-height: 1.3;
    padding-right: 5rem;
  }
  .product-card-desc {
    font-size: 0.88rem;
    color: var(--text-mid);
    line-height: 1.5;
    margin-bottom: 1.2rem;
  }
  .product-features-box {
    background: rgba(240, 253, 244, 0.65);
    border-radius: 10px;
    padding: 0.9rem;
    margin-bottom: 1.2rem;
  }
  .product-feature-row {
    font-size: 0.8rem;
    color: #334155;
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin-bottom: 5px;
  }
  .product-feature-row:last-child { margin-bottom: 0; }
  .product-feature-row svg {
    color: var(--green-mid);
    flex-shrink: 0;
    margin-top: 2px;
  }
  .product-price-strip {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding-top: 1rem;
    border-top: 1px dashed rgba(16, 185, 129, 0.25);
    margin-top: auto;
  }
  .product-price-amount {
    font-family: 'Orbitron', monospace;
    font-size: 1.45rem;
    font-weight: 800;
    color: var(--green-dark);
  }
  .product-price-sub {
    font-size: 0.72rem;
    color: var(--text-muted);
    font-family: 'Space Mono', monospace;
  }
  .product-book-btn {
    width: 100%;
    margin-top: 1rem;
    background: linear-gradient(135deg, var(--green-mid), var(--green-dark));
    color: #fff;
    border: none;
    padding: 10px 18px;
    border-radius: 12px;
    font-family: 'Orbitron', monospace;
    font-size: 0.8rem;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.25s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    box-shadow: 0 4px 14px rgba(13, 110, 67, 0.25);
  }
  .product-book-btn:hover {
    background: linear-gradient(135deg, #10b981, #0d6e43);
    box-shadow: 0 6px 20px rgba(16, 185, 129, 0.35);
    transform: translateY(-2px);
  }

  /* DEMO PROJECTS SECTION (BELOW SHOWCASE) */
  .demo-projects-section {
    padding: 6rem 2rem;
    background: linear-gradient(180deg, #f0fdf4 0%, #e6f9ed 100%);
    border-bottom: 1px solid var(--border);
    position: relative;
  }
  .demo-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
    gap: 2rem;
    max-width: 1320px;
    margin: 0 auto;
  }
  .demo-card {
    background: #ffffff;
    border: 1px solid rgba(16, 185, 129, 0.22);
    border-radius: 20px;
    overflow: hidden;
    box-shadow: 0 10px 30px rgba(10, 74, 46, 0.06);
    transition: all 0.3s ease;
    display: flex;
    flex-direction: column;
  }
  .demo-card:hover {
    transform: translateY(-6px);
    box-shadow: 0 20px 40px rgba(10, 74, 46, 0.12);
    border-color: var(--green-light);
  }
  .demo-card-banner {
    background: linear-gradient(135deg, #0a4a2e, #0d6e43);
    padding: 1.5rem;
    position: relative;
    color: #fff;
  }
  .demo-card-badge {
    position: absolute;
    top: 1rem; right: 1rem;
    background: rgba(0, 255, 157, 0.18);
    border: 1px solid #00ff9d;
    color: #00ff9d;
    font-family: 'Space Mono', monospace;
    font-size: 0.65rem;
    padding: 3px 8px;
    border-radius: 999px;
  }
  .demo-card-body {
    padding: 1.5rem;
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .demo-credentials-pill {
    background: #fef3c7;
    border: 1px solid #f59e0b;
    border-radius: 10px;
    padding: 0.6rem 0.8rem;
    margin: 0.8rem 0;
    font-family: 'Space Mono', monospace;
    font-size: 0.73rem;
    color: #78350f;
  }
  .demo-tech-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 1.2rem;
  }
  .demo-tech-chip {
    font-size: 0.68rem;
    font-family: 'Space Mono', monospace;
    background: rgba(16, 185, 129, 0.08);
    color: var(--green-dark);
    padding: 3px 8px;
    border-radius: 6px;
    border: 1px solid rgba(16, 185, 129, 0.15);
  }
  .demo-card-actions {
    display: flex;
    gap: 10px;
  }
  .demo-btn-live {
    flex: 1;
    text-align: center;
    background: linear-gradient(135deg, var(--green-mid), var(--green-dark));
    color: #fff;
    padding: 10px 14px;
    border-radius: 10px;
    font-family: 'Orbitron', monospace;
    font-size: 0.78rem;
    font-weight: 700;
    text-decoration: none;
    transition: all 0.25s ease;
  }
  .demo-btn-live:hover {
    background: linear-gradient(135deg, #10b981, #0d6e43);
    color: #fff;
  }

  /* SWIGGY-STYLE BOOKING & ADD-ONS DRAWER */
  .swiggy-drawer-backdrop {
    position: fixed;
    top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(15, 23, 42, 0.6);
    backdrop-filter: blur(6px);
    z-index: 9999;
    opacity: 0;
    visibility: hidden;
    transition: all 0.3s ease;
  }
  .swiggy-drawer-backdrop.active {
    opacity: 1;
    visibility: visible;
  }
  .swiggy-drawer {
    position: fixed;
    top: 0; right: -550px; bottom: 0;
    width: 100%;
    max-width: 520px;
    background: #ffffff;
    box-shadow: -10px 0 40px rgba(0, 0, 0, 0.25);
    z-index: 10000;
    transition: right 0.35s cubic-bezier(0.16, 1, 0.3, 1);
    display: flex;
    flex-direction: column;
  }
  .swiggy-drawer.active {
    right: 0;
  }
  .swiggy-drawer-header {
    padding: 1.5rem;
    background: linear-gradient(135deg, #0a4a2e, #0d6e43);
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .swiggy-drawer-header h3 {
    font-family: 'Syne', sans-serif;
    font-size: 1.3rem;
    font-weight: 800;
  }
  .swiggy-drawer-close {
    background: rgba(255, 255, 255, 0.15);
    border: none;
    color: #fff;
    width: 34px; height: 34px;
    border-radius: 50%;
    font-size: 1.2rem;
    cursor: pointer;
  }
  .swiggy-drawer-body {
    padding: 1.5rem;
    overflow-y: auto;
    flex-grow: 1;
  }
  .swiggy-service-summary {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 14px;
    padding: 1.2rem;
    margin-bottom: 1.5rem;
  }
  .swiggy-addons-container {
    margin-bottom: 1.5rem;
  }
  .swiggy-addon-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 14px;
    border: 1.5px solid #e2e8f0;
    border-radius: 12px;
    margin-bottom: 10px;
    cursor: pointer;
    transition: all 0.2s ease;
  }
  .swiggy-addon-card:hover {
    border-color: var(--green-light);
    background: rgba(240, 253, 244, 0.4);
  }
  .swiggy-addon-card.selected {
    border-color: var(--green-light);
    background: rgba(240, 253, 244, 0.9);
  }
  .swiggy-addon-checkbox {
    width: 20px; height: 20px;
    accent-color: var(--green-mid);
    cursor: pointer;
  }
  .swiggy-bill-box {
    background: #f0fdf4;
    border: 1px dashed var(--green-light);
    border-radius: 14px;
    padding: 1.2rem;
    margin-bottom: 1.5rem;
  }
  .bill-row {
    display: flex;
    justify-content: space-between;
    font-size: 0.85rem;
    color: #475569;
    margin-bottom: 6px;
  }
  .bill-row.total {
    font-family: 'Orbitron', monospace;
    font-size: 1.15rem;
    font-weight: 800;
    color: var(--green-dark);
    border-top: 1px solid rgba(16, 185, 129, 0.25);
    padding-top: 8px;
    margin-top: 8px;
  }
  .swiggy-auth-notice {
    background: #eff6ff;
    border: 1px solid #93c5fd;
    border-radius: 12px;
    padding: 1rem;
    margin-bottom: 1.2rem;
    font-size: 0.85rem;
    color: #1e40af;
  }
  .swiggy-drawer-footer {
    padding: 1.2rem 1.5rem;
    background: #ffffff;
    border-top: 1px solid #e2e8f0;
  }

  /* MODALS FOR CLIENT & ADMIN PANELS */
  .portal-modal-backdrop {
    position: fixed;
    top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(15, 23, 42, 0.75);
    backdrop-filter: blur(8px);
    z-index: 10000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.5rem;
    opacity: 0;
    visibility: hidden;
    transition: all 0.3s ease;
  }
  .portal-modal-backdrop.active {
    opacity: 1;
    visibility: visible;
  }
  .portal-modal-box {
    background: #ffffff;
    width: 100%;
    max-width: 1050px;
    max-height: 90vh;
    border-radius: 24px;
    box-shadow: 0 25px 60px rgba(0,0,0,0.3);
    border: 1px solid var(--border);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .portal-header {
    padding: 1.2rem 2rem;
    background: linear-gradient(135deg, #0a4a2e, #0d6e43);
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .portal-nav-tabs {
    display: flex;
    gap: 8px;
    background: #f1f5f9;
    padding: 8px 1.5rem;
    border-bottom: 1px solid #e2e8f0;
    overflow-x: auto;
  }
  .portal-tab-pill {
    padding: 6px 16px;
    border-radius: 999px;
    font-size: 0.8rem;
    font-weight: 700;
    color: #475569;
    background: transparent;
    border: none;
    cursor: pointer;
  }
  .portal-tab-pill.active {
    background: var(--green-mid);
    color: #ffffff;
  }
  .portal-content-body {
    padding: 1.8rem;
    overflow-y: auto;
    flex-grow: 1;
  }

  /* Admin KPI Cards */
  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1.2rem;
    margin-bottom: 2rem;
  }
  .kpi-card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 16px;
    padding: 1.2rem;
    display: flex;
    flex-direction: column;
  }
  .kpi-val {
    font-family: 'Orbitron', monospace;
    font-size: 1.6rem;
    font-weight: 800;
    color: var(--green-dark);
    margin-top: 4px;
  }

  /* Data Table */
  .portal-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.85rem;
  }
  .portal-table th {
    background: #f8fafc;
    padding: 10px 12px;
    text-align: left;
    font-weight: 700;
    color: #475569;
    border-bottom: 1.5px solid #e2e8f0;
  }
  .portal-table td {
    padding: 12px;
    border-bottom: 1px solid #e2e8f0;
    color: #1e293b;
    vertical-align: middle;
  }
  .status-pill {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: capitalize;
  }
  .status-pending { background: #fef3c7; color: #b45309; }
  .status-in_progress { background: #e0e7ff; color: #4338ca; }
  .status-completed { background: #dcfce7; color: #15803d; }
  .status-cancelled { background: #fee2e2; color: #b91c1c; }

  /* Live Chat Image & Doc Sharing */
  .chat-attachment-btn {
    background: transparent;
    border: none;
    color: var(--text-muted);
    cursor: pointer;
    padding: 6px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .chat-attachment-btn:hover { color: var(--green-mid); background: #f1f5f9; }
  .chat-media-preview-container {
    padding: 6px 12px;
    background: #f8fafc;
    border-top: 1px solid #e2e8f0;
    display: none;
    align-items: center;
    gap: 8px;
  }
  .chat-img-thumb {
    max-width: 180px;
    max-height: 140px;
    border-radius: 8px;
    margin-top: 6px;
    display: block;
    cursor: pointer;
  }
  .chat-doc-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: rgba(16, 185, 129, 0.12);
    border: 1px solid rgba(16, 185, 129, 0.3);
    padding: 6px 12px;
    border-radius: 8px;
    font-size: 0.75rem;
    color: var(--green-dark);
    text-decoration: none;
    font-weight: 700;
    margin-top: 6px;
  }
"""

# Append CSS before </style>
if "</style>" in html and "/* SAAMPARK ENTERPRISE ADDITIONS" not in html:
    html = html.replace("</style>", NEW_CSS + "\n</style>", 1)
    print("CSS injected successfully!")
else:
    print("CSS already present or </style> not found")

# =====================================================================
# 2. NAVBAR ADDITIONS (Products, Demos, Login/Client, Admin, Cart)
# =====================================================================
NAV_TARGET = """    <li>
      <a href="#services" class="nav-glass-pill" id="navBtnServices">"""

NAV_REPLACEMENT = """    <li>
      <a href="#products" class="nav-glass-pill" id="navBtnProducts" style="border-color: rgba(16,185,129,0.4);">
        <span class="pill-icon-box" style="background:rgba(16,185,129,0.18);color:#0d6e43;">📦</span>
        <span>Products &amp; Pricing</span>
      </a>
    </li>
    <li>
      <a href="#demo-projects" class="nav-glass-pill" id="navBtnDemos" style="border-color: rgba(217,119,6,0.3);">
        <span class="pill-icon-box" style="background:rgba(251,191,36,0.18);color:#b45309;">💎</span>
        <span>Demo Projects</span>
      </a>
    </li>
    <li>
      <a href="#services" class="nav-glass-pill" id="navBtnServices">"""

if NAV_TARGET in html:
    html = html.replace(NAV_TARGET, NAV_REPLACEMENT, 1)
    print("Navbar links (Products & Demos) injected!")

LOGIN_TARGET = """  <a href="javascript:void(0)" class="nav-cta" onclick="event.preventDefault();">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="width:14px;height:14px;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
    LOGIN
  </a>"""

LOGIN_REPLACEMENT = """  <div style="display: flex; align-items: center; gap: 8px;">
    <a href="javascript:void(0)" class="nav-cta" id="navUserBtn" onclick="handleNavUserClick();" title="Client Portal">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="width:14px;height:14px;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
      <span id="navUserBtnText">CLIENT LOGIN</span>
    </a>
    <a href="javascript:void(0)" class="nav-cta" id="navAdminBtn" onclick="openAdminPanel();" style="background: linear-gradient(135deg,#0f172a,#1e293b); color:#00ff9d; border:1px solid rgba(0,255,157,0.3); font-size:0.75rem;" title="MySQL Admin Control Panel">
      🛡️ ADMIN
    </a>
  </div>"""

if LOGIN_TARGET in html:
    html = html.replace(LOGIN_TARGET, LOGIN_REPLACEMENT, 1)
    print("Navbar Login & Admin buttons injected!")

# =====================================================================
# 3. PRODUCTS & SERVICES 3D CATALOG SECTION (After #services, before #sectors)
# =====================================================================
PRODUCTS_SECTION_HTML = """
<!-- ====================================================
     PRODUCTS & SERVICES 3D MOTION CATALOG
     ==================================================== -->
<section class="products-catalog-section" id="products">
  <div class="catalog-header reveal">
    <div class="section-label">// COMPLETE PRODUCT & SERVICE CATALOG</div>
    <h2 class="section-title">Explore All Services As Products</h2>
    <p class="section-sub" style="margin: 0.8rem auto 0;">
      Browse our 45+ specialized solutions across Website Development, Mobile Apps, Cloud Infrastructure, and Digital Marketing with real-time Swiggy-style Add-on customizer.
    </p>
  </div>

  <!-- CATEGORY SWITCHER TABS -->
  <div class="catalog-tabs reveal">
    <button class="catalog-tab-btn active" onclick="switchCatalogTab('web_development', this)">
      <span>🌐</span> Website Development (12 Variants)
    </button>
    <button class="catalog-tab-btn" onclick="switchCatalogTab('mobile_app', this)">
      <span>📱</span> iOS & Android Apps (12 Variants)
    </button>
    <button class="catalog-tab-btn" onclick="switchCatalogTab('cloud_hosting', this)">
      <span>☁️</span> Cloud & Server Hosting (12 Variants)
    </button>
    <button class="catalog-tab-btn" onclick="switchCatalogTab('digital_marketing', this)">
      <span>🚀</span> Digital Marketing (9 Packages from Flyer)
    </button>
  </div>

  <!-- TERM DISCOUNT & BUMPER OFFERS BAR (Shown for Digital Marketing) -->
  <div class="term-discount-bar reveal" id="marketingDiscountBar" style="display: none;">
    <div style="font-family: 'Orbitron', monospace; font-size: 0.82rem; font-weight: 800; color: var(--green-dark);">
      🎁 SPECIAL MULTI-MONTH DISCOUNTS &amp; BUMPER BONUSES
    </div>
    <div class="term-discount-pills">
      <button class="term-pill active" onclick="setMarketingTerm(1, 0, this)">1 Month (Standard)</button>
      <button class="term-pill" onclick="setMarketingTerm(3, 5, this)">3 Months Plan <span class="badge-hot">5% OFF</span></button>
      <button class="term-pill" onclick="setMarketingTerm(6, 10, this)">6 Months Plan <span class="badge-hot">10% OFF</span></button>
      <button class="term-pill" onclick="setMarketingTerm(12, 20, this)">12 Months Plan <span class="badge-hot">20% OFF</span></button>
    </div>
    <div class="bumper-offer-strip">
      <span>🛺 1-YEAR PACKAGE SPECIAL FREE OFFER:</span> Book any 1 Year Package &amp; pay 100% upfront to get <strong>TOTO or Model FREE!</strong> + Free Ad multiplier (up to 18x free)!
    </div>
    <div style="margin-top: 8px; font-size: 0.78rem; color: #475569;">
      Helpline: <strong>9046232424</strong> | Phone: <strong>8170082678</strong> | Email: <strong>saamparkconsultancyservice@gmail.com</strong>
    </div>
  </div>

  <!-- 3D CARDS CONTAINER (RENDERED VIA JS) -->
  <div class="products-grid" id="productsGridContainer">
    <!-- Populated by renderProductsCatalog() -->
  </div>
</section>
"""

SERVICES_END_TARGET = '</section>\n\n<!-- ====================================================\n     SECTORS & INDUSTRY VERTICALS'
if '</section>\n\n<!-- ====================================================\n     SECTORS' in html:
    html = html.replace('</section>\n\n<!-- ====================================================\n     SECTORS', '</section>\n' + PRODUCTS_SECTION_HTML + '\n<!-- ====================================================\n     SECTORS', 1)
    print("Products Catalog section injected!")
else:
    # Alternative match
    html = html.replace('id="sectors">', 'id="sectors">\n' + PRODUCTS_SECTION_HTML, 1)

# =====================================================================
# 4. DEMO PROJECTS SECTION (Below #portfolio showcase, before #about)
# =====================================================================
DEMO_SECTION_HTML = """
<!-- ====================================================
     INTERACTIVE DEMO PROJECTS (BELOW SHOWCASE)
     ==================================================== -->
<section class="demo-projects-section" id="demo-projects">
  <div class="catalog-header reveal">
    <div class="section-label">// FUNCTIONAL PROTOTYPES &amp; PORTALS</div>
    <h2 class="section-title">Live Interactive Demo Projects</h2>
    <p class="section-sub" style="margin: 0.8rem auto 0;">
      Test-drive our fully functional management portals, retail ERP systems, e-commerce stores, and fintech terminals. Click to test live with instant demo credentials.
    </p>
  </div>

  <div class="demo-grid" id="demoProjectsContainer">
    <!-- Populated by renderDemoProjects() -->
  </div>
</section>
"""

PORTFOLIO_END_TARGET = '  <div class="deck-dots-container" id="projectDeckDots"></div>\n</section>'
if PORTFOLIO_END_TARGET in html:
    html = html.replace(PORTFOLIO_END_TARGET, PORTFOLIO_END_TARGET + '\n' + DEMO_SECTION_HTML, 1)
    print("Demo Projects section injected!")

with open("index.html", "w", encoding="utf-8") as f:
    f.write(html)

print("Part 1 complete: Styles, Nav, Products section, and Demo section written.")
