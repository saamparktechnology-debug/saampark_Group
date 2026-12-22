# implement_liquid_glass_and_auth_overhaul.py
import re

with open("index.html", "r", encoding="utf-8") as f:
    html = f.read()

# =====================================================================
# 1. LIQUID GLASS & AUTH SUITE CSS
# =====================================================================
LIQUID_CSS = """
  /* ===================================================================
     3D LIQUID GLASS & LUXURY AUTHENTICATION SUITE (AWWWARDS / VISION PRO)
     =================================================================== */

  /* 1. Navbar Portal Capsule (Fixes Overlapping Completely) */
  .nav-portal-capsule {
    display: inline-flex;
    align-items: center;
    background: rgba(255, 255, 255, 0.85);
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    border: 1.5px solid rgba(16, 185, 129, 0.35);
    border-radius: 999px;
    padding: 4px 6px;
    box-shadow: 0 4px 20px rgba(10, 74, 46, 0.08), inset 0 1px 1px rgba(255,255,255,0.8);
    align-self: center;
    flex-shrink: 0;
    z-index: 10;
    margin-left: 12px;
    transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .nav-portal-capsule:hover {
    border-color: var(--green-light);
    box-shadow: 0 8px 25px rgba(16, 185, 129, 0.2);
    transform: translateY(-1px);
  }
  .capsule-btn {
    border: none;
    background: transparent;
    padding: 7px 16px;
    border-radius: 999px;
    font-family: 'Syne', sans-serif;
    font-size: 0.82rem;
    font-weight: 700;
    color: #064e3b;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    transition: all 0.25s ease;
    white-space: nowrap;
    text-decoration: none;
  }
  .capsule-btn-client:hover {
    background: rgba(16, 185, 129, 0.12);
    color: #047857;
  }
  .user-status-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #10b981;
    box-shadow: 0 0 8px #10b981;
    display: inline-block;
  }
  .capsule-divider {
    width: 1px;
    height: 18px;
    background: rgba(16, 185, 129, 0.3);
    margin: 0 2px;
  }
  .capsule-btn-admin {
    background: linear-gradient(135deg, #022c22, #0f172a);
    color: #00ff9d;
    border: 1px solid rgba(0, 255, 157, 0.4);
    box-shadow: 0 2px 10px rgba(0, 255, 157, 0.2);
    padding: 7px 14px;
  }
  .capsule-btn-admin:hover {
    background: linear-gradient(135deg, #064e3b, #022c22);
    box-shadow: 0 4px 18px rgba(0, 255, 157, 0.35);
    color: #ffffff;
  }

  /* Hide from navbar on screens <= 1080px to prevent ANY collision */
  @media (max-width: 1080px) {
    .nav-portal-capsule {
      display: none !important;
    }
  }

  /* Mobile Portal Access Cards (Inside #mobileNav) */
  .mobile-portal-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 1rem 0;
    width: 100%;
  }
  .mobile-portal-card {
    background: rgba(255, 255, 255, 0.9);
    border: 1px solid rgba(16, 185, 129, 0.3);
    border-radius: 14px;
    padding: 10px 14px;
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
    cursor: pointer;
    font-family: 'Syne', sans-serif;
  }
  .mobile-portal-card strong {
    display: block;
    font-size: 0.88rem;
    color: #064e3b;
  }
  .mobile-portal-card small {
    display: block;
    font-size: 0.72rem;
    color: #64748b;
  }
  .mobile-portal-admin {
    background: linear-gradient(135deg, #022c22, #0f172a);
    border-color: rgba(0, 255, 157, 0.4);
  }
  .mobile-portal-admin strong {
    color: #00ff9d;
  }
  .mobile-portal-admin small {
    color: #94a3b8;
  }

  /* 2. Fluid Liquid Background Mesh Blobs */
  .liquid-mesh-container {
    position: absolute;
    top: 0; left: 0; right: 0; bottom: 0;
    overflow: hidden;
    pointer-events: none;
    z-index: 0;
  }
  .liquid-ambient-blob {
    position: absolute;
    filter: blur(65px);
    opacity: 0.55;
    mix-blend-mode: multiply;
    animation: liquidMorph 16s ease-in-out infinite alternate, liquidFloat 24s ease-in-out infinite alternate;
    pointer-events: none;
  }
  .liquid-blob-1 {
    top: 10%; left: 5%;
    width: 480px; height: 480px;
    background: radial-gradient(circle, #34d399 0%, #10b981 70%, transparent 100%);
    animation-delay: 0s;
  }
  .liquid-blob-2 {
    bottom: 15%; right: 5%;
    width: 520px; height: 520px;
    background: radial-gradient(circle, #00ff9d 0%, #059669 65%, transparent 100%);
    animation-delay: -5s;
  }
  .liquid-blob-3 {
    top: 45%; left: 40%;
    width: 420px; height: 420px;
    background: radial-gradient(circle, #6ee7b7 0%, #0d6e43 75%, transparent 100%);
    animation-delay: -10s;
  }

  @keyframes liquidMorph {
    0% { border-radius: 60% 40% 30% 70% / 60% 30% 70% 40%; }
    50% { border-radius: 30% 60% 70% 40% / 50% 60% 30% 60%; }
    100% { border-radius: 60% 40% 30% 70% / 60% 30% 70% 40%; }
  }
  @keyframes liquidFloat {
    0% { transform: translate(0px, 0px) rotate(0deg) scale(1); }
    50% { transform: translate(45px, -35px) rotate(180deg) scale(1.1); }
    100% { transform: translate(-30px, 40px) rotate(360deg) scale(0.95); }
  }

  /* 3. Liquid Glass Shimmer on Buttons & Interactive Elements */
  .btn-primary, .product-book-btn, .demo-btn-live {
    position: relative;
    overflow: hidden;
  }
  .btn-primary::after, .product-book-btn::after, .demo-btn-live::after {
    content: '';
    position: absolute;
    top: -50%; left: -60%;
    width: 40%; height: 200%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent);
    transform: rotate(25deg);
    transition: none;
    pointer-events: none;
  }
  .btn-primary:hover::after, .product-book-btn:hover::after, .demo-btn-live:hover::after {
    left: 140%;
    transition: left 0.75s ease-in-out;
  }

  /* 4. Luxury Liquid Glass Authentication Suite Modal */
  .auth-modal-backdrop {
    position: fixed;
    top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(10, 30, 20, 0.72);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    z-index: 100001;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.5rem;
    opacity: 0;
    visibility: hidden;
    transition: all 0.35s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .auth-modal-backdrop.active {
    opacity: 1;
    visibility: visible;
  }
  .auth-glass-box {
    width: 100%;
    max-width: 490px;
    background: rgba(255, 255, 255, 0.88);
    backdrop-filter: blur(35px) saturate(200%);
    -webkit-backdrop-filter: blur(35px) saturate(200%);
    border: 1.5px solid rgba(255, 255, 255, 0.85);
    border-radius: 28px;
    box-shadow: 0 35px 80px rgba(6, 78, 59, 0.25), 0 0 40px rgba(0, 255, 157, 0.15), inset 0 0 25px rgba(255,255,255,0.7);
    padding: 2.2rem;
    position: relative;
    overflow: hidden;
    transform: scale(0.92);
    transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .auth-modal-backdrop.active .auth-glass-box {
    transform: scale(1);
  }
  .auth-glass-box::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 5px;
    background: linear-gradient(90deg, #10b981, #00ff9d, #38bdf8, #8b5cf6, #10b981);
    background-size: 200% 100%;
    animation: liquidGradientSweep 6s linear infinite;
  }
  @keyframes liquidGradientSweep {
    0% { background-position: 0% 0%; }
    100% { background-position: 200% 0%; }
  }

  /* Segmented Liquid Glass Auth Switcher */
  .auth-switcher-wrap {
    display: flex;
    background: rgba(10, 74, 46, 0.08);
    padding: 5px;
    border-radius: 999px;
    margin-bottom: 1.8rem;
    border: 1px solid rgba(16, 185, 129, 0.2);
  }
  .auth-switch-btn {
    flex: 1;
    border: none;
    background: transparent;
    padding: 9px 16px;
    border-radius: 999px;
    font-family: 'Syne', sans-serif;
    font-size: 0.85rem;
    font-weight: 700;
    color: #475569;
    cursor: pointer;
    transition: all 0.25s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  .auth-switch-btn.active {
    background: #ffffff;
    color: var(--green-dark);
    box-shadow: 0 4px 15px rgba(10, 74, 46, 0.12);
  }
  .auth-switch-btn.active.admin-mode {
    background: linear-gradient(135deg, #022c22, #0f172a);
    color: #00ff9d;
    box-shadow: 0 4px 18px rgba(0, 255, 157, 0.25);
  }

  /* Floating Modern Inputs */
  .auth-field-group {
    margin-bottom: 1.2rem;
    text-align: left;
  }
  .auth-field-label {
    display: block;
    font-size: 0.8rem;
    font-weight: 700;
    color: #334155;
    margin-bottom: 6px;
  }
  .auth-input-wrapper {
    position: relative;
    display: flex;
    align-items: center;
  }
  .auth-input-icon {
    position: absolute;
    left: 14px;
    color: #64748b;
    pointer-events: none;
    display: flex;
    align-items: center;
  }
  .auth-text-input {
    width: 100%;
    padding: 11px 14px 11px 42px;
    border-radius: 12px;
    border: 1.5px solid #cbd5e1;
    background: rgba(255, 255, 255, 0.9);
    font-family: 'Syne', sans-serif;
    font-size: 0.9rem;
    color: #0f172a;
    transition: all 0.25s ease;
  }
  .auth-text-input:focus {
    border-color: var(--green-light);
    background: #ffffff;
    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2);
    outline: none;
  }
  .auth-pwd-toggle {
    position: absolute;
    right: 12px;
    background: none;
    border: none;
    color: #64748b;
    cursor: pointer;
    padding: 4px;
    display: flex;
    align-items: center;
  }
  .auth-pwd-toggle:hover { color: var(--green-dark); }

  .quick-cred-chip {
    background: rgba(16, 185, 129, 0.08);
    border: 1px dashed rgba(16, 185, 129, 0.4);
    border-radius: 10px;
    padding: 8px 12px;
    font-family: 'Space Mono', monospace;
    font-size: 0.73rem;
    color: #065f46;
    margin-top: 10px;
    cursor: pointer;
    transition: all 0.2s ease;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .quick-cred-chip:hover {
    background: rgba(16, 185, 129, 0.16);
    border-color: var(--green-mid);
  }
"""

if "/* 3D LIQUID GLASS & LUXURY AUTHENTICATION SUITE" not in html:
    html = html.replace("</style>", LIQUID_CSS + "\n</style>", 1)
    print("Liquid Glass CSS injected!")

# =====================================================================
# 2. REPLACE NAVBAR BUTTONS WITH LIQUID PORTAL CAPSULE
# =====================================================================
NAV_BUTTONS_OLD = """  <div style="display: flex; align-items: center; gap: 8px;">
    <a href="javascript:void(0)" class="nav-cta" id="navUserBtn" onclick="handleNavUserClick();" title="Client Portal">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="width:14px;height:14px;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
      <span id="navUserBtnText">CLIENT LOGIN</span>
    </a>
    <a href="javascript:void(0)" class="nav-cta" id="navAdminBtn" onclick="openAdminPanel();" style="background: linear-gradient(135deg,#0f172a,#1e293b); color:#00ff9d; border:1px solid rgba(0,255,157,0.3); font-size:0.75rem;" title="MySQL Admin Control Panel">
      🛡️ ADMIN
    </a>
  </div>"""

NAV_CAPSULE_NEW = """  <!-- LUXURY LIQUID GLASS PORTAL CAPSULE (Zero Overlap Guaranteed) -->
  <div class="nav-portal-capsule" id="navPortalCapsule">
    <button class="capsule-btn capsule-btn-client" id="navUserBtn" onclick="handleNavUserClick();" title="Client Portal">
      <span class="user-status-dot" id="navUserStatusDot"></span>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
      <span id="navUserBtnText">Client Login</span>
    </button>
    <div class="capsule-divider"></div>
    <button class="capsule-btn capsule-btn-admin" id="navAdminBtn" onclick="openAuthModal('admin');" title="Master Admin Terminal">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
      <span>Admin</span>
    </button>
  </div>"""

if NAV_BUTTONS_OLD in html:
    html = html.replace(NAV_BUTTONS_OLD, NAV_CAPSULE_NEW, 1)
    print("Navbar capsule replaced successfully!")
else:
    print("Warning: NAV_BUTTONS_OLD not matched exactly, checking alternative")

# Add Mobile Portal Cards inside #mobileNav
MOBILE_NAV_CTA_TARGET = '<a href="https://saampark.com" class="mobile-nav-cta" onclick="closeMobileNav()" target="_blank" rel="noopener noreferrer">VISIT STORE &rarr;</a>'
MOBILE_PORTAL_CARDS = """  <!-- MOBILE PORTAL ACCESS CARDS -->
  <div class="mobile-portal-group">
    <button class="mobile-portal-card" onclick="closeMobileNav(); handleNavUserClick();">
      <span style="font-size:1.3rem;">👤</span>
      <div>
        <strong id="mobileNavUserTitle">Client Portal</strong>
        <small id="mobileNavUserSub">Track orders, milestones &amp; GST invoices</small>
      </div>
    </button>
    <button class="mobile-portal-card mobile-portal-admin" onclick="closeMobileNav(); openAuthModal('admin');">
      <span style="font-size:1.3rem;">🛡️</span>
      <div>
        <strong>Admin Control Terminal</strong>
        <small>Full MySQL &amp; Service Management</small>
      </div>
    </button>
  </div>
  """ + MOBILE_NAV_CTA_TARGET

if MOBILE_NAV_CTA_TARGET in html and 'mobile-portal-group' not in html:
    html = html.replace(MOBILE_NAV_CTA_TARGET, MOBILE_PORTAL_CARDS, 1)
    print("Mobile Portal cards injected into #mobileNav!")

# =====================================================================
# 3. LIQUID GLASS AMBIENT MESH BLOBS IN HERO & SECTIONS
# =====================================================================
HERO_SHAPE_TARGET = '<div class="hero-shape shape1"></div>\n  <div class="hero-shape shape2"></div>'
LIQUID_HERO_MESH = """  <div class="hero-shape shape1"></div>
  <div class="hero-shape shape2"></div>
  <!-- 3D Liquid Fluid Morphing Blobs -->
  <div class="liquid-mesh-container">
    <div class="liquid-ambient-blob liquid-blob-1"></div>
    <div class="liquid-ambient-blob liquid-blob-2"></div>
    <div class="liquid-ambient-blob liquid-blob-3"></div>
  </div>"""

if HERO_SHAPE_TARGET in html and 'liquid-mesh-container' not in html:
    html = html.replace(HERO_SHAPE_TARGET, LIQUID_HERO_MESH, 1)
    print("Liquid Mesh Blobs injected into Hero!")

# =====================================================================
# 4. LUXURY LIQUID GLASS AUTH MODAL HTML
# =====================================================================
AUTH_MODAL_HTML = """
<!-- ====================================================
     LUXURY 3D LIQUID GLASS AUTHENTICATION SUITE
     ==================================================== -->
<div class="auth-modal-backdrop" id="authModal" onclick="handleAuthBackdropClick(event)">
  <div class="auth-glass-box">
    <button class="swiggy-drawer-close" onclick="closeAuthModal()" style="position:absolute; top:1.2rem; right:1.2rem; background:rgba(0,0,0,0.06); color:#334155;">&times;</button>

    <div style="text-align:center; margin-bottom:1.4rem;">
      <div style="font-family:'Space Mono',monospace; font-size:0.68rem; font-weight:700; color:var(--green-mid); letter-spacing:1px; text-transform:uppercase; margin-bottom:4px;">
        SAAMPARK SECURE GATEWAY
      </div>
      <h3 style="font-family:'Syne',sans-serif; font-size:1.45rem; font-weight:800; color:var(--green-dark); margin:0;">
        Access Your Terminal
      </h3>
    </div>

    <!-- Segmented Liquid Switcher: Client vs Admin -->
    <div class="auth-switcher-wrap">
      <button class="auth-switch-btn active" id="authTabBtnClient" onclick="setAuthView('client')">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        <span>Client Portal</span>
      </button>
      <button class="auth-switch-btn" id="authTabBtnAdmin" onclick="setAuthView('admin')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        <span>Admin Terminal</span>
      </button>
    </div>

    <!-- CLIENT AUTH VIEW -->
    <div id="authViewClient">
      <div style="display:flex; gap:8px; margin-bottom:1.2rem;">
        <button id="authSubTabLogin" onclick="setClientAuthMode('login')" style="flex:1; padding:7px; border-radius:10px; border:none; background:var(--green-mid); color:#fff; font-weight:700; font-size:0.8rem; cursor:pointer;">Sign In</button>
        <button id="authSubTabRegister" onclick="setClientAuthMode('register')" style="flex:1; padding:7px; border-radius:10px; border:1px solid #cbd5e1; background:#fff; color:#475569; font-weight:700; font-size:0.8rem; cursor:pointer;">Create Account</button>
      </div>

      <!-- Client Login Form -->
      <form id="authClientLoginForm" onsubmit="handleAuthSuiteClientLogin(event)">
        <div class="auth-field-group">
          <label class="auth-field-label">Client Email:</label>
          <div class="auth-input-wrapper">
            <span class="auth-input-icon"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg></span>
            <input type="email" id="authClientEmail" required value="client@saampark.com" class="auth-text-input">
          </div>
        </div>

        <div class="auth-field-group">
          <label class="auth-field-label">Password:</label>
          <div class="auth-input-wrapper">
            <span class="auth-input-icon"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>
            <input type="password" id="authClientPassword" required value="client123" class="auth-text-input">
            <button type="button" class="auth-pwd-toggle" onclick="togglePasswordVisibility('authClientPassword')">
              <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>
        </div>

        <button type="submit" class="product-book-btn" style="margin:0; width:100%; padding:11px; font-size:0.88rem;">
          SIGN IN TO CLIENT PORTAL &rarr;
        </button>

        <div class="quick-cred-chip" onclick="quickFillAuthClient('client@saampark.com', 'client123')">
          <span>⚡ Click to Fill Verified Demo Client</span>
          <strong>client123</strong>
        </div>
      </form>

      <!-- Client Register Form -->
      <form id="authClientRegisterForm" onsubmit="handleAuthSuiteClientRegister(event)" style="display:none;">
        <div class="auth-field-group" style="margin-bottom:8px;">
          <label class="auth-field-label">Full Name:</label>
          <div class="auth-input-wrapper">
            <span class="auth-input-icon"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>
            <input type="text" id="authRegName" required placeholder="Alex Kumar" class="auth-text-input">
          </div>
        </div>
        <div class="auth-field-group" style="margin-bottom:8px;">
          <label class="auth-field-label">Business Email:</label>
          <div class="auth-input-wrapper">
            <span class="auth-input-icon"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg></span>
            <input type="email" id="authRegEmail" required placeholder="alex@company.com" class="auth-text-input">
          </div>
        </div>
        <div class="auth-field-group" style="margin-bottom:8px;">
          <label class="auth-field-label">Phone / WhatsApp:</label>
          <div class="auth-input-wrapper">
            <span class="auth-input-icon"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg></span>
            <input type="tel" id="authRegPhone" required placeholder="+91 9046232424" class="auth-text-input">
          </div>
        </div>
        <div class="auth-field-group" style="margin-bottom:12px;">
          <label class="auth-field-label">Create Password:</label>
          <div class="auth-input-wrapper">
            <span class="auth-input-icon"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>
            <input type="password" id="authRegPassword" required placeholder="••••••••" class="auth-text-input">
          </div>
        </div>
        <button type="submit" class="product-book-btn" style="margin:0; width:100%; padding:11px; font-size:0.88rem;">
          REGISTER CLIENT ACCOUNT &rarr;
        </button>
      </form>
    </div>

    <!-- ADMIN AUTH VIEW (CYBER TERMINAL) -->
    <div id="authViewAdmin" style="display:none;">
      <div style="background:#022c22; border:1px solid rgba(0,255,157,0.3); border-radius:12px; padding:10px 14px; margin-bottom:1.2rem; display:flex; align-items:center; gap:10px;">
        <span style="font-size:1.3rem;">🛡️</span>
        <div>
          <div style="font-family:'Space Mono',monospace; font-size:0.75rem; color:#00ff9d; font-weight:800;">ROOT TERMINAL ACCESS</div>
          <div style="font-size:0.7rem; color:#94a3b8;">XAMPP MySQL Active Node • 127.0.0.1:3306</div>
        </div>
      </div>

      <form id="authAdminLoginForm" onsubmit="handleAuthSuiteAdminLogin(event)">
        <div class="auth-field-group">
          <label class="auth-field-label">Master Admin ID:</label>
          <div class="auth-input-wrapper">
            <span class="auth-input-icon"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></span>
            <input type="email" id="authAdminEmail" required value="admin@saampark.com" class="auth-text-input">
          </div>
        </div>

        <div class="auth-field-group">
          <label class="auth-field-label">Admin Security Key:</label>
          <div class="auth-input-wrapper">
            <span class="auth-input-icon"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>
            <input type="password" id="authAdminPassword" required value="admin123" class="auth-text-input">
            <button type="button" class="auth-pwd-toggle" onclick="togglePasswordVisibility('authAdminPassword')">
              <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>
        </div>

        <button type="submit" class="product-book-btn" style="margin:0; width:100%; padding:11px; font-size:0.88rem; background:linear-gradient(135deg, #022c22, #0f172a); border:1px solid #00ff9d; color:#00ff9d; box-shadow:0 0 15px rgba(0,255,157,0.2);">
          UNLOCK MASTER ADMIN PANEL &rarr;
        </button>

        <div class="quick-cred-chip" onclick="quickFillAuthAdmin('admin@saampark.com', 'admin123')" style="border-color:rgba(0,255,157,0.4); background:rgba(2,44,34,0.4); color:#00ff9d;">
          <span>⚡ Click to Fill Root Admin Key</span>
          <strong>admin123</strong>
        </div>
      </form>
    </div>
  </div>
</div>
"""

if '<div class="auth-modal-backdrop" id="authModal">' not in html:
    html = html.replace('<!-- ====================================================\n     CLIENT PORTAL MODAL', AUTH_MODAL_HTML + '\n<!-- ====================================================\n     CLIENT PORTAL MODAL', 1)
    print("Auth Modal HTML injected!")

# =====================================================================
# 5. JAVASCRIPT CONTROLLERS FOR AUTH SUITE & LIQUID EFFECTS
# =====================================================================
AUTH_JS = """
// =====================================================================
// LUXURY AUTHENTICATION SUITE CONTROLLER
// =====================================================================
function openAuthModal(defaultMode = 'client') {
  const modal = document.getElementById('authModal');
  if (!modal) return;
  setAuthView(defaultMode);
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeAuthModal() {
  const modal = document.getElementById('authModal');
  if (modal) modal.classList.remove('active');
  document.body.style.overflow = '';
}

function handleAuthBackdropClick(e) {
  if (e.target.id === 'authModal') closeAuthModal();
}

function setAuthView(mode) {
  const vClient = document.getElementById('authViewClient');
  const vAdmin = document.getElementById('authViewAdmin');
  const tClient = document.getElementById('authTabBtnClient');
  const tAdmin = document.getElementById('authTabBtnAdmin');

  if (mode === 'admin') {
    vClient.style.display = 'none';
    vAdmin.style.display = 'block';
    tClient.classList.remove('active');
    tAdmin.classList.add('active', 'admin-mode');
  } else {
    vClient.style.display = 'block';
    vAdmin.style.display = 'none';
    tAdmin.classList.remove('active', 'admin-mode');
    tClient.classList.add('active');
  }
}

function setClientAuthMode(mode) {
  const fLogin = document.getElementById('authClientLoginForm');
  const fReg = document.getElementById('authClientRegisterForm');
  const tLogin = document.getElementById('authSubTabLogin');
  const tReg = document.getElementById('authSubTabRegister');

  if (mode === 'register') {
    fLogin.style.display = 'none';
    fReg.style.display = 'block';
    tLogin.style.background = '#fff';
    tLogin.style.color = '#475569';
    tLogin.style.border = '1px solid #cbd5e1';
    tReg.style.background = 'var(--green-mid)';
    tReg.style.color = '#fff';
    tReg.style.border = 'none';
  } else {
    fLogin.style.display = 'block';
    fReg.style.display = 'none';
    tLogin.style.background = 'var(--green-mid)';
    tLogin.style.color = '#fff';
    tLogin.style.border = 'none';
    tReg.style.background = '#fff';
    tReg.style.color = '#475569';
    tReg.style.border = '1px solid #cbd5e1';
  }
}

function togglePasswordVisibility(id) {
  const input = document.getElementById(id);
  if (!input) return;
  input.type = input.type === 'password' ? 'text' : 'password';
}

function quickFillAuthClient(e, p) {
  document.getElementById('authClientEmail').value = e;
  document.getElementById('authClientPassword').value = p;
}

function quickFillAuthAdmin(e, p) {
  document.getElementById('authAdminEmail').value = e;
  document.getElementById('authAdminPassword').value = p;
}

function handleAuthSuiteClientLogin(e) {
  e.preventDefault();
  const em = document.getElementById('authClientEmail').value.trim();
  const pw = document.getElementById('authClientPassword').value.trim();

  if (em === 'admin@saampark.com') {
    currentUser = { id: 1, name: 'Saampark Master Admin', email: em, phone: '+91 9046232424', role: 'admin' };
  } else {
    currentUser = { id: 2, name: 'Verified Enterprise Client', email: em, phone: '+91 9091518567', role: 'client', company_name: 'Apex Global Retail' };
  }

  localStorage.setItem('str_user', JSON.stringify(currentUser));
  updateNavUserUI();
  closeAuthModal();
  showToast(`Welcome back, ${currentUser.name}! Logged in to Client Portal.`, 'success');
  openClientPortal('bookings');
}

function handleAuthSuiteClientRegister(e) {
  e.preventDefault();
  const name = document.getElementById('authRegName').value.trim();
  const email = document.getElementById('authRegEmail').value.trim();
  const phone = document.getElementById('authRegPhone').value.trim();

  currentUser = { id: Date.now(), name, email, phone, role: 'client' };
  localStorage.setItem('str_user', JSON.stringify(currentUser));
  updateNavUserUI();
  closeAuthModal();
  showToast(`Account created for ${name}! Welcome to Saampark.`, 'success');
  openClientPortal('bookings');
}

function handleAuthSuiteAdminLogin(e) {
  e.preventDefault();
  const pw = document.getElementById('authAdminPassword').value.trim();

  if (pw === 'admin123' || pw === 'admin') {
    adminAuthenticated = true;
    closeAuthModal();
    showToast('Root Admin Key Verified • Terminal Unlocked', 'success');
    openAdminPanel();
  } else {
    showToast('Invalid Admin Security Key. Please try again.', 'error');
  }
}

// Update Nav User UI to support compact capsule
const originalUpdateNavUI = updateNavUserUI;
updateNavUserUI = function() {
  const btnText = document.getElementById('navUserBtnText');
  const dot = document.getElementById('navUserStatusDot');
  const mTitle = document.getElementById('mobileNavUserTitle');
  const mSub = document.getElementById('mobileNavUserSub');

  if (currentUser) {
    const fName = currentUser.name.split(' ')[0];
    if (btnText) btnText.textContent = `${fName} (Portal)`;
    if (dot) dot.style.background = '#00ff9d';
    if (mTitle) mTitle.textContent = `${currentUser.name} (Portal)`;
    if (mSub) mSub.textContent = currentUser.email;
  } else {
    if (btnText) btnText.textContent = 'Client Login';
    if (dot) dot.style.background = '#94a3b8';
    if (mTitle) mTitle.textContent = 'Client Portal';
    if (mSub) mSub.textContent = 'Track orders, milestones & GST invoices';
  }
};
"""

if "openAuthModal" not in html:
    html = html.replace('// Toast Notification Controller', AUTH_JS + '\n// Toast Notification Controller', 1)
    print("Auth JS Controller injected!")

with open("index.html", "w", encoding="utf-8") as f:
    f.write(html)

print("Liquid glass overhaul applied successfully!")
