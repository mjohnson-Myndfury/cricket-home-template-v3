/* ==========================================================================
   Cricket Home Template System — v3-2 Deep Ink Hero Scatter Prototype
   Single persisted state, ?reset / ?reset&demo flags, hash router,
   global data-* delegation, zero external dependencies.
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "cricket_home_v3_state_v1";
  const DATA = window.CRICKET_DATA;

  const MASCOT_SVG = `<svg viewBox="0 0 48 48" width="24" height="24" aria-hidden="true">
    <path d="M18 11C16 6 12 4 9 4" stroke="#14532D" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M30 11C32 6 36 4 39 4" stroke="#14532D" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <circle cx="9" cy="4.5" r="2.6" fill="#F99241"/>
    <circle cx="39" cy="4.5" r="2.6" fill="#F99241"/>
    <ellipse cx="24" cy="27" rx="18" ry="17" fill="#3F7D17"/>
    <ellipse cx="24" cy="30" rx="13" ry="11" fill="#86C76A" opacity=".48"/>
    <circle cx="17" cy="23" r="5.6" fill="#fff"/>
    <circle cx="31" cy="23" r="5.6" fill="#fff"/>
    <circle cx="18" cy="24" r="3" fill="#0B1410"/>
    <circle cx="30" cy="24" r="3" fill="#0B1410"/>
    <circle cx="19" cy="22.8" r="1" fill="#fff"/>
    <circle cx="31" cy="22.8" r="1" fill="#fff"/>
    <path d="M20 32.5q4 3.2 8 0" stroke="#0B1410" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`;

  function freshState() {
    return {
      theme: "dark", // Default to v3-2 Deep Ink Hero Scatter!
      activeTemplateId: "role-1-executive-stripe",
      roleFilter: "all",
      dockTab: "all",
      searchQuery: "",
      switcherSearch: "",
      searchOpen: false,
      objectFilter: "all",
      askDraft: "",
      askHistory: [] // { prompt, steps, doneCount, body, ready }
    };
  }

  let state = freshState();
  let runCounter = 0;
  let activeTimers = [];

  function clearAllTimers() {
    for (const id of activeTimers) clearTimeout(id);
    activeTimers = [];
  }

  function schedule(fn, ms, token) {
    const id = setTimeout(() => {
      if (token !== runCounter) return;
      fn();
    }, ms);
    activeTimers.push(id);
    return id;
  }

  function loadState() {
    const params = new URLSearchParams(window.location.search);
    const hasReset = params.has("reset");
    const hasDemo = params.has("demo");

    if (hasReset) {
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
      state = freshState();
    } else {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) state = Object.assign(freshState(), JSON.parse(raw));
      } catch (_) {
        state = freshState();
      }
    }

    if (hasDemo) {
      state.activeTemplateId = "discover-visual-feed";
      state.askHistory = [{
        prompt: "Summarize today's agent outputs",
        steps: DATA.cannedReplies.brief.steps,
        doneCount: DATA.cannedReplies.brief.steps.length,
        body: DATA.cannedReplies.brief.body,
        ready: true
      }];
    }

    if (hasReset || hasDemo) {
      saveState();
      const cleanHash = window.location.hash || "#/gallery";
      window.history.replaceState(null, "", window.location.pathname + cleanHash);
    }
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    const root = document.getElementById("toast-root");
    if (!root) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3000);
  }

  function getTemplate(id) {
    return DATA.templates.find(t => t.id === id) || DATA.templates[0];
  }

  function getFilteredTemplates() {
    const q = (state.searchQuery || "").trim().toLowerCase();
    return DATA.templates.filter(t => {
      if (state.roleFilter !== "all" && !t.roles.includes(state.roleFilter)) return false;
      if (state.dockTab === "agent-chat" && !["Support", "Sales", "Creative", "Marketing"].includes(t.role)) return false;
      if (state.dockTab === "workflows" && !["Operations", "Engineering", "Product"].includes(t.role)) return false;
      if (state.dockTab === "company-brain" && !["Executive", "Operations", "Product"].includes(t.role)) return false;
      if (q) {
        const hay = (t.name + " " + t.subtitle + " " + t.role + " " + t.roles.join(" ") + " " + t.pattern).toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }

  function pickCannedReply(prompt) {
    const p = prompt.toLowerCase();
    if (/workflow|run|queue|intake|morning|status|health/.test(p)) return DATA.cannedReplies.workflow;
    if (/draft|write|email|note|headline|script|reply|announce/.test(p)) return DATA.cannedReplies.draft;
    if (/brief|summar|output|digest|priority|blocker|win|recap/.test(p)) return DATA.cannedReplies.brief;
    return DATA.cannedReplies.default;
  }

  /* ========================================================================
     MINI LIVE DASHBOARD THUMBNAIL RENDERER (100% CSS, ZERO BROKEN IMAGES)
     ======================================================================== */
  function renderMiniThumb(t) {
    // Cards adapt cleanly when user toggles Light/Dark, while preserving dark-first accents on dark mode
    const miniMode = state.theme === "light" ? (t.cardTheme === "dark" ? "mini-dark" : "mini-light") : (t.cardTheme === "dark" ? "mini-dark" : "mini-light");

    let bodyHtml = "";
    if (t.miniKind === "discover") {
      bodyHtml = `
        <div class="mini-agents">
          <span class="mini-agent-chip">Brand</span>
          <span class="mini-agent-chip">Ops</span>
          <span class="mini-agent-chip">Writer</span>
          <span class="mini-agent-chip">4 flows</span>
        </div>
        <div class="mini-grid cols-3">
          <div class="mini-card">
            <span class="mini-card-kicker">Output</span>
            <div class="mini-bars">
              <div class="mini-bar" style="height:45%"></div>
              <div class="mini-bar teal" style="height:70%"></div>
              <div class="mini-bar orange" style="height:95%"></div>
            </div>
          </div>
          <div class="mini-card accent-teal">
            <span class="mini-card-kicker">Doc</span>
            <div class="mini-card-title">Q2 Offsite Plan</div>
            <div class="mini-line short" style="opacity:.35"></div>
          </div>
          <div class="mini-card accent-warm">
            <span class="mini-card-kicker">Draft</span>
            <div class="mini-card-title">Launch Brief</div>
            <div class="mini-line med" style="background:rgba(11,20,16,.2)"></div>
          </div>
        </div>`;
    } else if (t.miniKind === "ops-dark") {
      bodyHtml = `
        <div class="mini-grid cols-3" style="flex:0 0 auto">
          <div class="mini-card"><span class="mini-card-kicker">Runs</span><div class="mini-card-val">342</div></div>
          <div class="mini-card"><span class="mini-card-kicker">Rate</span><div class="mini-card-val" style="color:#86C76A">99.4%</div></div>
          <div class="mini-card"><span class="mini-card-kicker">Flows</span><div class="mini-card-val">12</div></div>
        </div>
        <div class="mini-grid cols-split">
          <div class="mini-card">
            <span class="mini-card-kicker">Scheduled Workflows</span>
            <div class="mini-line accent"></div>
            <div class="mini-line med"></div>
            <div class="mini-line short"></div>
          </div>
          <div class="mini-card">
            <span class="mini-card-kicker">Agents</span>
            <div class="mini-line med"></div>
            <div class="mini-line short"></div>
          </div>
        </div>`;
    } else if (t.miniKind === "exec-kpi" || t.miniKind === "pulse-bento" || t.miniKind === "vanta-gov") {
      const k1 = t.kpis ? t.kpis[0].value : "18";
      const k2 = t.kpis ? t.kpis[1].value : "9";
      const k3 = t.kpis ? t.kpis[2].value : "14.5h";
      bodyHtml = `
        <div class="mini-grid cols-3" style="flex:0 0 auto">
          <div class="mini-card"><span class="mini-card-kicker">${esc(t.kpis ? t.kpis[0].label.split(" ")[0] : "Briefs")}</span><div class="mini-card-val">${esc(k1)}</div></div>
          <div class="mini-card accent-green"><span class="mini-card-kicker">${esc(t.kpis ? t.kpis[1].label.split(" ")[0] : "Active")}</span><div class="mini-card-val">${esc(k2)}</div></div>
          <div class="mini-card"><span class="mini-card-kicker">${esc(t.kpis ? t.kpis[2].label.split(" ")[0] : "Focus")}</span><div class="mini-card-val">${esc(k3)}</div></div>
        </div>
        <div class="mini-grid cols-2">
          <div class="mini-card">
            <span class="mini-card-kicker">Recent Outputs</span>
            <div class="mini-line med"></div>
            <div class="mini-line short"></div>
          </div>
          <div class="mini-card">
            <span class="mini-card-kicker">Workflows</span>
            <div class="mini-line accent"></div>
            <div class="mini-line med"></div>
          </div>
        </div>`;
    } else if (t.miniKind === "playbooks" || t.miniKind === "notion-hub") {
      bodyHtml = `
        <div class="mini-grid cols-editorial">
          <div class="mini-card accent-teal">
            <span class="mini-card-kicker">Cover Story</span>
            <div class="mini-card-title">${esc(t.cover ? t.cover.title : t.name)}</div>
            <div class="mini-line short" style="opacity:.35;margin-top:auto"></div>
          </div>
          <div class="mini-card">
            <span class="mini-card-kicker">Bookmarked Wins</span>
            <div class="mini-line med"></div>
            <div class="mini-line accent"></div>
            <div class="mini-line short"></div>
            <div class="mini-line med"></div>
          </div>
        </div>`;
    } else if (t.miniKind === "linear-board") {
      bodyHtml = `
        <div class="mini-grid cols-3">
          <div class="mini-card">
            <span class="mini-card-kicker" style="color:#F99241">Drafts</span>
            <div class="mini-card-title">v3-2 Spec</div>
            <div class="mini-line med"></div>
            <div class="mini-line short"></div>
          </div>
          <div class="mini-card">
            <span class="mini-card-kicker" style="color:#9DE5F2">Running</span>
            <div class="mini-card-title">QA Checks</div>
            <div class="mini-line accent"></div>
            <div class="mini-line short"></div>
          </div>
          <div class="mini-card">
            <span class="mini-card-kicker" style="color:#86C76A">Shipped</span>
            <div class="mini-card-title">A2UI Docs</div>
            <div class="mini-line med"></div>
            <div class="mini-line short"></div>
          </div>
        </div>`;
    } else if (t.miniKind === "studio-prompt" || t.miniKind === "perplexity-clean") {
      bodyHtml = `
        <div class="mini-prompt-hero">
          <div class="mini-card-title">${esc(t.greeting)}</div>
          <div class="mini-prompt-bar">
            <span>Ask Cricket or pick a recipe...</span>
            <span class="mini-search-dot"></span>
          </div>
        </div>
        <div class="mini-grid cols-3">
          <div class="mini-card"><span class="mini-card-kicker">Doc</span><div class="mini-line med"></div></div>
          <div class="mini-card accent-warm"><span class="mini-card-kicker">Draft</span><div class="mini-line short" style="background:rgba(11,20,16,.2)"></div></div>
          <div class="mini-card"><span class="mini-card-kicker">Output</span><div class="mini-line med"></div></div>
        </div>`;
    } else if (t.miniKind === "attio-crm" || t.miniKind === "support-triage") {
      bodyHtml = `
        <div class="mini-card" style="flex:1">
          <span class="mini-card-kicker">${t.miniKind === "attio-crm" ? "Active Accounts" : "Priority Queue"}</span>
          <div class="mini-table-row"><strong>Meadowbrook Co.</strong><span>Brief Ready</span><span class="mini-pill">Active</span></div>
          <div class="mini-table-row"><strong>Summit Retail</strong><span>Draft</span><span class="mini-pill">Review</span></div>
          <div class="mini-table-row" style="border:none"><strong>Alder Logistics</strong><span>Chat</span><span class="mini-pill">Synced</span></div>
        </div>`;
    } else {
      bodyHtml = `
        <div class="mini-grid cols-split">
          <div class="mini-card">
            <span class="mini-card-kicker">Active Tracks</span>
            <div class="mini-card-title">${esc(t.items[0].title)}</div>
            <div class="mini-line accent"></div>
            <div class="mini-line med"></div>
            <div class="mini-line short"></div>
          </div>
          <div class="mini-card accent-teal">
            <span class="mini-card-kicker">Milestones</span>
            <div class="mini-card-title">4 / 5 Verified</div>
            <div class="mini-line short" style="opacity:.4;margin-top:auto"></div>
          </div>
        </div>`;
    }

    return `
      <div class="mini-app ${miniMode}">
        <div class="mini-rail">
          <span class="mini-rail-dot logo"></span>
          <span class="mini-rail-dot active"></span>
          <span class="mini-rail-dot"></span>
          <span class="mini-rail-dot"></span>
        </div>
        <div class="mini-main">
          <div class="mini-topbar">
            <div class="mini-greeting">${esc(t.name)}</div>
            <div class="mini-search"><span>Ask Cricket</span><span class="mini-search-dot"></span></div>
          </div>
          ${bodyHtml}
        </div>
      </div>
    `;
  }

  /* ========================================================================
     SHARED COMPONENTS
     ======================================================================== */
  function renderThemeToggle() {
    return `
      <div class="theme-toggle" role="group" aria-label="Color theme">
        <button class="theme-toggle-btn ${state.theme === "light" ? "active" : ""}" data-action="set-theme" data-theme="light">Light</button>
        <button class="theme-toggle-btn ${state.theme === "dark" ? "active" : ""}" data-action="set-theme" data-theme="dark">Dark</button>
      </div>
    `;
  }

  function renderCricketRail(activeNav) {
    return `
      <aside class="cricket-rail" aria-label="Cricket primary navigation">
        <button class="rail-logo-btn" data-action="go" data-hash="#/gallery" title="Cricket Template Gallery">
          ${MASCOT_SVG}
        </button>
        <button class="rail-nav-btn ${activeNav === "gallery" ? "active" : ""}" data-action="go" data-hash="#/gallery">
          <span>⊞</span><span>Templates</span>
        </button>
        <button class="rail-nav-btn ${activeNav === "home" ? "active" : ""}" data-action="go" data-hash="#/home">
          <span>⌂</span><span>Home</span>
        </button>
        <button class="rail-nav-btn" data-action="toast" data-msg="Chats view — Demo placeholder in v3-2 Home prototype">
          <span>◌</span><span>Chats</span>
        </button>
        <button class="rail-nav-btn" data-action="toast" data-msg="Agents directory — Demo placeholder in v3-2 Home prototype">
          <span>✦</span><span>Agents</span>
        </button>
        <button class="rail-nav-btn" data-action="toast" data-msg="Workflows — Demo placeholder in v3-2 Home prototype">
          <span>⇄</span><span>Flows</span>
        </button>
        <button class="rail-nav-btn" data-action="toast" data-msg="Files & Docs — Demo placeholder in v3-2 Home prototype">
          <span>▤</span><span>Files</span>
        </button>
        <div class="rail-spacer"></div>
        <div class="rail-avatar" title="${esc(DATA.persona.fullName)} (Demo data)">${esc(DATA.persona.initials)}</div>
      </aside>
    `;
  }

  /* ========================================================================
     VIEW 1: v3-2 DEEP INK HERO SCATTER GALLERY (#/gallery)
     ======================================================================== */
  const DOCK_TAB_ICONS = {
    all: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg>',
    "agent-chat": '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>',
    workflows: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="8" x="3" y="3" rx="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4"/><rect width="8" height="8" x="13" y="13" rx="2"/></svg>',
    "company-brain": '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/></svg>'
  };

  function renderHoverBar(tpl, label) {
    return `
      <div class="card-hover-bar">
        <span class="card-hover-name">${esc(label || tpl.name)}</span>
        <button type="button" class="card-choose-btn" data-action="choose-design" data-id="${esc(tpl.id)}">Choose this design</button>
      </div>
    `;
  }

  function renderGallery(el) {
    const filtered = getFilteredTemplates();
    const activeTpl = getTemplate(state.activeTemplateId);
    const isFiltered = state.roleFilter !== "all" || state.dockTab !== "all" || Boolean((state.searchQuery || "").trim());
    const showFilterDrawer = state.searchOpen || isFiltered;

    const pillsHtml = DATA.filterRoles.map(r => `
      <button class="filter-pill ${state.roleFilter === r.id ? "active" : ""}"
              data-action="filter-role" data-role="${esc(r.id)}">${esc(r.label)}</button>
    `).join("");

    let wallHtml = "";
    if (!isFiltered && Array.isArray(DATA.wallSlots)) {
      const heroCards = DATA.wallSlots.map((slot, idx) => {
        const tpl = getTemplate(slot.templateId);
        const isCompact = slot.w <= 190;
        return `
          <div class="scatter-card is-exact-slot ${isCompact ? "is-compact-card" : ""}"
               role="button" tabindex="0"
               style="left:${slot.leftPct};top:${slot.topPct};width:${slot.widthPct};z-index:${slot.z};"
               data-action="open-preview" data-id="${esc(tpl.id)}" data-slot="${idx + 1}"
               title="${esc(tpl.name)} — ${esc(tpl.subtitle)}"
               aria-label="Preview ${esc(slot.caption || tpl.name)}">
            <div class="scatter-thumb" style="aspect-ratio:${slot.aspect};border-radius:${slot.r}px;">
              <img class="scatter-thumb-img" src="${esc(slot.img)}" style="object-position:${slot.objPos};" alt="${esc(slot.caption || tpl.name)} preview" loading="eager">
              ${renderHoverBar(tpl, slot.caption || tpl.name)}
            </div>
            ${slot.caption ? `<div class="scatter-exact-caption">${esc(slot.caption)}</div>` : ""}
          </div>
        `;
      }).join("");

      const extraBands = (DATA.scrollBands || []).map((band, bIdx) => {
        const bandCards = band.map((slot, cIdx) => {
          const tpl = getTemplate(slot.templateId);
          const isCompact = parseFloat(slot.widthPct) <= 18.5;
          return `
            <div class="scatter-card is-exact-slot ${isCompact ? "is-compact-card" : ""}"
                 role="button" tabindex="0"
                 style="left:${slot.leftPct};top:${slot.topPx}px;width:${slot.widthPct};z-index:3;"
                 data-action="open-preview" data-id="${esc(tpl.id)}" data-band="${bIdx + 2}" data-card="${cIdx + 1}"
                 title="${esc(tpl.name)} — ${esc(tpl.subtitle)}"
                 aria-label="Preview ${esc(slot.caption || tpl.name)}">
              <div class="scatter-thumb" style="aspect-ratio:${slot.aspect};border-radius:14px;">
                <img class="scatter-thumb-img" src="${esc(slot.img)}" style="object-position:left top;" alt="${esc(slot.caption || tpl.name)} preview" loading="eager">
                ${renderHoverBar(tpl, slot.caption || tpl.name)}
              </div>
              ${slot.caption ? `<div class="scatter-exact-caption">${esc(slot.caption)}</div>` : ""}
            </div>
          `;
        }).join("");
        return `<section class="scatter-band-scroll" aria-label="More Cricket templates band ${bIdx + 2}">${bandCards}</section>`;
      }).join("");

      wallHtml = `
        <main class="scatter-scroll-container" aria-label="v3-2 Deep Ink Hero Scatter Template Wall">
          <section class="scatter-band-hero">${heroCards}</section>
          ${extraBands}
        </main>
      `;
    } else if (filtered.length) {
      const gridCards = filtered.map(t => {
        const isActive = t.id === state.activeTemplateId;
        return `
          <div class="scatter-card is-grid-card ${isActive ? "is-active-home" : ""}"
               role="button" tabindex="0"
               data-action="open-preview" data-id="${esc(t.id)}"
               aria-label="Preview ${esc(t.name)} template">
            <div class="scatter-thumb">
              ${t.thumb
                ? `<img class="scatter-thumb-img" src="${esc(t.thumb)}" alt="${esc(t.name)} preview" loading="eager">`
                : renderMiniThumb(t)}
              ${renderHoverBar(t, t.name)}
            </div>
            <div class="scatter-meta-minimal">
              <span class="scatter-caption">${esc(t.name)} — ${esc(t.role)}</span>
              ${isActive ? '<span class="scatter-active-pill">Active</span>' : ""}
            </div>
          </div>
        `;
      }).join("");
      wallHtml = `<main class="scatter-wall-filtered" aria-label="Filtered templates">${gridCards}</main>`;
    } else {
      wallHtml = `
        <main class="scatter-wall-filtered">
          <div class="empty-state">
            <h3>No matching templates</h3>
            <p>Try clearing your search or switching back to All templates.</p>
            <button class="btn btn-cta btn-sm" data-action="clear-filters">Show all templates</button>
          </div>
        </main>
      `;
    }

    const dockTabsHtml = DATA.dockTabs.map(tab => `
      <button class="dock-tab-exact ${state.dockTab === tab.id ? "active" : ""}"
              data-action="dock-tab" data-tab="${esc(tab.id)}">
        ${DOCK_TAB_ICONS[tab.id] || ""}
        <span>${esc(tab.label)}</span>
      </button>
    `).join("");

    const chevronSvg = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
    const styleLabel = state.roleFilter === "all" ? "Any style" : state.roleFilter;
    const themeLabel = state.theme === "dark" ? "Light & Dark" : "Light mode";

    el.innerHTML = `
      <div class="gallery-page ${!isFiltered ? "is-scrollable-scatter" : ""}">
        <header class="gallery-header-exact is-pinned-header">
          <button class="brand-lockup-exact" data-action="go" data-hash="#/gallery" aria-label="Cricket Home Gallery">
            <span class="brand-badge-exact">${MASCOT_SVG}</span>
            <span class="brand-wordmark-exact">Cricket</span>
          </button>
          <button class="search-btn-exact ${showFilterDrawer ? "active" : ""}"
                  data-action="toggle-search"
                  aria-label="Search and filter templates"
                  title="Search & filter templates">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          </button>
        </header>

        ${showFilterDrawer ? `
          <div class="gallery-filter-popover" role="region" aria-label="Search and filter templates">
            <div class="gallery-filter-row">
              <div class="gallery-search-box compact">
                <span aria-hidden="true">⌕</span>
                <input type="search" id="header-search-input" placeholder="Search 14 templates..." value="${esc(state.searchQuery)}" data-input="gallery-search" aria-label="Search templates">
              </div>
              <div class="filter-pills compact" role="group" aria-label="Filter templates by role">
                ${pillsHtml}
              </div>
              <button class="btn btn-secondary btn-xs" data-action="go" data-hash="#/home">Active: ${esc(activeTpl.name)}</button>
              <span class="wip-pill wip-pill-compact"><span class="wip-dot"></span>WIP · v3-2 · Demo data</span>
              ${isFiltered ? '<button class="btn btn-secondary btn-xs" data-action="clear-filters">Reset</button>' : ""}
              <button class="btn btn-secondary btn-xs" data-action="toggle-search" aria-label="Close filters">✕</button>
            </div>
          </div>
        ` : ""}

        ${wallHtml}

        <div class="hero-prompt-dock-exact" role="region" aria-label="Cricket Template Finder">
          <div class="dock-tabs-exact">${dockTabsHtml}</div>
          <div class="dock-body-exact">
            <input type="text" class="dock-input-exact" id="dock-prompt-input"
                   placeholder="Describe your Cricket dashboard..."
                   value="${esc(state.searchQuery)}"
                   data-input="dock-search"
                   aria-label="Describe your Cricket dashboard">
            ${state.searchQuery.trim() ? `<div class="dock-match-banner">Matched <strong>${filtered.length}</strong> ${filtered.length === 1 ? "layout" : "layouts"} — press Enter or click any card.</div>` : ""}
            <div class="dock-actions-exact">
              <button class="dock-plus-btn" data-action="toggle-search" title="Filter templates" aria-label="Open filters">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
              </button>
              <button class="dock-submit-exact" data-action="dock-match" title="Match templates" aria-label="Submit prompt">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 10 4 15 9 20"/><path d="M20 4v7a4 4 0 0 1-4 4H4"/></svg>
              </button>
            </div>
          </div>
          <div class="dock-footer-exact">
            <span class="dock-brand-exact">
              <span class="dock-green-dot"></span>Cricket A2UI
            </span>
            <button class="dock-meta-btn" data-action="toggle-search" title="Choose style or role">
              <span>${esc(styleLabel)}</span>${chevronSvg}
            </button>
            <button class="dock-meta-btn" data-action="toggle-theme" title="Toggle Light / Dark theme">
              <span>${esc(themeLabel)}</span>${chevronSvg}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     SHARED A2UI HOME CANVAS (USED BY BOTH #/preview/<id> AND #/home)
     STRICTLY BUILT v1 CRICKET BLOCKS ONLY!
     ======================================================================== */
  function renderA2UICanvas(t, isPreview) {
    const typeFilters = [
      { id: "all", label: "All Objects" },
      { id: "chat", label: "Chats" },
      { id: "doc", label: "Files & Docs" },
      { id: "draft", label: "Drafts" },
      { id: "output", label: "Agent Outputs" },
      { id: "workflow", label: "Workflows" }
    ];

    const visibleItems = state.objectFilter === "all"
      ? t.items
      : t.items.filter(it => it.type === state.objectFilter);

    const kpiHtml = t.kpis ? `
      <section class="a2-kpi-grid" aria-label="Workspace metrics">
        ${t.kpis.map(k => `
          <div class="a2-kpi-card">
            <span class="a2-kpi-label">${esc(k.label)}</span>
            <span class="a2-kpi-value">${esc(k.value)}</span>
            <span class="a2-kpi-note">${esc(k.note)}</span>
          </div>
        `).join("")}
      </section>
    ` : "";

    const coverHtml = t.cover ? `
      <section class="a2-cover-banner">
        <div>
          <div style="font-size:11px;font-weight:800;letter-spacing:.05em;opacity:.88;margin-bottom:4px">${esc(t.cover.kicker)}</div>
          <h2>${esc(t.cover.title)}</h2>
          <p>${esc(t.cover.body)}</p>
        </div>
        <button class="btn btn-cta btn-sm" data-action="ask-chip" data-prompt="${esc(t.chips[0])}">Open with Ask Cricket →</button>
      </section>
    ` : "";

    const agentsHtml = t.agents.map(ag => `
      <button class="agent-pill-btn" data-action="ask-chip" data-prompt="${esc(ag.prompt)}" title="Prompt ${esc(ag.name)}">
        <span class="agent-avatar ${esc(ag.tone)}">${esc(ag.abbr)}</span>
        <span>${esc(ag.name)}</span>
      </button>
    `).join("");

    const askRepliesHtml = state.askHistory.slice(-2).map(entry => `
      <div class="ask-reply-card">
        <div class="ask-reply-head">
          <span>Ask Cricket · "${esc(entry.prompt)}"</span>
          <span class="demo-pill">Demo data</span>
        </div>
        <ul class="thinking-list">
          ${entry.steps.map((s, idx) => `
            <li class="thinking-step ${idx < entry.doneCount ? "done" : ""}">${idx < entry.doneCount ? "✓ " : "… "}${esc(s)}</li>
          `).join("")}
        </ul>
        ${entry.ready ? `<div class="ask-reply-body">${esc(entry.body)}</div>` : `<div class="ask-reply-body" style="color:var(--muted)">Working on your workspace summary...</div>`}
      </div>
    `).join("");

    const gridLayoutClass =
      t.layoutMode === "two-col" ? "layout-two-col" :
      t.layoutMode === "board" ? "layout-board" :
      t.layoutMode === "list" ? "layout-list" : "";

    const cardsHtml = visibleItems.length ? visibleItems.map(it => `
      <article class="a2-card ${it.featured ? "featured" : ""}">
        <div class="a2-card-top">
          <span class="a2-type-badge type-${esc(it.type)}">${esc(it.typeLabel)}</span>
          <span class="a2-card-time">${esc(it.time)}</span>
        </div>
        <h3 class="a2-card-title">${esc(it.title)}</h3>
        <p class="a2-card-desc">${esc(it.desc)}</p>
        <div class="a2-card-foot">
          <span>${esc(it.owner)}</span>
          <button class="btn btn-secondary btn-sm" data-action="ask-chip" data-prompt="Summarize ${esc(it.title)}">Open →</button>
        </div>
      </article>
    `).join("") : `
      <div class="empty-state">
        <p>No items in this filter for ${esc(t.name)}.</p>
        <button class="btn btn-secondary btn-sm" data-action="object-filter" data-filter="all">Show all objects</button>
      </div>
    `;

    const greetingParts = t.greeting.split("Jordan");
    const greetingHtml = greetingParts.length > 1
      ? `${esc(greetingParts[0])}<span class="accent-name">Jordan</span>${esc(greetingParts[1])}`
      : esc(t.greeting);

    return `
      <div class="a2ui-canvas">
        <div class="a2-hero-row" style="${t.centeredAsk ? "justify-content:center;text-align:center;" : ""}">
          <div class="a2-greeting">
            <h1>${greetingHtml}</h1>
            <p>${esc(t.subGreeting)} <span class="demo-pill" style="margin-left:6px">Demo data</span></p>
          </div>
          ${!t.centeredAsk ? `
            <div class="workflow-status-bar">
              <span class="wf-count-pill">⇄ ${t.workflowsCount} Active Workflows</span>
              ${!isPreview ? '<button class="btn btn-secondary btn-sm" data-action="go" data-hash="#/gallery">⊞ Switch template</button>' : ""}
            </div>
          ` : ""}
        </div>

        <section class="ask-cricket-box ${t.centeredAsk ? "centered" : ""}" aria-label="Ask Cricket">
          <div class="ask-input-row">
            <textarea id="ask-cricket-input" class="ask-textarea" rows="1"
                      placeholder="Ask Cricket to search chats, summarize files, or draft an update..."
                      data-input="ask-draft">${esc(state.askDraft)}</textarea>
            <button class="btn btn-cta btn-sm" data-action="ask-send">Ask Cricket ↑</button>
          </div>
          <div class="ask-chips">
            ${t.chips.map(c => `<button class="ask-chip" data-action="ask-chip" data-prompt="${esc(c)}">✦ ${esc(c)}</button>`).join("")}
          </div>
          ${askRepliesHtml}
        </section>

        ${coverHtml}
        ${kpiHtml}

        <section class="agents-strip-row" aria-label="Your Agents">
          <div class="agents-strip">
            <span style="font-size:12px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.04em">Your Agents</span>
            ${agentsHtml}
          </div>
          ${t.centeredAsk ? `<span class="wf-count-pill">⇄ ${t.workflowsCount} Active Workflows</span>` : ""}
        </section>

        <section class="a2-filter-row">
          <div class="a2-tabs" role="group" aria-label="Filter Cricket objects">
            ${typeFilters.map(f => `
              <button class="a2-tab ${state.objectFilter === f.id ? "active" : ""}"
                      data-action="object-filter" data-filter="${esc(f.id)}">${esc(f.label)}</button>
            `).join("")}
          </div>
          <span class="demo-pill">${esc(t.name)} · Built v1 A2UI Blocks Only</span>
        </section>

        <section class="a2-objects-grid ${gridLayoutClass}" aria-label="Workspace objects">
          ${cardsHtml}
        </section>
      </div>
    `;
  }

  /* ========================================================================
     VIEW 2: LIVE FULL-PAGE PREVIEW & BOTTOM QUICK-SWITCHER (#/preview/<id>)
     ======================================================================== */
  function renderPreview(el, templateId) {
    const t = getTemplate(templateId);
    const sq = (state.switcherSearch || "").trim().toLowerCase();
    const switcherTemplates = DATA.templates.filter(item => {
      if (!sq) return true;
      return (item.name + " " + item.role + " " + item.pattern + " " + item.subtitle).toLowerCase().includes(sq);
    });

    el.innerHTML = `
      <div class="cricket-shell">
        ${renderCricketRail("gallery")}
        <div class="cricket-workspace has-switcher">
          <header class="workspace-topbar">
            <div class="workspace-topbar-left">
              <button class="btn btn-secondary btn-sm" data-action="go" data-hash="#/gallery">← All templates</button>
              <span class="template-name-badge">${esc(t.name)}</span>
              <span class="v1-pill">v1 Ready · ${esc(t.pattern)}</span>
              <span class="role-pill">${esc(t.role)}</span>
              <span class="wip-pill"><span class="wip-dot"></span>Work in Progress · v3-2</span>
            </div>
            <div class="workspace-topbar-right">
              ${renderThemeToggle()}
              <button class="btn btn-cta" data-action="apply-template" data-id="${esc(t.id)}">Use this template ✓</button>
            </div>
          </header>

          ${renderA2UICanvas(t, true)}

          <div class="preview-switcher-bar" role="region" aria-label="Bottom Template Finder and Quick-Switcher">
            <div class="switcher-head">
              <div class="switcher-head-left">
                <span class="switcher-label">Template Finder · Quick-Switch (${switcherTemplates.length}/${DATA.templates.length})</span>
                <div class="switcher-search">
                  <span aria-hidden="true">⌕</span>
                  <input type="search" placeholder="Filter templates live..." value="${esc(state.switcherSearch)}" data-input="switcher-search" aria-label="Filter quick-switcher templates">
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:10px">
                <span style="font-size:12px;color:var(--muted)">Previewing: <strong style="color:var(--ink)">${esc(t.name)}</strong> (${esc(t.role)})</span>
                <button class="btn btn-cta btn-sm" data-action="apply-template" data-id="${esc(t.id)}">Use this template</button>
              </div>
            </div>
            <div class="switcher-strip">
              ${switcherTemplates.map(item => `
                <button class="switcher-card ${item.id === t.id ? "active" : ""}"
                        data-action="open-preview" data-id="${esc(item.id)}">
                  <span class="switcher-card-title">${esc(item.name)}</span>
                  <span class="switcher-card-role">${esc(item.role)} · ${item.cardTheme === "dark" ? "Dark" : "Light"}</span>
                </button>
              `).join("")}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     VIEW 3: ACTIVE CRICKET HOME (#/home)
     ======================================================================== */
  function renderHome(el) {
    const t = getTemplate(state.activeTemplateId);

    el.innerHTML = `
      <div class="cricket-shell">
        ${renderCricketRail("home")}
        <div class="cricket-workspace">
          <header class="workspace-topbar">
            <div class="workspace-topbar-left">
              <span class="template-name-badge">Cricket Home</span>
              <span class="role-pill">Template: ${esc(t.name)}</span>
              <span class="wip-pill"><span class="wip-dot"></span>Work in Progress · v3-2</span>
              <span class="demo-pill">${esc(DATA.persona.org)}</span>
            </div>
            <div class="workspace-topbar-right">
              ${renderThemeToggle()}
              <button class="btn btn-secondary btn-sm" data-action="go" data-hash="#/gallery">⊞ Switch template</button>
            </div>
          </header>

          ${renderA2UICanvas(t, false)}
        </div>
      </div>
    `;
  }

  /* ========================================================================
     ASK CRICKET TYPING + THINKING CHECKLIST ANIMATION
     ======================================================================== */
  function autoSizeComposer() {
    const ta = document.getElementById("ask-cricket-input");
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 132) + "px";
  }

  function submitAskPrompt(promptText) {
    const clean = (promptText || "").trim();
    if (!clean) return;
    const token = runCounter;
    const reply = pickCannedReply(clean);

    state.askDraft = "";
    const entry = {
      prompt: clean,
      steps: reply.steps,
      doneCount: 0,
      body: reply.body,
      ready: false
    };
    state.askHistory.push(entry);
    saveState();
    renderCurrentRoute(false);

    reply.steps.forEach((_, idx) => {
      schedule(() => {
        entry.doneCount = idx + 1;
        if (idx === reply.steps.length - 1) {
          entry.ready = true;
          saveState();
        }
        renderCurrentRoute(false);
      }, 280 * (idx + 1), token);
    });
  }

  function typeAndSubmitChip(promptText) {
    const token = runCounter;
    const ta = document.getElementById("ask-cricket-input");
    if (!ta) {
      submitAskPrompt(promptText);
      return;
    }
    ta.focus();
    state.askDraft = "";
    ta.value = "";
    autoSizeComposer();

    const speed = window.CRICKET_TYPE_MS || 24;
    let i = 0;
    function nextChar() {
      if (token !== runCounter) return;
      if (i < promptText.length) {
        i += 1;
        state.askDraft = promptText.slice(0, i);
        const curTa = document.getElementById("ask-cricket-input");
        if (curTa) {
          curTa.value = state.askDraft;
          autoSizeComposer();
        }
        schedule(nextChar, speed, token);
      } else {
        schedule(() => submitAskPrompt(promptText), 140, token);
      }
    }
    nextChar();
  }

  /* ========================================================================
     HASH ROUTER
     ======================================================================== */
  function parseRoute() {
    const raw = (window.location.hash || "#/gallery").replace(/^#/, "");
    const [pathPart] = raw.split("?");
    const parts = pathPart.split("/").filter(Boolean);
    const page = parts[0] || "gallery";
    const rest = parts[1] || "";
    return { page, rest };
  }

  function renderCurrentRoute(bumpRun = true) {
    if (bumpRun) {
      runCounter += 1;
      clearAllTimers();
    }
    document.body.setAttribute("data-theme", state.theme);
    const app = document.getElementById("app");
    if (!app) return;

    const { page, rest } = parseRoute();
    if (page === "preview") {
      renderPreview(app, rest || state.activeTemplateId);
    } else if (page === "home") {
      renderHome(app);
    } else {
      renderGallery(app);
    }
    autoSizeComposer();
  }

  /* ========================================================================
     GLOBAL EVENT DELEGATION (data-action / data-input)
     ======================================================================== */
  document.addEventListener("click", (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;
    const action = target.getAttribute("data-action");

    if (action === "go") {
      const hash = target.getAttribute("data-hash");
      if (hash) window.location.hash = hash;
    } else if (action === "toggle-theme") {
      state.theme = state.theme === "dark" ? "light" : "dark";
      saveState();
      renderCurrentRoute(false);
    } else if (action === "set-theme") {
      state.theme = target.getAttribute("data-theme") || "dark";
      saveState();
      renderCurrentRoute(false);
    } else if (action === "filter-role") {
      state.roleFilter = target.getAttribute("data-role") || "all";
      saveState();
      renderCurrentRoute(false);
    } else if (action === "dock-tab") {
      state.dockTab = target.getAttribute("data-tab") || "all";
      saveState();
      renderCurrentRoute(false);
    } else if (action === "dock-chip") {
      state.searchQuery = target.getAttribute("data-query") || "";
      state.roleFilter = "all";
      state.dockTab = "all";
      saveState();
      renderCurrentRoute(false);
    } else if (action === "dock-match") {
      const matches = getFilteredTemplates();
      if (matches.length === 1) {
        window.location.hash = "#/preview/" + matches[0].id;
      } else if (matches.length > 0) {
        showToast("Matched " + matches.length + " templates — click any card to preview.");
      } else {
        showToast("No templates matched that prompt — try clearing filters.");
      }
    } else if (action === "toggle-search") {
      state.searchOpen = !state.searchOpen;
      saveState();
      renderCurrentRoute(false);
    } else if (action === "clear-filters") {
      state.roleFilter = "all";
      state.dockTab = "all";
      state.searchQuery = "";
      saveState();
      renderCurrentRoute(false);
    } else if (action === "open-preview") {
      const id = target.getAttribute("data-id");
      if (id) {
        state.objectFilter = "all";
        window.location.hash = "#/preview/" + id;
      }
    } else if (action === "apply-template" || action === "choose-design") {
      const id = target.getAttribute("data-id");
      if (id) {
        const tpl = getTemplate(id);
        state.activeTemplateId = tpl.id;
        state.objectFilter = "all";
        saveState();
        window.location.hash = "#/home";
        showToast("Applied '" + tpl.name + "' as your Cricket Home!");
      }
    } else if (action === "object-filter") {
      state.objectFilter = target.getAttribute("data-filter") || "all";
      saveState();
      renderCurrentRoute(false);
    } else if (action === "ask-chip") {
      const prompt = target.getAttribute("data-prompt");
      if (prompt) typeAndSubmitChip(prompt);
    } else if (action === "ask-send") {
      const ta = document.getElementById("ask-cricket-input");
      submitAskPrompt(ta ? ta.value : state.askDraft);
    } else if (action === "toast") {
      showToast(target.getAttribute("data-msg") || "Demo action");
    }
  });

  document.addEventListener("input", (e) => {
    const t = e.target;
    if (!t || !t.getAttribute) return;
    const kind = t.getAttribute("data-input");
    if (kind === "gallery-search" || kind === "dock-search") {
      state.searchQuery = t.value;
      saveState();
      // Preserve focus & cursor while updating gallery cards cleanly
      const activeId = t.id;
      const selStart = t.selectionStart;
      renderCurrentRoute(false);
      const nextEl = activeId
        ? document.getElementById(activeId)
        : document.querySelector(`[data-input="${kind}"]`);
      if (nextEl) {
        nextEl.focus();
        try { nextEl.setSelectionRange(selStart, selStart); } catch (_) {}
      }
    } else if (kind === "switcher-search") {
      state.switcherSearch = t.value;
      saveState();
      const selStart = t.selectionStart;
      renderCurrentRoute(false);
      const nextEl = document.querySelector('[data-input="switcher-search"]');
      if (nextEl) {
        nextEl.focus();
        try { nextEl.setSelectionRange(selStart, selStart); } catch (_) {}
      }
    } else if (kind === "ask-draft") {
      state.askDraft = t.value;
      autoSizeComposer();
    }
  });

  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if (!t || !t.getAttribute) return;
    if (t.id === "ask-cricket-input" && e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitAskPrompt(t.value);
    } else if (t.id === "dock-prompt-input" && e.key === "Enter") {
      e.preventDefault();
      const matches = getFilteredTemplates();
      if (matches.length > 0) {
        window.location.hash = "#/preview/" + matches[0].id;
      }
    }
  });

  window.addEventListener("hashchange", () => renderCurrentRoute(true));

  loadState();
  if (!window.location.hash) {
    window.history.replaceState(null, "", window.location.pathname + "#/gallery");
  }
  renderCurrentRoute(true);
})();
