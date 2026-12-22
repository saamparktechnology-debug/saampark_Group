# update_website_part2.py
import re

with open("index.html", "r", encoding="utf-8") as f:
    html = f.read()

# =====================================================================
# MODALS & DRAWERS HTML
# =====================================================================
MODALS_HTML = """
<!-- ====================================================
     SWIGGY-STYLE BOOKING & ADD-ONS DRAWER
     ==================================================== -->
<div class="swiggy-drawer-backdrop" id="swiggyBackdrop" onclick="closeSwiggyDrawer()"></div>
<div class="swiggy-drawer" id="swiggyDrawer">
  <div class="swiggy-drawer-header">
    <div>
      <div style="font-family:'Space Mono',monospace; font-size:0.7rem; color:#00ff9d; letter-spacing:1px;">STR INSTANT BOOKING</div>
      <h3>Customize Your Service</h3>
    </div>
    <button class="swiggy-drawer-close" onclick="closeSwiggyDrawer()">&times;</button>
  </div>

  <div class="swiggy-drawer-body">
    <!-- Selected Service Card -->
    <div class="swiggy-service-summary" id="drawerServiceSummary">
      <!-- Populated via JS -->
    </div>

    <!-- Duration / Retainer Selector -->
    <div style="margin-bottom: 1.5rem;">
      <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:6px;">Plan Commitment / Duration:</label>
      <select id="drawerPlanDuration" style="width:100%; padding:10px 12px; border-radius:10px; border:1.5px solid #cbd5e1; font-family:'Syne',sans-serif; font-size:0.85rem;" onchange="calculateSwiggyBill()">
        <option value="1" data-discount="0">1 Month / Standard One-Time</option>
        <option value="3" data-discount="5">3 Months Plan (5% OFF)</option>
        <option value="6" data-discount="10">6 Months Plan (10% OFF)</option>
        <option value="12" data-discount="20">12 Months Plan (20% OFF + TOTO/Model FREE!)</option>
      </select>
    </div>

    <!-- Swiggy-Style Frequently Added Addons -->
    <div class="swiggy-addons-container">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <span style="font-family:'Syne',sans-serif; font-size:0.95rem; font-weight:800; color:var(--green-dark);">
          ⚡ Frequently Added Add-ons
        </span>
        <span style="font-size:0.75rem; color:#64748b; font-family:'Space Mono',monospace;">Swiggy Model</span>
      </div>
      <div id="drawerAddonsList">
        <!-- Rendered via JS -->
      </div>
    </div>

    <!-- Requirements & Notes -->
    <div style="margin-bottom: 1.5rem;">
      <label style="font-size:0.82rem; font-weight:700; color:#334155; display:block; margin-bottom:6px;">Project Notes &amp; Specific Requests:</label>
      <textarea id="drawerCustomerNotes" placeholder="Describe any custom integrations, domain names, target audience or deadlines..." style="width:100%; height:75px; padding:10px; border-radius:10px; border:1.5px solid #cbd5e1; font-family:'Syne',sans-serif; font-size:0.82rem; resize:vertical;"></textarea>
    </div>

    <!-- Auth Requirement Check Bar -->
    <div class="swiggy-auth-notice" id="drawerAuthNotice">
      <!-- Checked & Rendered via JS -->
    </div>

    <!-- Swiggy Bill Summary -->
    <div class="swiggy-bill-box">
      <div style="font-family:'Space Mono',monospace; font-size:0.75rem; font-weight:700; color:#065f46; margin-bottom:8px; text-transform:uppercase;">
        🧾 Bill Summary
      </div>
      <div class="bill-row">
        <span>Base Service Price:</span>
        <strong id="billBasePrice">₹0</strong>
      </div>
      <div class="bill-row">
        <span>Selected Add-ons (<span id="billAddonsCount">0</span>):</span>
        <strong id="billAddonsTotal">+₹0</strong>
      </div>
      <div class="bill-row" id="billDiscountRow" style="display:none; color:#15803d;">
        <span>Multi-Month Plan Discount:</span>
        <strong id="billDiscountAmount">-₹0</strong>
      </div>
      <div class="bill-row">
        <span>GST (18%):</span>
        <strong id="billTaxAmount">₹0</strong>
      </div>
      <div class="bill-row total">
        <span>To Pay:</span>
        <span id="billGrandTotal" style="color:var(--green-dark);">₹0</span>
      </div>
    </div>
  </div>

  <div class="swiggy-drawer-footer">
    <button class="product-book-btn" id="drawerConfirmBtn" onclick="confirmSwiggyBooking()" style="margin:0; padding:12px; font-size:0.9rem;">
      PROCEED TO CONFIRM BOOKING &rarr;
    </button>
  </div>
</div>

<!-- ====================================================
     CLIENT PORTAL MODAL
     ==================================================== -->
<div class="portal-modal-backdrop" id="clientPortalModal">
  <div class="portal-modal-box">
    <div class="portal-header">
      <div style="display:flex; align-items:center; gap:12px;">
        <span style="font-size:1.8rem;">👤</span>
        <div>
          <h3 style="font-family:'Syne',sans-serif; font-size:1.35rem; font-weight:800; margin:0;">Client Portal</h3>
          <span style="font-size:0.75rem; color:#a7f3d0;" id="clientPortalUserSub">Manage your active bookings, milestones &amp; invoices</span>
        </div>
      </div>
      <button class="swiggy-drawer-close" onclick="closeClientPortal()">&times;</button>
    </div>

    <div class="portal-nav-tabs">
      <button class="portal-tab-pill active" onclick="switchClientTab('bookings', this)">📦 My Active Bookings</button>
      <button class="portal-tab-pill" onclick="switchClientTab('invoices', this)">🧾 GST Invoices</button>
      <button class="portal-tab-pill" onclick="switchClientTab('chat', this)">💬 Support &amp; Docs</button>
      <button class="portal-tab-pill" onclick="switchClientTab('profile', this)">⚙️ Account Profile</button>
      <button class="portal-tab-pill" id="clientAuthToggleTab" onclick="switchClientTab('auth', this)" style="display:none; color:#dc2626;">🔐 Sign In / Register</button>
    </div>

    <div class="portal-content-body" id="clientPortalBody">
      <!-- Populated via JS -->
    </div>
  </div>
</div>

<!-- ====================================================
     ADMIN CONTROL PANEL MODAL (MYSQL INTEGRATED)
     ==================================================== -->
<div class="portal-modal-backdrop" id="adminPanelModal">
  <div class="portal-modal-box" style="max-width: 1180px;">
    <div class="portal-header" style="background: linear-gradient(135deg, #022c22, #0f172a);">
      <div style="display:flex; align-items:center; gap:12px;">
        <span style="font-size:1.8rem;">🛡️</span>
        <div>
          <h3 style="font-family:'Syne',sans-serif; font-size:1.35rem; font-weight:800; margin:0; color:#00ff9d;">Saampark Master Admin Panel</h3>
          <span style="font-size:0.75rem; color:#94a3b8;">XAMPP MySQL Connected • saampark_db • Full Control Room</span>
        </div>
      </div>
      <div style="display:flex; align-items:center; gap:10px;">
        <button onclick="exportMySQLDump()" class="btn-primary" style="padding:6px 14px; font-size:0.75rem; background:#059669; border:none; border-radius:8px; cursor:pointer;" title="Download clean .sql dump">
          📥 Export MySQL Dump
        </button>
        <button class="swiggy-drawer-close" onclick="closeAdminPanel()">&times;</button>
      </div>
    </div>

    <div class="portal-nav-tabs" style="background:#0f172a; border-bottom:1px solid #1e293b;">
      <button class="portal-tab-pill active" onclick="switchAdminTab('overview', this)">📊 KPI Dashboard</button>
      <button class="portal-tab-pill" onclick="switchAdminTab('orders', this)">📝 Manage Bookings &amp; Orders</button>
      <button class="portal-tab-pill" onclick="switchAdminTab('services', this)">🛠️ Services &amp; Products CRUD</button>
      <button class="portal-tab-pill" onclick="switchAdminTab('users', this)">👥 Client Accounts</button>
      <button class="portal-tab-pill" onclick="switchAdminTab('chat', this)">💬 Live Customer Chats</button>
      <button class="portal-tab-pill" onclick="switchAdminTab('mysql', this)">🗄️ MySQL Database Engine</button>
    </div>

    <div class="portal-content-body" id="adminPanelBody">
      <!-- Populated via JS -->
    </div>
  </div>
</div>

<!-- ====================================================
     OFFICIAL GST INVOICE MODAL
     ==================================================== -->
<div class="portal-modal-backdrop" id="invoiceModal">
  <div class="portal-modal-box" style="max-width: 780px;">
    <div class="portal-header" style="background:#0a4a2e;">
      <h3 style="font-family:'Syne',sans-serif; font-size:1.2rem; font-weight:800; margin:0;">Official Tax Invoice &amp; Receipt</h3>
      <div style="display:flex; gap:8px;">
        <button onclick="window.print()" class="btn-primary" style="padding:5px 12px; font-size:0.75rem; border-radius:6px;">🖨️ Print</button>
        <button class="swiggy-drawer-close" onclick="closeInvoiceModal()">&times;</button>
      </div>
    </div>
    <div class="portal-content-body" id="invoiceModalBody">
      <!-- Generated via JS -->
    </div>
  </div>
</div>

<!-- ====================================================
     SERVICE ADD / EDIT MODAL (ADMIN)
     ==================================================== -->
<div class="portal-modal-backdrop" id="serviceEditModal">
  <div class="portal-modal-box" style="max-width: 650px;">
    <div class="portal-header" style="background:#064e3b;">
      <h3 id="serviceEditModalTitle" style="font-family:'Syne',sans-serif; font-size:1.15rem; font-weight:800; margin:0;">Edit Service Variant</h3>
      <button class="swiggy-drawer-close" onclick="closeServiceEditModal()">&times;</button>
    </div>
    <div class="portal-content-body">
      <form id="serviceEditForm" onsubmit="handleSaveServiceSubmit(event)" style="display:flex; flex-direction:column; gap:12px;">
        <input type="hidden" id="editServiceId" value="0">
        <div>
          <label style="font-size:0.8rem; font-weight:700; color:#334155;">Category:</label>
          <select id="editServiceCategory" required style="width:100%; padding:8px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Syne',sans-serif;">
            <option value="web_development">Website Development</option>
            <option value="mobile_app">iOS &amp; Android Apps</option>
            <option value="cloud_hosting">Cloud &amp; Hosting Maintenance</option>
            <option value="digital_marketing">Digital Marketing (Flyer Package)</option>
          </select>
        </div>
        <div>
          <label style="font-size:0.8rem; font-weight:700; color:#334155;">Service Title:</label>
          <input type="text" id="editServiceTitle" required placeholder="e.g. Next.js Enterprise Web Portal" style="width:100%; padding:8px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Syne',sans-serif;">
        </div>
        <div style="display:flex; gap:12px;">
          <div style="flex:1;">
            <label style="font-size:0.8rem; font-weight:700; color:#334155;">Price (INR):</label>
            <input type="number" id="editServicePrice" required min="1" placeholder="14999" style="width:100%; padding:8px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Orbitron',monospace;">
          </div>
          <div style="flex:1;">
            <label style="font-size:0.8rem; font-weight:700; color:#334155;">Billing SLA / Duration:</label>
            <input type="text" id="editServiceSLA" required placeholder="e.g. 15-20 Days or Monthly" style="width:100%; padding:8px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Syne',sans-serif;">
          </div>
        </div>
        <div style="display:flex; gap:12px;">
          <div style="flex:1;">
            <label style="font-size:0.8rem; font-weight:700; color:#334155;">Badge / Ribbon:</label>
            <input type="text" id="editServiceBadge" placeholder="e.g. Most Popular, Cyber 3D" style="width:100%; padding:8px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Syne',sans-serif;">
          </div>
          <div style="flex:1;">
            <label style="font-size:0.8rem; font-weight:700; color:#334155;">Tech Stack:</label>
            <input type="text" id="editServiceTech" placeholder="e.g. React 19, Three.js, Node.js" style="width:100%; padding:8px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Space Mono',monospace;">
          </div>
        </div>
        <div>
          <label style="font-size:0.8rem; font-weight:700; color:#334155;">Short Description:</label>
          <textarea id="editServiceDesc" required placeholder="Brief description of the deliverables..." style="width:100%; height:60px; padding:8px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Syne',sans-serif;"></textarea>
        </div>
        <div>
          <label style="font-size:0.8rem; font-weight:700; color:#334155;">Key Features (One per line):</label>
          <textarea id="editServiceFeatures" placeholder="100/100 Core Web Vitals&#10;Swiggy-style Addons Included&#10;Free SSL &amp; Cloud Setup" style="width:100%; height:70px; padding:8px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Syne',sans-serif;"></textarea>
        </div>
        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:8px;">
          <button type="button" onclick="closeServiceEditModal()" style="padding:8px 16px; border-radius:8px; border:1px solid #cbd5e1; background:#fff; cursor:pointer;">Cancel</button>
          <button type="submit" class="product-book-btn" style="margin:0; width:auto; padding:8px 22px;">Save to MySQL</button>
        </div>
      </form>
    </div>
  </div>
</div>
"""

# Insert MODALS before footer or chatbot
if '<div class="chatbot-window" id="chatbotWindow">' in html:
    html = html.replace('<div class="chatbot-window" id="chatbotWindow">', MODALS_HTML + '\n<div class="chatbot-window" id="chatbotWindow">', 1)
    print("Modals & Drawers HTML injected!")
elif '</body>' in html:
    html = html.replace('</body>', MODALS_HTML + '\n</body>', 1)
    print("Modals injected before body end!")

# =====================================================================
# ENHANCED LIVE CHAT WITH IMAGE & DOCUMENT SHARING
# =====================================================================
OLD_CHAT_INPUT = """  <div class="chatbot-input-area">
    <input type="text" id="chatbotInput" placeholder="Type your message..." />
    <button id="chatbotSend">
      <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M22 2L11 13"></path>
        <path stroke-linecap="round" stroke-linejoin="round" d="M22 2l-7 20-4-9-9-4 20-7z"></path>
      </svg>
    </button>
  </div>"""

NEW_CHAT_INPUT = """  <!-- File Attachment Preview Bar -->
  <div class="chat-media-preview-container" id="chatMediaPreviewBar">
    <span id="chatMediaPreviewText" style="font-size:0.75rem; color:#475569; flex-grow:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;"></span>
    <button onclick="clearChatAttachment()" style="background:none; border:none; color:#ef4444; font-size:1rem; cursor:pointer;">&times;</button>
  </div>

  <div class="chatbot-input-area">
    <input type="file" id="chatFileInput" style="display:none;" onchange="handleChatFileSelect(event)" accept="image/*,.pdf,.doc,.docx,.txt" />
    <button type="button" class="chat-attachment-btn" onclick="document.getElementById('chatFileInput').click()" title="Attach Image or Document">
      <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"></path>
      </svg>
    </button>
    <input type="text" id="chatbotInput" placeholder="Message or ask about services..." />
    <button id="chatbotSend">
      <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M22 2L11 13"></path>
        <path stroke-linecap="round" stroke-linejoin="round" d="M22 2l-7 20-4-9-9-4 20-7z"></path>
      </svg>
    </button>
  </div>"""

if OLD_CHAT_INPUT in html:
    html = html.replace(OLD_CHAT_INPUT, NEW_CHAT_INPUT, 1)
    print("Chatbot file attachment controls injected!")

with open("index.html", "w", encoding="utf-8") as f:
    f.write(html)

print("Part 2 written successfully.")
