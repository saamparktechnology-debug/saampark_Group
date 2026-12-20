<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>All Projects Portfolio | Saampark Technology & Research</title>
  <link rel="icon" type="image/png" href="./imageLogo/saampark-logo.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet">
  <style>
    :root {
      --green-dark: #047857;
      --green-mid: #10b981;
      --green-light: #34d399;
      --bg: #eef7f2;
      --ink: #0f172a;
      --muted: #475569;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: 'Plus Jakarta Sans', sans-serif;
      background: radial-gradient(circle at 15% 10%, rgba(52, 211, 153, 0.18), transparent 45%),
                  radial-gradient(circle at 85% 90%, rgba(16, 185, 129, 0.14), transparent 45%),
                  var(--bg);
      color: var(--ink);
      min-height: 100vh;
      overflow-x: hidden;
      padding-top: 96px;
    }

/* ========= NAVBAR ========= */
  nav {
    position: fixed;
    top: 0; left: 0; right: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 1.5rem 0 0;
    background: rgba(240, 253, 244, 0.92);
    backdrop-filter: blur(24px) saturate(180%);
    -webkit-backdrop-filter: blur(24px) saturate(180%);
    border-bottom: 1px solid rgba(16, 185, 129, 0.2);
    box-shadow: 0 4px 20px rgba(5, 150, 105, 0.05);
    transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    min-height: 72px;
  }

  nav.scrolled {
    min-height: 62px;
    box-shadow: 0 6px 25px rgba(5, 150, 105, 0.1);
    background: rgba(240, 253, 244, 0.98);
  }

  .nav-logo {
    display: flex;
    align-items: center;
    gap: 12px;
    text-decoration: none;
    flex-shrink: 0;
    z-index: 2;
    padding: 4px 1.25rem 4px 1.25rem;
    align-self: stretch;
    background: linear-gradient(135deg, rgba(16,185,129,0.08), rgba(6,95,70,0.04));
    border-right: 1px solid rgba(16, 185, 129, 0.18);
  }

  .nav-logo-img {
    margin-top: 4px;
    height: 62px;
    width: 62px;
    max-height: 64px;
    min-height: 56px;
    max-width: 64px;
    object-fit: contain;
    border-radius: 0;
    display: block;
    flex-shrink: 0;
    transition: transform 0.3s ease, filter 0.3s ease;
    padding: 0;
    filter: drop-shadow(0 2px 8px rgba(16,185,129,0.22));
  }

  .nav-logo:hover .nav-logo-img {
    transform: scale(1.05);
    filter: drop-shadow(0 4px 18px rgba(16,185,129,0.4));
  }

  .nav-logo-text {
    font-family: 'Orbitron', monospace;
    font-weight: 800;
    font-size: 1.05rem;
    color: var(--green-dark);
    letter-spacing: 0.8px;
    line-height: 1.1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 0.4rem 0;
  }

  .nav-logo-text span {
    display: block;
    font-size: 0.58rem;
    font-family: 'Syne', sans-serif;
    font-weight: 700;
    color: var(--green-mid);
    letter-spacing: 1.2px;
    text-transform: uppercase;
    margin-top: 2px;
  }

  .nav-logo-tagline {
    display: block !important;
    font-size: 0.5rem !important;
    font-family: 'Syne', sans-serif !important;
    font-weight: 500 !important;
    color: var(--green-mid) !important;
    letter-spacing: 0.6px !important;
    text-transform: none !important;
    font-style: italic;
    margin-top: 2px !important;
    opacity: 0.8;
  }

  /* LIQUID GLASS NAVIGATION DOCK (In-flow Flex - Zero Overlap Guaranteed) */
  .nav-center-dock {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
    margin: 0 1rem;
    min-width: 0;
  }

  /* TACTILE SPOTLIGHT TABS DOCK (White & Ice-Blue Tile + Sunk Well + Blue Enamel Cap) */
  .nav-links {
    position: relative;
    transform: none;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    list-style: none;
    margin: 0;
    padding: 5px 6px;
    background: linear-gradient(180deg, #e2e8f0 0%, #eef4fb 100%);
    border-radius: 999px;
    box-shadow: inset 0 2px 5px rgba(15, 23, 42, 0.14), inset 0 0 0 1px rgba(148, 163, 184, 0.32), 0 1px 0 #ffffff;
    z-index: 1;
  }
  .nav-links::before {
    content: "";
    position: absolute;
    inset: -5px;
    border-radius: 999px;
    background: radial-gradient(120% 140% at 20% 0%, #ffffff 0%, #f1f5f9 55%, #e2e8f0 100%);
    box-shadow: inset 0 1px 0 #ffffff, inset 0 0 0 1px rgba(148, 163, 184, 0.35), 0 6px 16px rgba(37, 99, 235, 0.08);
    z-index: -1;
    pointer-events: none;
  }
  .nav-spot-rimlight {
    position: absolute;
    top: -5.5px;
    height: 2px;
    border-radius: 2px;
    background: radial-gradient(closest-side, rgba(147, 197, 253, 0.95), rgba(147, 197, 253, 0));
    pointer-events: none;
    z-index: 4;
  }
  .nav-spot-floor {
    position: absolute;
    bottom: -14px;
    height: 16px;
    border-radius: 50%;
    filter: blur(8px);
    pointer-events: none;
    z-index: -2;
  }
  .nav-spot-hover {
    position: absolute;
    top: 5px;
    bottom: 5px;
    border-radius: 999px;
    background: linear-gradient(180deg, #ffffff, #eff6ff);
    box-shadow: 0 2px 6px rgba(37, 99, 235, 0.14), inset 0 1px 0 #ffffff, inset 0 -1px 2px rgba(148, 163, 184, 0.25);
    pointer-events: none;
    opacity: 0;
    z-index: 1;
  }
  .nav-spot-active {
    position: absolute;
    top: 5px;
    bottom: 5px;
    border-radius: 999px;
    background: radial-gradient(130% 150% at 34% 0%, #60a5fa 0%, #2563eb 48%, #1d4ed8 100%);
    box-shadow: 0 6px 14px -3px rgba(37, 99, 235, 0.48), 0 1px 2px rgba(15, 23, 42, 0.25), inset 0 -3px 4px rgba(15, 23, 42, 0.2), inset 0 2px 2px rgba(255, 255, 255, 0.55);
    pointer-events: none;
    z-index: 2;
    overflow: hidden;
  }
  .nav-spot-caustic {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: radial-gradient(60% 90% at 50% 0%, rgba(219, 234, 254, 0.35), transparent 70%);
    pointer-events: none;
  }

  .nav-glass-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.34rem;
    padding: 0.36rem 0.72rem;
    background: transparent !important;
    border: 0 !important;
    border-radius: 999px;
    text-decoration: none;
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #475569;
    white-space: nowrap;
    cursor: pointer;
    position: relative;
    z-index: 3;
    transition: none;
  }
  .nav-glass-pill.is-spot-active {
    color: #ffffff;
    text-shadow: 0 1px 1.5px rgba(15, 23, 42, 0.35);
  }
  .nav-glass-pill.nav-pill-highlight {
    background: transparent !important;
    border-color: transparent !important;
  }

  .nav-pill-pulse {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #f59e0b;
    box-shadow: 0 0 6px #f59e0b;
    display: inline-block;
    animation: liveDotPulse 1.8s infinite;
  }
  @keyframes liveDotPulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.3; transform: scale(1.4); }
  }

  .nav-glass-pill .pill-icon-box {
    width: 22px;
    height: 22px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ffffff;
    flex-shrink: 0;
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.12);
    transition: transform 0.22s ease;
  }

  .nav-glass-pill:hover .pill-icon-box {
    transform: scale(1.1);
  }

  .nav-glass-pill .pill-icon-box svg {
    width: 12px;
    height: 12px;
    display: block;
    stroke-width: 2.2;
  }

  /* COLOR BADGES */
  .pill-icon-products { background: linear-gradient(135deg, #10B981, #047857); }
  .pill-icon-demos { background: linear-gradient(135deg, #F59E0B, #D97706); }
  .pill-icon-services { background: linear-gradient(135deg, #FF7A59, #FF5232); }
  .pill-icon-portfolio { background: linear-gradient(135deg, #10B981, #059669); }
  .pill-icon-about { background: linear-gradient(135deg, #F43F5E, #E11D48); }
  .pill-icon-tech { background: linear-gradient(135deg, #0EA5E9, #0284C7); }
  .pill-icon-reviews { background: linear-gradient(135deg, #14B8A6, #0D9488); }
  .pill-icon-contact { background: linear-gradient(135deg, #F59E0B, #D97706); }
  .pill-icon-store { background: linear-gradient(135deg, #8B5CF6, #6D28D9); }
  .pill-icon-sectors { background: linear-gradient(135deg, #06B6D4, #0891B2); }

  /* RIGHT CLUSTER */
  .nav-right-cluster {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
    z-index: 2;
  }

  /* COLOR BADGES (Matching Reference Image 2) */
  .pill-icon-services { background: linear-gradient(135deg, #FF7A59, #FF5232); }
  .pill-icon-portfolio { background: linear-gradient(135deg, #10B981, #059669); }
  .pill-icon-about { background: linear-gradient(135deg, #F43F5E, #E11D48); }
  .pill-icon-tech { background: linear-gradient(135deg, #0EA5E9, #0284C7); }
  .pill-icon-reviews { background: linear-gradient(135deg, #14B8A6, #0D9488); }
  .pill-icon-contact { background: linear-gradient(135deg, #F59E0B, #D97706); }
  .pill-icon-store { background: linear-gradient(135deg, #8B5CF6, #6D28D9); }
  .pill-icon-sectors { background: linear-gradient(135deg, #06B6D4, #0891B2); }

  .nav-cta {
    background: linear-gradient(135deg, var(--green-mid), var(--green-light));
    color: white;
    padding: 0.9rem 2rem;
    border-radius: 50px;
    font-size: 0.92rem;
    font-weight: 700;
    letter-spacing: 0.5px;
    cursor: pointer;
    border: none;
    transition: all 0.3s;
    font-family: 'Syne', sans-serif;
    box-shadow: 0 4px 12px rgba(5,150,105,0.18);
    display: flex;
    align-items: center;
    align-self: center;
    gap: 8px;
    text-decoration: none;
    flex-shrink: 0;
    z-index: 2;
  }

  .nav-cta:hover {
    background: linear-gradient(135deg, var(--green-light), #34d399);
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(16,185,129,0.3);
  }

  
/* ========= HAMBURGER & MOBILE NAV ========= */
  .hamburger {
    display: none;
    flex-direction: column;
    gap: 5px;
    cursor: pointer;
    padding: 6px;
    background: none;
    border: none;
    z-index: 1100;
  }

  .hamburger span {
    display: block;
    width: 26px;
    height: 2.5px;
    background: var(--green-mid);
    border-radius: 2px;
    transition: all 0.35s cubic-bezier(0.22,1,0.36,1);
  }

  .hamburger.open span:nth-child(1) { transform: translateY(7.5px) rotate(45deg); }
  .hamburger.open span:nth-child(2) { opacity: 0; transform: scaleX(0); }
  .hamburger.open span:nth-child(3) { transform: translateY(-7.5px) rotate(-45deg); }

  /* ========= MOBILE NAV DRAWER (Full Viewport, Non-Clipping, Glassmorphic) ========= */
  .mobile-nav {
    display: none;
    position: fixed;
    top: 0; left: 0; right: 0; bottom: 0;
    background: radial-gradient(circle at 80% 20%, rgba(16, 185, 129, 0.18), transparent 50%),
                radial-gradient(circle at 20% 80%, rgba(6, 95, 70, 0.25), transparent 60%),
                rgba(5, 150, 105, 0.95);
    backdrop-filter: blur(28px) saturate(180%);
    -webkit-backdrop-filter: blur(28px) saturate(180%);
    z-index: 10050;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 1.25rem 1.2rem 4rem;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .mobile-nav.open {
    display: flex;
    opacity: 1;
    pointer-events: all;
  }

  .mobile-nav-inner {
    width: 100%;
    max-width: 480px;
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
    margin: 0 auto;
  }

  .mobile-nav-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 0.85rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    margin-bottom: 0.2rem;
  }

  .mobile-nav-brand {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .mobile-logo-img {
    height: 42px;
    width: auto;
    object-fit: contain;
    border-radius: 10px;
    background: rgba(255,255,255,0.95);
    padding: 4px;
    box-shadow: 0 4px 14px rgba(0,0,0,0.25);
  }

  .mobile-logo-title {
    font-family: 'Orbitron', monospace;
    font-size: 1.05rem;
    font-weight: 800;
    color: white;
    letter-spacing: 0.5px;
    line-height: 1.15;
  }

  .mobile-logo-title span {
    display: block;
    font-family: 'Syne', sans-serif;
    font-size: 0.60rem;
    color: var(--green-pale);
    letter-spacing: 1.8px;
    text-transform: uppercase;
  }

  .mobile-close-btn {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.22);
    color: #ffffff;
    font-size: 1.15rem;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.25s ease;
  }

  .mobile-close-btn:hover, .mobile-close-btn:active {
    background: rgba(239, 68, 68, 0.25);
    border-color: rgba(239, 68, 68, 0.6);
    transform: rotate(90deg) scale(1.05);
  }

  .mobile-nav-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 8px;
    width: 100%;
  }

  @media (min-width: 500px) {
    .mobile-nav-grid {
      grid-template-columns: 1fr 1fr;
    }
  }

  .mobile-nav-pill {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
    padding: 0.68rem 1rem;
    background: linear-gradient(180deg, #ffffff 0%, #eff6ff 100%);
    border: 1px solid #bfdbfe;
    border-radius: 999px;
    box-shadow: inset 0 1px 0 #ffffff, 0 4px 12px rgba(15, 23, 42, 0.12);
    text-decoration: none;
    font-family: 'Syne', sans-serif;
    font-size: 0.84rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #1e3a8a;
    transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
  }

  .mobile-nav-pill:hover, .mobile-nav-pill:active, .mobile-nav-pill.is-spot-active {
    background: radial-gradient(130% 150% at 34% 0%, #60a5fa 0%, #2563eb 48%, #1d4ed8 100%);
    border-color: #60a5fa;
    color: #ffffff;
    text-shadow: 0 1px 1.5px rgba(15, 23, 42, 0.35);
    transform: translateY(-1px);
    box-shadow: 0 6px 14px -3px rgba(37, 99, 235, 0.5), inset 0 2px 2px rgba(255, 255, 255, 0.55);
  }

  .mobile-nav-pill .pill-icon-box {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ffffff;
    flex-shrink: 0;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
  }

  .mobile-nav-pill .pill-icon-box svg {
    width: 16px;
    height: 16px;
  }

  .mobile-nav-cta {
    margin-top: 0.4rem;
    background: linear-gradient(135deg, var(--green-light), #34d399);
    color: white !important;
    padding: 0.85rem 1.5rem;
    border-radius: 50px;
    font-size: 0.92rem !important;
    font-weight: 800 !important;
    letter-spacing: 0.5px;
    width: 100%;
    text-align: center;
    justify-content: center;
    text-decoration: none;
    display: flex;
    align-items: center;
    box-shadow: 0 8px 24px rgba(16, 185, 129, 0.4);
    transition: all 0.3s ease;
  }

  .mobile-nav-cta:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 30px rgba(16, 185, 129, 0.55);
  }

  /* ========= RESPONSIVE SECTIONS (TABLET <= 1080px) ========= */
  @media (max-width: 1080px) {
    .hero { padding: 6rem 2rem 4rem; }
    .hero-video-wrap { width: 46%; }
    .hero-content { max-width: 52%; }
    .service-card-stack {
      padding: 2.5rem 2.2rem;
      grid-template-columns: 1fr 0.9fr;
      gap: 2rem;
    }
    .portfolio-grid { grid-template-columns: repeat(2, 1fr); }
    .tech-grid { grid-template-columns: repeat(4, 1fr); }
    .sectors-hubs-bar { grid-template-columns: repeat(2, 1fr); gap: 0.8rem; }
    .sector-matrix-card { flex: 0 0 320px; min-height: 390px; }
    .about { grid-template-columns: 1fr; gap: 3rem; }
    .about-visual { height: 360px; }
    section { padding: 5rem 2rem; }
    .footer-main { grid-template-columns: 1fr 1fr; gap: 2.5rem; }
  }

  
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
    box-shadow: 0 4px 20px rgba(5, 150, 105, 0.08), inset 0 1px 1px rgba(255,255,255,0.8);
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
    color: #059669;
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
    background: linear-gradient(135deg, #065f46, #0f172a);
    color: #00ff9d;
    border: 1px solid rgba(0, 255, 157, 0.4);
    box-shadow: 0 2px 10px rgba(0, 255, 157, 0.2);
    padding: 7px 14px;
  }
  .capsule-btn-admin:hover {
    background: linear-gradient(135deg, #059669, #065f46);
    box-shadow: 0 4px 18px rgba(0, 255, 157, 0.35);
    color: #ffffff;
  }

  /* ===================================================================
     UNIFIED MULTI-TIER RESPONSIVE NAVBAR (320px to 4K Ultra-Wide)
     Zero Overlap, Pixel-Perfect Spacing & Adaptive Layout
     =================================================================== */

  /* Client portal button text clamping */
  .capsule-btn-client {
    min-width: 0;
  }
  #navUserBtnText {
    max-width: 110px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    display: inline-block;
    vertical-align: middle;
  }

  /* TIER 1: LAPTOP & DISPLAY SCALING (1241px - 1380px)
     Standard 1366x768 screens, 1080p with 125%/150% Windows scaling */
  @media (max-width: 1380px) {
    nav {
      padding: 0 1rem 0 0;
      min-height: 64px;
    }
    .nav-logo {
      padding: 0 0.9rem 0 1rem;
      gap: 10px;
    }
    .nav-logo-img {
      max-height: 52px;
      min-height: 44px;
    }
    .nav-logo-tagline {
      display: block !important;
      font-size: 0.48rem !important;
      letter-spacing: 0.45px !important;
      white-space: nowrap;
    }
    .nav-center-dock {
      margin: 0 0.5rem;
    }
    .nav-links {
      gap: 0.18rem;
      padding: 3px 6px;
    }
    .nav-glass-pill {
      padding: 0.22rem 0.44rem 0.22rem 0.26rem;
      font-size: 0.71rem;
      gap: 0.24rem;
    }
    .nav-glass-pill .pill-icon-box {
      width: 20px;
      height: 20px;
    }
    .nav-glass-pill .pill-icon-box svg {
      width: 11px;
      height: 11px;
    }
    .nav-portal-capsule {
      margin-left: 8px;
      padding: 3px 5px;
    }
    .capsule-btn {
      padding: 6px 11px;
      font-size: 0.76rem;
      gap: 5px;
    }
    #navUserBtnText {
      max-width: 90px;
    }
  }

  /* TIER 2: COMPACT LAPTOP & TABLET (769px - 1240px)
     Gracefully switch to clean hamburger dock + VIP Capsule (Zero Overlap) */
  @media (max-width: 1240px) {
    nav {
      padding: 0 1rem 0 0;
      min-height: 62px;
    }
    .nav-center-dock {
      display: none !important;
    }
    .hamburger {
      display: flex !important;
    }
    .nav-portal-capsule {
      display: inline-flex !important;
      margin-left: 6px;
    }
    .capsule-btn {
      padding: 6px 12px;
      font-size: 0.76rem;
    }
    #navUserBtnText {
      max-width: 95px;
    }
    .nav-logo-tagline {
      display: block !important;
      font-size: 0.48rem !important;
      letter-spacing: 0.45px !important;
      white-space: nowrap;
    }
  }

  /* TIER 3: MOBILE PHABLET (481px - 768px)
     Streamlined top bar with logo, Client Portal pill, and Hamburger.
     Master Admin is housed prominently inside the mobile drawer. */
  @media (max-width: 768px) {
    nav {
      padding: 0 0.85rem 0 0;
      min-height: 60px;
    }
    .nav-logo {
      padding: 4px 0.5rem 4px 0.75rem;
      gap: 9px;
      border-right: none;
      background: transparent;
      align-items: center;
    }
    .nav-logo-img {
      height: 48px;
      width: 48px;
      max-height: 48px;
      min-height: 46px;
      max-width: 48px;
      padding: 0;
    }
    .nav-logo-text {
      font-size: 0.94rem;
      line-height: 1.08;
      padding: 0;
    }
    .nav-logo-text span {
      display: block !important;
      font-size: 0.52rem;
      letter-spacing: 0.7px;
      margin-top: 2px;
      white-space: nowrap;
    }
    .nav-logo-tagline {
      display: block !important;
      font-size: 0.48rem !important;
      letter-spacing: 0.45px !important;
      white-space: nowrap;
    }
    .nav-right-cluster {
      gap: 8px;
    }
    .nav-portal-capsule {
      margin-left: 0;
      padding: 3px 5px;
      background: rgba(255, 255, 255, 0.92);
    }
    .capsule-btn-admin,
    .capsule-divider {
      display: none !important;
    }
    .capsule-btn-client {
      padding: 5px 10px;
      font-size: 0.75rem;
      gap: 5px;
    }
    #navUserBtnText {
      max-width: 80px;
    }
    .hamburger {
      padding: 6px;
    }
  }

  /* TIER 4: COMPACT SMARTPHONES (320px - 480px, iPhone SE, Galaxy Fold, Android)
     Guarantees zero overlap, zero text overflow, flawless touch ergonomics */
  @media (max-width: 480px) {
    nav {
      padding: 0 0.55rem 0 0;
      min-height: 56px;
      height: 56px;
    }
    .nav-logo {
      padding: 4px 0.35rem 4px 0.55rem;
      gap: 7px;
      align-items: center;
    }
    .nav-logo-img {
      height: 44px;
      width: 44px;
      max-height: 44px;
      min-height: 42px;
      max-width: 44px;
      padding: 0;
    }
    .nav-logo-text {
      font-size: 0.84rem;
      letter-spacing: 0.35px;
      line-height: 1.06;
      padding: 0;
    }
    .nav-logo-text span {
      display: block !important;
      font-size: 0.45rem;
      letter-spacing: 0.45px;
      margin-top: 1px;
      white-space: nowrap;
    }
    .nav-right-cluster {
      gap: 5px;
    }
    .nav-portal-capsule {
      padding: 2px 4px;
      border-width: 1px;
    }
    .capsule-btn-client {
      padding: 4px 7px;
      font-size: 0.70rem;
      gap: 4px;
    }
    .capsule-btn-client svg {
      width: 12px;
      height: 12px;
    }
    .user-status-dot {
      width: 5px;
      height: 5px;
    }
    #navUserBtnText {
      max-width: 62px;
    }
    .hamburger {
      padding: 4px;
      gap: 4.5px;
    }
    .hamburger span {
      width: 21px;
      height: 2px;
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
    color: #059669;
  }
  .mobile-portal-card small {
    display: block;
    font-size: 0.72rem;
    color: #64748b;
  }
  .mobile-portal-admin {
    background: linear-gradient(135deg, #065f46, #0f172a);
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
    background: radial-gradient(circle, #6ee7b7 0%, #10b981 75%, transparent 100%);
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

  /* 4. Luxury Liquid Glass Authentication Suite Modal (Awwwards / Vision Pro 3D) */
  /* 2. Standard Professional Auth Modal & Admin Console Workspace */
  .auth-modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.58);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    z-index: 100001;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.25rem;
    opacity: 0;
    visibility: hidden;
    transition: opacity 0.25s ease, visibility 0.25s ease;
  }
  .auth-modal-backdrop.active {
    opacity: 1;
    visibility: visible;
  }
  .auth-glass-box {
    width: 100%;
    max-width: 440px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 20px;
    box-shadow: 0 24px 60px rgba(15, 23, 42, 0.18);
    padding: 2rem;
    position: relative;
    transform: translateY(10px) scale(0.97);
    transition: transform 0.25s ease, background 0.25s ease, border-color 0.25s ease;
    max-height: 92vh;
    overflow-y: auto;
  }
  .auth-modal-backdrop.active .auth-glass-box {
    transform: translateY(0) scale(1);
  }
  .auth-glass-box.admin-active {
    background: #0f172a;
    border-color: rgba(16, 185, 129, 0.35);
    box-shadow: 0 28px 70px rgba(0, 0, 0, 0.55);
  }
  .auth-close-x {
    position: absolute;
    top: 1.1rem;
    right: 1.1rem;
    width: 32px;
    height: 32px;
    border-radius: 8px;
    border: 1px solid #e2e8f0;
    background: #f8fafc;
    color: #475569;
    font-size: 1.2rem;
    line-height: 1;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
  }
  .auth-close-x:hover { background: #f1f5f9; color: #0f172a; }
  .auth-glass-box.admin-active .auth-close-x {
    background: rgba(255,255,255,0.08);
    border-color: rgba(255,255,255,0.16);
    color: #e2e8f0;
  }
  .auth-glass-box.admin-active .auth-close-x:hover { background: rgba(255,255,255,0.16); color: #fff; }
  .auth-brand-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 1rem;
  }
  .auth-brand-row img {
    height: 34px;
    width: auto;
    border-radius: 8px;
  }
  .auth-subtitle {
    font-size: 0.84rem;
    color: #64748b;
    margin-top: 4px;
  }
  .auth-glass-box.admin-active .auth-subtitle {
    color: #94a3b8;
  }
  .auth-seg-tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px;
    background: #f1f5f9;
    padding: 4px;
    border-radius: 10px;
    margin-bottom: 1.25rem;
  }
  .auth-seg-btn {
    border: none;
    background: transparent;
    padding: 8px 12px;
    border-radius: 8px;
    font-family: 'Syne', sans-serif;
    font-size: 0.82rem;
    font-weight: 700;
    color: #475569;
    cursor: pointer;
    transition: all 0.2s;
  }
  .auth-seg-btn.active {
    background: #ffffff;
    color: #059669;
    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
  }
  .auth-field-group { margin-bottom: 1rem; position: relative; }
  .auth-field-label {
    display: block;
    font-size: 0.78rem;
    font-weight: 700;
    color: #334155;
    margin-bottom: 6px;
  }
  .auth-glass-box.admin-active .auth-field-label { color: #cbd5e1; }
  .auth-input-wrapper { position: relative; display: flex; align-items: center; }
  .auth-input-icon {
    position: absolute;
    left: 12px;
    color: #94a3b8;
    pointer-events: none;
    display: flex;
    align-items: center;
  }
  .auth-text-input {
    width: 100%;
    padding: 10px 38px 10px 38px;
    border-radius: 10px;
    border: 1px solid #cbd5e1;
    background: #ffffff;
    font-family: 'Syne', sans-serif;
    font-size: 0.9rem;
    color: #0f172a;
    outline: none;
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  .auth-text-input:focus {
    border-color: #059669;
    box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.14);
  }
  .auth-glass-box.admin-active .auth-text-input {
    background: #1e293b;
    border-color: #334155;
    color: #f8fafc;
  }
  .auth-glass-box.admin-active .auth-text-input:focus {
    border-color: #10b981;
    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.22);
  }
  .auth-pwd-toggle {
    position: absolute;
    right: 10px;
    background: none;
    border: none;
    color: #64748b;
    cursor: pointer;
    padding: 4px;
    display: flex;
    align-items: center;
  }
  .auth-glass-box.admin-active .auth-pwd-toggle { color: #94a3b8; }
  .auth-primary-btn {
    width: 100%;
    padding: 11px 16px;
    border-radius: 10px;
    border: none;
    background: linear-gradient(135deg, #059669, #047857);
    color: #ffffff;
    font-family: 'Syne', sans-serif;
    font-size: 0.9rem;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 0 4px 14px rgba(5, 150, 105, 0.28);
    transition: transform 0.15s, filter 0.15s;
  }
  .auth-primary-btn:hover { filter: brightness(1.06); transform: translateY(-1px); }

  /* Pause heavy background animations while Admin Console is open for instant 60fps */
  body.admin-open .liquid-ambient-blob,
  body.admin-open .hero-shape,
  body.admin-open .marquee-row {
    animation-play-state: paused !important;
  }
  #adminPanelModal.portal-modal-backdrop {
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    background: rgba(15, 23, 42, 0.78) !important;
  }

  /* Full Enterprise Admin Workspace */
  .admin-shell {
    width: 96vw;
    max-width: 1420px;
    height: 92vh;
    background: #f8fafc;
    border-radius: 18px;
    border: 1px solid #cbd5e1;
    box-shadow: 0 30px 90px rgba(15, 23, 42, 0.45);
    display: flex;
    overflow: hidden;
  }
  .admin-sidebar {
    width: 248px;
    background: #0f172a;
    color: #e2e8f0;
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    border-right: 1px solid #1e293b;
  }
  .admin-sidebar-brand {
    padding: 1.25rem 1.25rem 1rem;
    border-bottom: 1px solid #1e293b;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .admin-sidebar-brand img {
    height: 32px;
    width: auto;
    border-radius: 8px;
    background: #ffffff;
    padding: 3px;
  }
  .admin-sidebar-nav {
    flex: 1;
    padding: 0.85rem 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 4px;
    overflow-y: auto;
  }
  .admin-nav-item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 10px 12px;
    border-radius: 10px;
    border: none;
    background: transparent;
    color: #94a3b8;
    font-family: 'Syne', sans-serif;
    font-size: 0.85rem;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
    transition: all 0.18s ease;
  }
  .admin-nav-item:hover {
    background: rgba(255, 255, 255, 0.06);
    color: #f8fafc;
  }
  .admin-nav-item.active {
    background: rgba(16, 185, 129, 0.15);
    color: #34d399;
    font-weight: 700;
    box-shadow: inset 3px 0 0 #10b981;
  }
  .admin-sidebar-footer {
    padding: 0.85rem 0.75rem;
    border-top: 1px solid #1e293b;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .admin-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    background: #f8fafc;
  }
  .admin-topbar {
    height: 62px;
    background: #ffffff;
    border-bottom: 1px solid #e2e8f0;
    padding: 0 1.5rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
  }
  .admin-content {
    flex: 1;
    overflow-y: auto;
    padding: 1.5rem;
  }
  @media (max-width: 900px) {
    .admin-shell { flex-direction: column; width: 100vw; height: 100vh; border-radius: 0; }
    .admin-sidebar { width: 100%; border-right: none; border-bottom: 1px solid #1e293b; }
    .admin-sidebar-nav { flex-direction: row; overflow-x: auto; padding: 0.5rem 0.75rem; }
    .admin-nav-item { width: auto; white-space: nowrap; padding: 8px 12px; }
    .admin-sidebar-footer { display: none; }
  }

  /* Horizontal Single-Row Scrollable Filter Pill Bars (All Screen Sizes) */
  .sectors-filter-tabs,
  .portfolio-filters,
  .catalog-tabs {
    display: flex !important;
    flex-wrap: nowrap !important;
    overflow-x: auto !important;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    gap: 0.6rem !important;
    padding: 4px 0.75rem 10px !important;
    justify-content: safe center !important;
    max-width: 100% !important;
  }
  .sectors-filter-tabs::-webkit-scrollbar,
  .portfolio-filters::-webkit-scrollbar,
  .catalog-tabs::-webkit-scrollbar {
    display: none;
  }
  .sectors-filter-tabs > *,
  .portfolio-filters > *,
  .catalog-tabs > * {
    flex-shrink: 0 !important;
    white-space: nowrap !important;
  }

  /* 5. Liquid Water Ripple Effect */
  .liquid-water-ripple {
    position: absolute;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(16, 185, 129, 0.45) 0%, rgba(0, 255, 157, 0.15) 60%, transparent 100%);
    transform: scale(0);
    animation: liquidWaterRippleAnim 0.75s ease-out forwards;
    pointer-events: none;
    z-index: 99;
  }
  @keyframes liquidWaterRippleAnim {
    0% { transform: scale(0); opacity: 1; }
    100% { transform: scale(4); opacity: 0; }
  }



    .navbar { background: rgba(255, 255, 255, 0.92); backdrop-filter: blur(16px); }
        .hero { padding-top: 2rem; }

    .hero {
      max-width: 1280px;
      margin: 0 auto;
      padding: 2.8rem 5% 1.4rem;
      text-align: center;
    }

    .eyebrow {
      font-family: 'Space Mono', monospace;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 2px;
      color: var(--green-dark);
      text-transform: uppercase;
      margin-bottom: 0.65rem;
    }

    .hero h1 {
      font-family: 'Orbitron', monospace;
      font-size: clamp(1.8rem, 4vw, 2.8rem);
      font-weight: 800;
      color: var(--green-dark);
      margin-bottom: 0.8rem;
    }

    .hero p {
      max-width: 680px;
      margin: 0 auto;
      color: var(--muted);
      font-size: 1rem;
      line-height: 1.6;
    }

    /* Single-row horizontally scrollable filter bar */
    .filter-wrap {
      max-width: 1280px;
      margin: 1.5rem auto 0;
      padding: 0 5%;
    }

    .filter-bar {
      display: flex;
      flex-wrap: nowrap;
      gap: 10px;
      overflow-x: auto;
      padding: 8px 4px 12px;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
      justify-content: flex-start;
    }

    @media (min-width: 1040px) {
      .filter-bar { justify-content: center; }
    }

    .filter-bar::-webkit-scrollbar { display: none; }

    .filter-pill {
      flex: 0 0 auto;
      white-space: nowrap;
      padding: 9px 18px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.9);
      border: 1.5px solid rgba(16, 185, 129, 0.25);
      color: var(--green-dark);
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 0.84rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.22s;
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }

    .filter-pill::before {
      content: '';
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--green-mid);
    }

    .filter-pill.active,
    .filter-pill:hover {
      background: linear-gradient(135deg, var(--green-mid), var(--green-dark));
      color: #fff;
      border-color: transparent;
      box-shadow: 0 8px 20px rgba(16, 185, 129, 0.28);
    }

    .filter-pill.active::before,
    .filter-pill:hover::before {
      background: #fff;
    }

    /* Grid */
    .grid-wrap {
      max-width: 1280px;
      margin: 1.2rem auto 4rem;
      padding: 0 5%;
    }

    .projects-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
      gap: 1.7rem;
    }

    /* 3D Flip Card */
    .flip-card {
      perspective: 1400px;
      height: 410px;
      cursor: pointer;
      position: relative;
    }

    .flip-card-inner {
      position: relative;
      width: 100%;
      height: 100%;
      transform-style: preserve-3d;
      transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .flip-card:hover .flip-card-inner {
      transform: translateY(-4px);
    }

    .flip-face {
      position: absolute;
      inset: 0;
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
      border-radius: 22px;
      overflow: hidden;
      background: rgba(255, 255, 255, 0.96);
      border: 1.5px solid rgba(16, 185, 129, 0.22);
      box-shadow: 0 14px 36px rgba(6, 78, 59, 0.08);
      display: flex;
      flex-direction: column;
    }

    .flip-front img.card-thumb {
      width: 100%;
      height: 185px;
      object-fit: cover;
      background: #ecfdf5;
    }

    .flip-front-body {
      padding: 1.1rem 1.25rem 1.25rem;
      display: flex;
      flex-direction: column;
      flex: 1;
    }

    .card-cat {
      display: inline-block;
      align-self: flex-start;
      font-family: 'Space Mono', monospace;
      font-size: 0.68rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      padding: 3px 10px;
      border-radius: 999px;
      background: rgba(16, 185, 129, 0.14);
      color: var(--green-dark);
      margin-bottom: 0.55rem;
    }

    .flip-front h3 {
      font-size: 1.12rem;
      font-weight: 800;
      color: var(--ink);
      margin-bottom: 0.45rem;
      line-height: 1.3;
    }

    .flip-front p {
      font-size: 0.86rem;
      color: var(--muted);
      line-height: 1.5;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      margin-bottom: auto;
    }

    .front-footer {
      margin-top: 0.85rem;
      padding-top: 0.7rem;
      border-top: 1px dashed rgba(16, 185, 129, 0.25);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--green-dark);
    }

    .flip-back {
      transform: rotateY(180deg);
      padding: 1.5rem;
      background: linear-gradient(155deg, #ffffff, #f0fdf4);
    }

    /* Enlarged Centered Flip Spotlight */
    .spotlight-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(2, 44, 34, 0.62);
      backdrop-filter: blur(8px);
      z-index: 999;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 1.25rem;
    }

    .spotlight-backdrop.open {
      display: flex;
    }

    .spotlight-stage {
      perspective: 1800px;
      width: min(94vw, 760px);
      max-height: 90vh;
    }

    .spotlight-card {
      position: relative;
      width: 100%;
      transform-style: preserve-3d;
      transition: transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
      transform: rotateY(0deg) scale(0.88);
    }

    .spotlight-card.flipped {
      transform: rotateY(180deg) scale(1);
    }

    .spotlight-front-ghost,
    .spotlight-back {
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
      border-radius: 26px;
      background: #ffffff;
      border: 2px solid rgba(16, 185, 129, 0.32);
      box-shadow: 0 32px 70px rgba(0, 0, 0, 0.35);
    }

    .spotlight-front-ghost {
      position: absolute;
      inset: 0;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #ecfdf5;
    }

    .spotlight-front-ghost img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .spotlight-back {
      position: relative;
      transform: rotateY(180deg);
      padding: 2rem;
      max-height: 88vh;
      overflow-y: auto;
    }

    .close-spotlight {
      position: absolute;
      top: 1.1rem;
      right: 1.1rem;
      width: 38px;
      height: 38px;
      border-radius: 999px;
      border: 1px solid rgba(16, 185, 129, 0.3);
      background: #f0fdf4;
      color: var(--green-dark);
      font-size: 1.1rem;
      font-weight: 800;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .close-spotlight:hover {
      background: var(--green-mid);
      color: #fff;
    }

    .spot-header {
      display: flex;
      gap: 1.25rem;
      align-items: center;
      margin-bottom: 1.25rem;
      padding-right: 2.5rem;
      flex-wrap: wrap;
    }

    .spot-header img {
      width: 110px;
      height: 84px;
      border-radius: 14px;
      object-fit: cover;
      border: 1.5px solid rgba(16, 185, 129, 0.25);
      flex-shrink: 0;
    }

    .spot-header h2 {
      font-size: 1.5rem;
      font-weight: 800;
      color: var(--green-dark);
      margin-top: 0.25rem;
    }

    .spot-stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 0.85rem;
      margin-bottom: 1.1rem;
    }

    .spot-stat {
      background: linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(52, 211, 153, 0.05));
      border: 1px solid rgba(16, 185, 129, 0.25);
      border-radius: 14px;
      padding: 0.75rem 1rem;
    }

    .spot-stat strong {
      display: block;
      font-family: 'Orbitron', monospace;
      font-size: 1.25rem;
      color: var(--green-dark);
    }

    .spot-stat span {
      font-family: 'Space Mono', monospace;
      font-size: 0.7rem;
      text-transform: uppercase;
      color: var(--muted);
      font-weight: 700;
    }

    .spot-desc {
      font-size: 0.95rem;
      line-height: 1.65;
      color: #334155;
      margin-bottom: 1rem;
      background: #f8fafc;
      border-left: 4px solid var(--green-mid);
      padding: 0.9rem 1.1rem;
      border-radius: 10px;
    }

    .spot-modules {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(195px, 1fr));
      gap: 0.55rem;
      margin-bottom: 1.25rem;
    }

    .spot-mod-pill {
      background: #f0fdf4;
      border: 1px solid rgba(16, 185, 129, 0.25);
      border-radius: 10px;
      padding: 0.5rem 0.75rem;
      font-size: 0.82rem;
      font-weight: 600;
      color: #064e3b;
    }

    .spot-actions {
      display: flex;
      gap: 0.85rem;
      flex-wrap: wrap;
      margin-top: 1rem;
    }

    .btn-learn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 12px 22px;
      border-radius: 12px;
      background: linear-gradient(135deg, var(--green-mid), var(--green-dark));
      color: #fff;
      font-family: 'Orbitron', monospace;
      font-size: 0.82rem;
      font-weight: 700;
      text-decoration: none;
      box-shadow: 0 10px 24px rgba(16, 185, 129, 0.35);
    }

    .btn-learn:hover { transform: translateY(-2px); }

    .btn-flip-back {
      padding: 12px 18px;
      border-radius: 12px;
      border: 1.5px solid rgba(16, 185, 129, 0.35);
      background: #fff;
      color: var(--green-dark);
      font-weight: 700;
      font-size: 0.84rem;
      cursor: pointer;
    }
  </style>
</head>
<body>
<div class="mobile-nav" id="mobileNav">
  <div class="mobile-nav-inner">
    <div class="mobile-nav-topbar">
      <div class="mobile-nav-brand">
        <img src="./imageLogo/logo.png" alt="Saampark Technology Logo" class="mobile-logo-img">
        <div class="mobile-logo-title">
          Saampark
          <span>Technology &amp; Research</span>
        </div>
      </div>
      <button class="mobile-close-btn" onclick="closeMobileNav()" aria-label="Close Navigation Menu">✕</button>
    </div>

    <!-- VIP PORTAL ACCESS CARDS -->
    <div class="mobile-portal-group">
      <div class="mobile-portal-card" id="mobileNavUserCard" onclick="window.location.href='/#products';">
        <span style="font-size:1.4rem;"><svg viewBox="0 0 24 24" width="1.05em" height="1.05em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-0.15em;flex-shrink:0;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>
        <div>
          <strong id="mobileNavUserTitle">Client Portal</strong>
          <small id="mobileNavUserSub">Track active bookings, milestones &amp; GST invoices</small>
        </div>
      </div>
    </div>

    <div class="mobile-nav-grid">
      <a href="/#products" class="mobile-nav-pill" onclick="closeMobileNav()">
        <span class="pill-icon-box pill-icon-products"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg></span>
        <span>Products &amp; Pricing</span>
      </a>
      <a href="/#demo-projects" class="mobile-nav-pill" onclick="closeMobileNav()">
        <span class="pill-icon-box pill-icon-demos"><svg viewBox="0 0 24 24" width="1.05em" height="1.05em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-0.15em;flex-shrink:0;"><path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/></svg></span>
        <span>Demo Projects</span>
      </a>
      <a href="/#services" class="mobile-nav-pill" onclick="closeMobileNav()">
        <span class="pill-icon-box pill-icon-services"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg></span>
        <span>Services</span>
      </a>
      <a href="/#sectors" class="mobile-nav-pill" onclick="closeMobileNav()">
        <span class="pill-icon-box pill-icon-sectors"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg></span>
        <span>Sectors</span>
      </a>
      <a href="portfolio.php" class="mobile-nav-pill" onclick="closeMobileNav()">
        <span class="pill-icon-box pill-icon-portfolio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2" y="7" width="20" height="14" rx="3" ry="3"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg></span>
        <span>Portfolio</span>
      </a>
      <a href="about.php" class="mobile-nav-pill" onclick="closeMobileNav()">
        <span class="pill-icon-box pill-icon-about"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>
        <span>About Us</span>
      </a>
      <a href="/#tech" class="mobile-nav-pill" onclick="closeMobileNav()">
        <span class="pill-icon-box pill-icon-tech"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg></span>
        <span>Technologies</span>
      </a>
      <a href="/#testimonials" class="mobile-nav-pill" onclick="closeMobileNav()">
        <span class="pill-icon-box pill-icon-reviews"><svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></span>
        <span>Reviews</span>
      </a>
      <a href="contact.php" class="mobile-nav-pill" onclick="closeMobileNav()">
        <span class="pill-icon-box pill-icon-contact"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg></span>
        <span>Contact</span>
      </a>
    </div>

    <a href="https://saampark.com" class="mobile-nav-cta" onclick="closeMobileNav()" target="_blank" rel="noopener noreferrer">
      <span>VISIT OFFICIAL STORE ↗</span>
    </a>
  </div>
</div>

<!-- NAVBAR -->
<nav id="navbar">
  <a href="/#hero" class="nav-logo">
    <img src="./imageLogo/logo.png" alt="Saampark Technology & Research Logo" class="nav-logo-img">
    <div class="nav-logo-text">
      Saampark
      <span>Technology & Research</span>
      <span class="nav-logo-tagline">Aspire For Optimum Excellence</span>
    </div>
  </a>

  <!-- LIQUID GLASS FLOATING DOCK (Standard Flex Flow, Zero Overlap Guaranteed) -->
  <div class="nav-center-dock">
    <ul class="nav-links" id="navSpotlightList" role="tablist" aria-label="Primary Navigation">
      <div class="nav-spot-rimlight" id="navSpotRimlight" aria-hidden="true"></div>
      <div class="nav-spot-floor" id="navSpotFloor" aria-hidden="true"></div>
      <div class="nav-spot-hover" id="navSpotHover" aria-hidden="true"></div>
      <div class="nav-spot-active" id="navSpotActive" aria-hidden="true"><div class="nav-spot-caustic"></div></div>
      <li>
        <a href="/#products" class="nav-glass-pill" id="navBtnProducts">
          <span class="pill-icon-box pill-icon-products"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg></span>
          <span>Products</span>
        </a>
      </li>
      <li>
        <a href="/#demo-projects" class="nav-glass-pill nav-pill-highlight" id="navBtnDemos">
          <span class="pill-icon-box pill-icon-demos"><svg viewBox="0 0 24 24" width="1.05em" height="1.05em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-0.15em;flex-shrink:0;"><path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/></svg></span>
          <span>Demos</span>
          <span class="nav-pill-pulse"></span>
        </a>
      </li>
      <li>
        <a href="/#services" class="nav-glass-pill" id="navBtnServices">
          <span class="pill-icon-box pill-icon-services"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg></span>
          <span>Services</span>
        </a>
      </li>
      <li>
        <a href="/#sectors" class="nav-glass-pill" id="navBtnSectors">
          <span class="pill-icon-box pill-icon-sectors"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg></span>
          <span>Sectors</span>
        </a>
      </li>
      <li>
        <a href="portfolio.php" class="nav-glass-pill" id="navBtnPortfolio">
          <span class="pill-icon-box pill-icon-portfolio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2" y="7" width="20" height="14" rx="3" ry="3"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg></span>
          <span>Portfolio</span>
        </a>
      </li>
      <li>
        <a href="about.php" class="nav-glass-pill" id="navBtnAbout">
          <span class="pill-icon-box pill-icon-about"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>
          <span>About</span>
        </a>
      </li>
      <li>
        <a href="contact.php" class="nav-glass-pill" id="navBtnContact">
          <span class="pill-icon-box pill-icon-contact"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg></span>
          <span>Contact</span>
        </a>
      </li>
      <li>
        <a href="https://saampark.com" class="nav-glass-pill" id="navBtnStore" target="_blank" rel="noopener noreferrer">
          <span class="pill-icon-box pill-icon-store"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg></span>
          <span>Store ↗</span>
        </a>
      </li>
    </ul>
  </div>

  <!-- RIGHT ACTION CLUSTER (Capsule + Hamburger) -->
  <div class="nav-right-cluster">
    <div class="nav-portal-capsule" id="navPortalCapsule">
      <button class="capsule-btn capsule-btn-client" id="navUserBtn" onclick="window.location.href='/#products';" title="Login to Client Portal (Track Bookings & GST Invoices)">
        <span class="user-status-dot" id="navUserStatusDot"></span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        <span id="navUserBtnText">Login</span>
      </button>
    </div>

    <button class="hamburger" id="hamburger" onclick="toggleMobileNav()" aria-label="Toggle Navigation Menu">
      <span></span><span></span><span></span>
    </button>
  </div>
</nav>


  <section class="hero">
    <div class="eyebrow">// COMPLETE PROJECT ARCHIVE</div>
    <h1>Explore All Solutions &amp; Platforms</h1>
    <p>Click any project card below to flip it 3D and inspect its core modules, role login panels, architecture summary, and full documentation.</p>
  </section>

  <div class="filter-wrap">
    <div class="filter-bar" id="filterBar"></div>
  </div>

  <main class="grid-wrap">
    <div class="projects-grid" id="projectsGrid"></div>
  </main>

  <div class="spotlight-backdrop" id="spotlightBackdrop" onclick="if(event.target===this) closeSpotlight()">
    <div class="spotlight-stage">
      <div class="spotlight-card" id="spotlightCard">
        <div class="spotlight-front-ghost"><img id="ghostImg" src="" alt=""></div>
        <div class="spotlight-back" id="spotlightBack"></div>
      </div>
    </div>
  </div>

  <script>
    const FALLBACK_CATALOG = [
      {
        id: 1, _type: 'project',
        title: 'Jewellery Shop Retail ERP & Live Gold Billing',
        category: 'ERP',
        demo_url: 'https://demo.saamparktechnology.com/jewellery',
        image_url: './imageLogo/demo_jewellery_dashboard.png',
        description: 'Complete jewellery billing, live MCX gold rate sync, HUID hallmarking, and karigar ledger management.',
        detailed_explanation: 'Designed specifically for retail & wholesale jewellery showrooms. Handles real-time 24K/22K/18K rate updates, stone weight deductions, making charge rules, old-gold exchange, GST e-invoicing, and multi-branch stock reconciliation.',
        modules_count: 14,
        login_panels_count: 4,
        modules_list: ['Live Gold Rate POS', 'Barcode & RFID Tagging', 'HUID & Hallmark Ledger', 'Karigar Job-Work', 'Girvi / Pawn Management', 'Chit Fund & Kitty Schemes', 'GST E-Invoice & E-Way Bill', 'Multi-Branch Stock Transfer'],
        tech_stack: 'React 19, PHP 8.4, MySQL, Thermal POS'
      },
      {
        id: 2, _type: 'project',
        title: 'SAAMPARK WhatsApp CRM, Automations & AI Agents',
        category: 'CRM',
        demo_url: 'https://demo.saamparktechnology.com/whatsapp',
        image_url: './imageLogo/demo_whatsapp_dashboard.png',
        description: 'Automated WhatsApp + email lead capture, Kanban deal pipeline, quotation builder, and AI follow-up reminders.',
        detailed_explanation: 'Centralizes B2B and B2C sales teams into one unified dashboard. Automatically routes Meta/Google Ads leads, tracks call recordings, generates PDF GST quotations in 1 click, and forecasts monthly recurring revenue.',
        modules_count: 11,
        login_panels_count: 3,
        modules_list: ['Auto Lead Capture', 'Kanban Deal Pipeline', '1-Click Quotation & Invoice', 'WhatsApp & Email Sequences', 'Sales Rep Geo-Tracking', 'Commission & Target Engine'],
        tech_stack: 'Next.js, Node.js, PostgreSQL, Redis'
      },
      {
        id: 3, _type: 'project',
        title: 'Hyperlocal Delivery & Fleet Dispatch App',
        category: 'Mobile Apps',
        image_url: './imageLogo/service_android_app.png',
        description: 'Customer ordering app, dark-store picker terminal, live GPS rider tracking, and route optimization.',
        detailed_explanation: 'Built for 15-minute grocery, pharmacy, and cloud kitchen networks. Features real-time WebSocket rider telemetry, smart order batching, COD/UPI wallet reconciliation, and automated customer ETA alerts.',
        modules_count: 12,
        login_panels_count: 4,
        modules_list: ['Customer iOS & Android App', 'Rider Navigation & COD App', 'Vendor Store Tablet', 'Admin Heatmaps & Dispatch', 'Dynamic Surge Pricing', 'UPI & Wallet Settlement'],
        tech_stack: 'Flutter, Firebase, Google Maps SDK, Node.js'
      },
      {
        id: 4, _type: 'project',
        title: 'FinTech Cloud SaaS & Multi-Tenant Billing',
        category: 'Web & SaaS',
        image_url: './imageLogo/project_saas_cloud_3d.png',
        description: 'Enterprise multi-tenant SaaS with role-based access, metered subscription billing, and real-time audit logs.',
        detailed_explanation: 'Production-grade cloud architecture supporting thousands of isolated tenant workspaces, automated Razorpay/Stripe subscription webhooks, custom domain mapping, and SOC-2 ready audit trails.',
        modules_count: 16,
        login_panels_count: 5,
        modules_list: ['Tenant Workspace Isolation', 'Subscription & Metering', 'RBAC & SSO Authentication', 'API Key & Webhook Hub', 'Automated Tax & Invoices', 'Live Telemetry Dashboard'],
        tech_stack: 'React 19, TypeScript, Go, Docker, AWS'
      },
      {
        id: 5, _type: 'project',
        title: 'SmartCare HMS & Diagnostic Lab Portal',
        category: 'Healthcare',
        image_url: './imageLogo/service_ai_agent.png',
        description: 'OPD/IPD hospital management, digital prescriptions, lab barcode workflow, and ABDM-ready patient records.',
        detailed_explanation: 'Streamlines clinics, nursing homes, and diagnostic centers from patient token booking to discharge summary, pharmacy inventory expiry alerts, and automated WhatsApp lab report delivery.',
        modules_count: 15,
        login_panels_count: 5,
        modules_list: ['OPD & IPD Admission', 'Doctor E-Prescription', 'Pathology & Radiology LIS', 'Pharmacy Batch & Expiry', 'OT & Bed Allocation', 'Insurance & TPA Claims'],
        tech_stack: 'React, PHP 8.4, MySQL, HL7/FHIR'
      },
      {
        id: 6, _type: 'project',
        title: 'Saampark Smart School ERP & Campus Suite',
        category: 'EdTech',
        demo_url: 'https://demo.saamparktechnology.com/school',
        image_url: './imageLogo/cover_school.jpg',
        description: 'Unified school & coaching ERP with online fee payment, biometric attendance, LMS, and parent mobile portal.',
        detailed_explanation: 'Connects principals, teachers, parents, and bus transport coordinators. Automates fee reminders, exam report cards, live online classes, and GPS school bus tracking.',
        modules_count: 13,
        login_panels_count: 4,
        modules_list: ['Fee & Scholarship Ledger', 'Biometric & RFID Attendance', 'Exam & Report Card Engine', 'Parent & Student App', 'Transport GPS Tracking', 'Hostel & Library Module'],
        tech_stack: 'Next.js, React Native, MySQL, Razorpay'
      },
      {
        id: 7, _type: 'project',
        title: 'OmniStore E-Commerce & Warehouse WMS',
        category: 'E-Commerce',
        image_url: './imageLogo/service_web_dev.png',
        description: 'Headless D2C storefront synced with multi-warehouse bin inventory, Shiprocket logistics, and GST accounting.',
        detailed_explanation: 'High-conversion storefront paired with a barcode-driven warehouse management system. Prevents overselling across website, Amazon, and physical retail counters with live stock locks.',
        modules_count: 12,
        login_panels_count: 3,
        modules_list: ['Headless Storefront', 'Bin & Rack WMS', 'Automated Courier AWB', 'Return & Exchange Portal', 'Coupon & Loyalty Engine', 'GST & Tally Export'],
        tech_stack: 'Next.js, Tailwind, Node.js, Redis'
      },
      {
        id: 8, _type: 'project',
        title: 'SpatialTwin 3D PropTech & AI Configurator',
        category: '3D & AI',
        image_url: './imageLogo/project_webgl_motion_3d.png',
        description: 'Interactive WebGL 3D real-estate & product configurator with AI virtual assistant and instant booking.',
        detailed_explanation: 'Lets buyers explore interactive 3D floor plans, switch materials and lighting in real time at 60 FPS, and reserve units online with AI-guided floor recommendations.',
        modules_count: 9,
        login_panels_count: 3,
        modules_list: ['WebGL 3D Scene Viewer', 'Material & Lighting Swapper', 'AI Sales Concierge', 'Unit Availability Matrix', 'Virtual Walkthrough Links', 'Booking & Token Payment'],
        tech_stack: 'Three.js, WebGL, React 19, Python AI'
      },
      {
        id: 9, _type: 'demo',
        title: 'Enterprise E-Rickshaw, Battery & Multi-Branch ERP',
        category: 'ERP',
        demo_url: 'https://demo.saamparktechnology.com/erp1',
        image_url: './imageLogo/cover_erp1.jpg',
        images: ["./imageLogo/cover_erp1.jpg", "./imageLogo/demo_erp1_dashboard.png", "./imageLogo/demo_erp1_inventory.png", "./imageLogo/demo_erp1_sales.png", "./imageLogo/demo_erp1_reports.png"],
        description: 'Multi-branch ERP for E-Rickshaw assembly, battery serial tracking, GST invoicing, broker commissions & 17 Excel/PDF reports.',
        detailed_explanation: "Multi-branch Enterprise ERP engineered for E-Rickshaw assembly, battery inventory, and spare parts distribution (HQ & Bhubaneswar Showroom branches). Includes 3 one-click demo roles (Super Admin, Admin, Staff), serial-level stock & 30-day battery expiry alerts, assembly BOM workflows, broker commissions, and 17 downloadable Excel/PDF reports.",
        modules_count: 20,
        login_panels_count: 3,
        modules_list: ["Multi-Branch Dashboard", "Items & Categories", "Inventory & Serials", "Purchasing & Transfers", "Product Assembly", "Battery Expiry Tracker", "Leads & Quotations", "Brokers & Commissions", "GST & Non-GST Sales", "Exchanges & Trade-Ins", "Payments & Customers", "17+ Excel/PDF Reports", "Branches, Users & RBAC", "HR & Settings"],
        tech_stack: 'React, TypeScript, Node.js, Charts'
      },
      {
        id: 10, _type: 'demo',
        title: 'Saampark College ERP (NEP 2020 & NAAC Ready)',
        category: 'EdTech',
        demo_url: 'https://demo.saamparktechnology.com/college',
        image_url: './imageLogo/cover_college.jpg',
        images: ["./imageLogo/cover_college.jpg", "./imageLogo/demo_college_dashboard.png", "./imageLogo/demo_college_students.png", "./imageLogo/demo_college_academics.png", "./imageLogo/demo_college_naac.png"],
        description: '27-module College & University ERP with NEP 2020 CBCS, SIS, NAAC/NIRF research, payroll, LMS, and 6 role portals.',
        detailed_explanation: "Full-scale 27-module College & University Management ERP (NEP 2020 & NAAC Ready) with 6 one-click role portals (Super Admin, Faculty, Student, Parent, Accountant, Librarian). Covers online admissions, CBCS curriculum, CGPA exams, payroll (PF/ESI/TDS), LMS assignments, placement drives, and NAAC/NIRF accreditation & research patent tracking.",
        modules_count: 27,
        login_panels_count: 6,
        modules_list: ["Dashboard & Analytics", "Online Admissions & Enquiry CRM", "Student Info (SIS) & ID Cards", "Courses & NEP 2020 CBCS", "Class & Timetable", "Attendance & Exams CGPA", "Library & Student Fees", "Finance, HR & Payroll (PF/ESI)", "Procurement & Stock", "Hostel, Mess & Transport GPS", "Student, Faculty & Parent Portals", "LMS & E-Learning", "Placement & Career", "Scholarships & QR Certificates", "NAAC/NIRF & Research", "System & RBAC"],
        tech_stack: 'PHP, Tailwind CSS, Chart.js, MySQL'
      }
    ];

    let allItems = [];
    let activeCategory = 'All';

    function normalizeModules(val) {
      if (Array.isArray(val)) return val;
      if (typeof val === 'string' && val.trim()) {
        return val.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
      }
      return [];
    }

    async function loadPortfolio() {
      const merged = [];
      const seenKeys = new Set();

      const pushItem = (item, type) => {
        if (!item || !item.title) return;
        const key = (item.title || '').trim().toLowerCase();
        if (seenKeys.has(key)) return;
        seenKeys.add(key);
        merged.push({
          ...item,
          _type: type,
          modules_list: normalizeModules(item.modules_list)
        });
      };

      try {
        const [pRes, dRes] = await Promise.all([
          fetch('api.php?action=get_projects').then(r => r.json()).catch(() => null),
          fetch('api.php?action=get_demos').then(r => r.json()).catch(() => null)
        ]);
        if (pRes && pRes.success && Array.isArray(pRes.projects)) {
          pRes.projects.forEach(p => pushItem(p, 'project'));
        }
        if (dRes && dRes.success && Array.isArray(dRes.demos)) {
          dRes.demos.forEach(d => pushItem(d, 'demo'));
        }
      } catch (e) {}

      try {
        const lp = JSON.parse(localStorage.getItem('str_featured_projects') || '[]');
        if (Array.isArray(lp)) lp.forEach(p => pushItem(p, 'project'));
        const ld = JSON.parse(localStorage.getItem('str_demos') || '[]');
        if (Array.isArray(ld)) ld.forEach(d => pushItem(d, 'demo'));
      } catch (e) {}

      FALLBACK_CATALOG.forEach(f => pushItem(f, f._type));
      allItems = merged;
      renderFilters();
      renderGrid();
    }

    function renderFilters() {
      const cats = ['All'];
      allItems.forEach(item => {
        const c = (item.category || '').trim();
        if (c && !cats.includes(c)) cats.push(c);
      });
      const bar = document.getElementById('filterBar');
      bar.innerHTML = cats.map(c => `
        <button class="filter-pill ${c === activeCategory ? 'active' : ''}" onclick="setCategory('${c.replace(/'/g, "\\'")}')">
          ${c === 'All' ? 'All Projects' : c}
        </button>
      `).join('');
    }

    function setCategory(cat) {
      activeCategory = cat;
      renderFilters();
      renderGrid();
    }

    function renderGrid() {
      const filtered = activeCategory === 'All'
        ? allItems
        : allItems.filter(i => (i.category || '').trim().toLowerCase() === activeCategory.toLowerCase());

      const grid = document.getElementById('projectsGrid');
      grid.innerHTML = filtered.map((item, idx) => {
        const img = item.image_url || (Array.isArray(item.images) && item.images[0]) || './imageLogo/project_saas_cloud_3d.png';
        const modCount = item.modules_count || (item.modules_list ? item.modules_list.length : 0) || 8;
        const panelCount = item.login_panels_count || 3;
        return `
          <div class="flip-card" onclick="openSpotlight(${allItems.indexOf(item)})">
            <div class="flip-card-inner">
              <div class="flip-face flip-front">
                <img class="card-thumb" src="${img}" alt="${item.title}">
                <div class="flip-front-body">
                  <span class="card-cat">${item.category || (item._type === 'demo' ? 'Live Demo' : 'Solution')}</span>
                  <h3>${item.title}</h3>
                  <p>${item.description || ''}</p>
                  <div class="front-footer">
                    <span>${modCount}+ Modules &bull; ${panelCount} Panels</span>
                    <span>Click to Flip &olarr;</span>
                  </div>
                </div>
              </div>
              <div class="flip-face flip-back"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    function openSpotlight(index) {
      const item = allItems[index];
      if (!item) return;

      const img = item.image_url || (Array.isArray(item.images) && item.images[0]) || './imageLogo/project_saas_cloud_3d.png';
      document.getElementById('ghostImg').src = img;

      const mods = normalizeModules(item.modules_list);
      const modCount = item.modules_count || mods.length || 8;
      const panelCount = item.login_panels_count || 3;
      const detailUrl = `project.php?type=${item._type === 'demo' ? 'demo' : 'project'}&id=${encodeURIComponent(item.id || 1)}`;

      document.getElementById('spotlightBack').innerHTML = `
        <button class="close-spotlight" onclick="closeSpotlight()" aria-label="Close">&times;</button>
        <div class="spot-header">
          <img src="${img}" alt="${item.title}">
          <div>
            <span class="card-cat">${item.category || 'Enterprise Solution'}</span>
            <h2>${item.title}</h2>
          </div>
        </div>

        <div class="spot-stats">
          <div class="spot-stat"><strong>${modCount}+</strong><span>Core Modules</span></div>
          <div class="spot-stat"><strong>${panelCount}</strong><span>Login Panels</span></div>
          <div class="spot-stat"><strong>99.9%</strong><span>Uptime &amp; SLA</span></div>
        </div>

        <div class="spot-desc">
          ${item.detailed_explanation || item.description || ''}
        </div>

        ${mods.length ? `
          <div style="font-size:0.75rem; font-weight:800; text-transform:uppercase; color:#64748b; margin-bottom:8px;">Key Modules Included</div>
          <div class="spot-modules">
            ${mods.slice(0, 8).map(m => `<div class="spot-mod-pill">&#10003; ${m}</div>`).join('')}
          </div>
        ` : ''}

        <div class="spot-actions">
          <a href="${detailUrl}" class="btn-learn">Learn More &amp; Full Details &rarr;</a>
          ${item.demo_url ? `<a href="${item.demo_url}" target="_blank" rel="noopener noreferrer" class="btn-outline">Open Live Demo &nearr;</a>` : ''}
          <button type="button" class="btn-flip-back" onclick="sharePortfolioItem(${index})">Share Details &#8599;</button>
          <button class="btn-flip-back" onclick="closeSpotlight()">Flip Back &olarr;</button>
        </div>
      `;

      const backdrop = document.getElementById('spotlightBackdrop');
      const card = document.getElementById('spotlightCard');
      card.classList.remove('flipped');
      backdrop.classList.add('open');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          card.classList.add('flipped');
        });
      });
    }

    
function buildShareSpecText(item, type) {
  const mods = Array.isArray(item.modules_list)
    ? item.modules_list
    : (typeof item.modules_list === 'string' && item.modules_list.trim() ? item.modules_list.split(/[\n,]+/).map(s => s.trim()).filter(Boolean) : []);
  const roles = Array.isArray(item.login_panels_credentials) && item.login_panels_credentials.length
    ? item.login_panels_credentials.map(p => p.role).filter(Boolean)
    : [];
  const modCount = item.modules_count || mods.length || 8;
  const panelCount = item.login_panels_count || roles.length || 1;
  const origin = window.location.origin && window.location.origin.startsWith('http') ? window.location.origin : 'https://saamparktechnology.com';
  const detailLink = `${origin}/project.php?type=${type === 'demo' ? 'demo' : 'project'}&id=${encodeURIComponent(item.id ?? 1)}`;

  const lines = [
    `*${item.title || 'Saampark Solution'}*`,
    `Category: ${item.category || item.category_label || (type === 'demo' ? 'Live Demo' : 'Enterprise Project')}`,
    '',
    item.description || '',
    '',
    'Specifications & Highlights:',
    `• Core Modules: ${modCount}+`,
    `• Role Panels: ${panelCount}${roles.length ? ' (' + roles.join(', ') + ')' : ''}`,
    item.tech_stack ? `• Tech Stack: ${item.tech_stack}` : '',
    mods.length ? '\nIncluded Modules:\n' + mods.map(m => `• ${m}`).join('\n') : '',
    item.detailed_explanation ? '\nOverview:\n' + item.detailed_explanation : '',
    item.demo_url ? `\nLive Demo: ${item.demo_url}` : '',
    '',
    'View Full Details & Screenshots:',
    detailLink
  ];
  return lines.filter(l => l !== '').join('\n');
}

async function shareSolutionSpec(item, type) {
  if (!item) return;
  const text = buildShareSpecText(item, type);
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    }
  } catch (e) {}

  if (navigator.share) {
    try {
      await navigator.share({ title: item.title || 'Saampark Technology & Research', text });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }

  if (typeof showToast === 'function') {
    showToast('Copied full specifications & link! Opening share...', 'success');
  } else {
    alert('Full specifications & link copied to clipboard!');
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}

function sharePortfolioItem(index) { const it = allItems[index]; if (it) shareSolutionSpec(it, it._type); }

function closeSpotlight() {
      const card = document.getElementById('spotlightCard');
      const backdrop = document.getElementById('spotlightBackdrop');
      card.classList.remove('flipped');
      setTimeout(() => {
        backdrop.classList.remove('open');
      }, 320);
    }

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeSpotlight();
    });

    loadPortfolio();

function toggleMobileNav() {
  const nav = document.getElementById('mobileNav');
  const btn = document.getElementById('hamburger');
  nav.classList.toggle('open');
  btn.classList.toggle('open');
  document.body.style.overflow = nav.classList.contains('open') ? 'hidden' : '';
}

function closeMobileNav() {
  const nav = document.getElementById('mobileNav');
  const btn = document.getElementById('hamburger');
  nav.classList.remove('open');
  btn.classList.remove('open');
  document.body.style.overflow = '';
}

document.getElementById('mobileNav').addEventListener('click', function(e) {
  if (e.target === this) closeMobileNav();
});

function initNavbarSpotlightTabs() {
  const list = document.getElementById('navSpotlightList');
  const activeCap = document.getElementById('navSpotActive');
  const hoverKey = document.getElementById('navSpotHover');
  const rimlight = document.getElementById('navSpotRimlight');
  const floor = document.getElementById('navSpotFloor');
  if (!list || !activeCap || !hoverKey) return;

  const tabs = Array.from(list.querySelectorAll('a.nav-glass-pill'));
  if (!tabs.length) return;

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const mix = (a, b, u) =>
    `rgb(${Math.round(lerp(a[0], b[0], u))},${Math.round(lerp(a[1], b[1], u))},${Math.round(lerp(a[2], b[2], u))})`;

  const TAB_DIM = [71, 85, 105];
  const TAB_LIT = [255, 255, 255];

  let act = Math.max(0, tabs.findIndex(t => t.id === 'navBtnPortfolio'));
  let hov = -1;
  let dirK = 0;
  const L = { x: 0, v: 0, k: 300, c: 0 };
  const R = { x: 0, v: 0, k: 300, c: 0 };
  const HL = { x: 0, v: 0, k: 420, c: 36 };
  const HR = { x: 0, v: 0, k: 420, c: 36 };
  const HO = { x: 0, v: 0, k: 200, c: 26 };
  const FO = { x: 1, v: 0 };
  let BM = 0, pulse = 0, bloomed = true, lastT = null;
  const lit = tabs.map((_, i) => (i === act ? 1 : 0));

  function pull(sp, target, dt) {
    sp.v += (sp.k * (target - sp.x) - sp.c * sp.v) * dt;
    sp.x += sp.v * dt;
  }

  function selectTab(i) {
    if (i < 0 || i >= tabs.length || i === act) return;
    dirK = i > act ? 1 : -1;
    act = i;
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('pointerenter', () => { hov = i; });
    tab.addEventListener('pointerleave', () => { hov = -1; });
    tab.addEventListener('click', () => { selectTab(i); });
  });

  // Sync mobile drawer active pill on click
  const mobPills = Array.from(document.querySelectorAll('#mobileNav .mobile-nav-pill'));
  mobPills.forEach(mp => {
    mp.addEventListener('click', () => {
      mobPills.forEach(x => x.classList.remove('is-spot-active'));
      mp.classList.add('is-spot-active');
    });
  });

  function frame(now) {
    if (document.body.classList.contains('admin-open')) {
      lastT = now / 1000;
      requestAnimationFrame(frame);
      return;
    }
    const T = now / 1000;
    const dt = lastT === null ? 1 / 60 : Math.min(0.04, T - lastT);
    lastT = T;

    const rects = tabs.map(tb => ({ x: tb.offsetLeft, w: tb.offsetWidth }));
    if (rects[0] && rects[0].w > 0) {
      if (L.x === 0 && R.x === 0) {
        L.x = rects[act].x;
        R.x = rects[act].x + rects[act].w;
        HL.x = L.x;
        HR.x = R.x;
        BM = L.x + rects[act].w / 2;
      }

      const targetL = rects[act].x;
      const targetR = rects[act].x + rects[act].w;
      const lead = dirK > 0 ? 'R' : 'L';
      const kL = lead === 'L' ? 230 : 150;
      const kR = lead === 'R' ? 230 : 150;
      L.k += (kL - L.k) * Math.min(1, dt * 6);
      R.k += (kR - R.k) * Math.min(1, dt * 6);
      L.c = 2 * Math.sqrt(L.k);
      R.c = 2 * Math.sqrt(R.k);
      pull(L, targetL, dt);
      pull(R, targetR, dt);

      const hv = hov >= 0 && hov !== act && rects[hov];
      if (hv) {
        pull(HL, rects[hov].x, dt);
        pull(HR, rects[hov].x + rects[hov].w, dt);
      }
      pull(HO, hv ? 1 : 0, dt);

      const speed = Math.abs(L.v) + Math.abs(R.v);
      const fT = speed > 35 ? 0.12 : 1;
      FO.v += (90 * (fT - FO.x) - 17 * FO.v) * dt;
      FO.x += FO.v * dt;
      const f = clamp(FO.x, 0, 1);
      if (FO.x > 0.75 && !bloomed) { bloomed = true; pulse = 1; }
      if (FO.x < 0.4) bloomed = false;
      pulse *= Math.pow(0.12, dt);

      const w = Math.max(10, R.x - L.x);
      const midT = L.x + w / 2;
      BM += (midT - BM) * Math.min(1, dt * 9);

      activeCap.style.left = L.x + 'px';
      activeCap.style.width = w + 'px';
      hoverKey.style.left = HL.x + 'px';
      hoverKey.style.width = Math.max(0, HR.x - HL.x) + 'px';
      hoverKey.style.opacity = clamp(HO.x).toFixed(3);

      if (rimlight) {
        const rw = w * lerp(0.3, 0.9, f);
        rimlight.style.left = (BM - rw / 2) + 'px';
        rimlight.style.width = rw + 'px';
        rimlight.style.opacity = (0.35 + 0.65 * f).toFixed(3);
      }
      if (floor) {
        const fw = w * 1.2;
        floor.style.left = (BM - fw / 2) + 'px';
        floor.style.width = fw + 'px';
        floor.style.background = `radial-gradient(closest-side,rgba(59,130,246,${(0.14 + 0.16 * f + 0.2 * pulse).toFixed(3)}),transparent)`;
      }

      tabs.forEach((tab, i) => {
        const r = rects[i];
        const c = r.x + r.w / 2;
        const cov = clamp(1 - Math.abs(c - (L.x + w / 2)) / (Math.max(1, r.w) * 0.7));
        lit[i] = lit[i] + ((i === act ? 1 : 0) - lit[i]) * Math.min(1, dt * 9);
        const k = Math.max(cov * 0.6, lit[i]);
        const hk = hov === i && i !== act ? 0.35 : 0;
        tab.style.color = mix(TAB_DIM, TAB_LIT, Math.max(k, hk));
        tab.classList.toggle('is-spot-active', i === act);
      });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

initNavbarSpotlightTabs();

  </script>
</body>
</html>
