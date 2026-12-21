const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./FatalityPreviewCanvas-1De4eQwW.js","./index-CdmhU4g6.js","./index-w7qE-8pL.css","./GuardianShowcaseCanvas-dYGkfY4f.js"])))=>i.map(i=>d[i]);
import { A as AudioService, N as NavigationService, t, n as normalizePieceStyleId, g as getLocalizedGuardian, a as getCreatureHeroPath, b as getLocalizedModeName, f as formatMatchDuration, S as StorageService, c as getGuardianConfig, P as PIECE_STYLES, d as getPieceStyleMeta, _ as __vitePreload, e as normalizeGuardianId } from "./index-CdmhU4g6.js";
import { H as HapticService } from "./HapticService-CPKpKV-k.js";
import { c as createGuardianShowcaseCanvas } from "./GuardianShowcaseCanvas-dYGkfY4f.js";
const MUSIC_ON_SVG = `
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 18V5l12-2v13"/>
    <circle cx="6" cy="18" r="3"/>
    <circle cx="18" cy="16" r="3"/>
  </svg>
`;
const MUSIC_OFF_SVG = `
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 18V5l12-2v13"/>
    <circle cx="6" cy="18" r="3"/>
    <circle cx="18" cy="16" r="3"/>
    <line x1="3" y1="3" x2="21" y2="21"/>
  </svg>
`;
function createMainMenu() {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o, _p;
  const container = document.createElement("div");
  container.className = "screen-view menu-screen menu-realms-screen active";
  container.id = "screen-main-menu";
  const storage = StorageService.getInstance();
  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();
  const rawSavedName = storage.getPlayerName();
  const playerName = rawSavedName === "Jogador 1" || rawSavedName === "Player 1" ? t("defaultPlayerName") : rawSavedName;
  const stats = storage.getStats();
  let selectedStyle = normalizePieceStyleId(storage.getPieceStyle());
  let selectedMode = "Classic";
  const savedMatch = storage.getSavedMatch();
  const savedHuman = savedMatch ? savedMatch.players.find((p) => p.type === "HUMAN") || savedMatch.players[0] : null;
  const savedHumanGuardian = savedHuman ? getLocalizedGuardian(savedHuman.pieceStyle) : null;
  const savedMatchModalHtml = savedMatch && savedHuman && savedHumanGuardian ? `
    <div class="modal-backdrop open" id="resume-match-modal" role="dialog" aria-modal="true" aria-labelledby="resume-modal-title">
      <div class="modal-card resume-match-card">
        <button type="button" class="resume-close-btn" id="btn-close-resume-modal" aria-label="${t("close")}" title="${t("close")}">×</button>
        <div class="resume-match-header">
          <div class="resume-guardian-avatar">
            <img src="${getCreatureHeroPath(savedHuman.pieceStyle)}" alt="${savedHumanGuardian.name}" />
          </div>
          <div class="resume-match-head-copy">
            <h3 class="modal-title" id="resume-modal-title">${t("resumeTitle")}</h3>
            <span class="resume-mode-tag">${getLocalizedModeName(savedMatch.config.mode)} · ${savedHumanGuardian.name}</span>
          </div>
        </div>
        <p class="modal-desc resume-modal-desc">${t("resumeDesc")}</p>
        <div class="resume-stats-strip tabular-nums">
          <div class="resume-stat-cell">
            <span class="resume-stat-val">${savedMatch.currentTurn}</span>
            <span class="resume-stat-lbl">${t("resumeTurnLabel")}</span>
          </div>
          <div class="resume-stat-cell">
            <span class="resume-stat-val">${formatMatchDuration(savedMatch.elapsedMs)}</span>
            <span class="resume-stat-lbl">${t("resumeTimeLabel")}</span>
          </div>
          <div class="resume-stat-cell">
            <span class="resume-stat-val">${savedHuman.stats.piecesCaptured}</span>
            <span class="resume-stat-lbl">${t("resumeKillsLabel")}</span>
          </div>
          <div class="resume-stat-cell">
            <span class="resume-stat-val">${savedHuman.stats.piecesLost ?? 0}</span>
            <span class="resume-stat-lbl">${t("resumeDeathsLabel")}</span>
          </div>
        </div>
        <div class="modal-actions resume-modal-actions">
          <button type="button" class="btn-primary" id="btn-resume-saved-match">${t("resumeBtn")}</button>
          <button type="button" class="btn-secondary" id="btn-discard-saved-match">${t("resumeDiscardBtn")}</button>
        </div>
      </div>
    </div>
  ` : "";
  const initials = playerName.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("") || "LA";
  const renderGuardianStage = (meta = getPieceStyleMeta(selectedStyle)) => {
    const guardian = getGuardianConfig(meta.id);
    const loc = getLocalizedGuardian(meta.id);
    return `
      <div class="guardian-plaque" style="--guardian-accent: ${guardian.corPrimaria};">
        <span class="guardian-plaque-title">${t("menuGuardianCurrent")} · ${loc.rarity}</span>
      </div>

      <div class="guardian-pedestal-stage" style="--guardian-accent: ${guardian.corPrimaria};">
        <div class="guardian-aura" aria-hidden="true"></div>
        <div class="guardian-canvas-slot" id="guardian-showcase-slot" title="${t("menuTapToAnimate")}"></div>
        <div class="guardian-rune-ring" aria-hidden="true"></div>
      </div>

      <div class="guardian-roster-card" style="--guardian-accent: ${guardian.corPrimaria};">
        <div class="guardian-carousel-row">
          <button class="guardian-arrow-btn" id="btn-guardian-prev" aria-label="${t("menuPrevGuardian")}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>

          <div class="guardian-mini-strip" role="radiogroup" aria-label="${t("menuChooseGuardian")}">
            ${PIECE_STYLES.map((st) => {
      const stLoc = getLocalizedGuardian(st.id);
      return `
                <button
                  type="button"
                  class="guardian-mini-tile ${st.id === selectedStyle ? "active" : ""}"
                  data-guardian-id="${st.id}"
                  title="${stLoc.name} · ${stLoc.fatalityName}"
                >
                  <img src="${getCreatureHeroPath(st.id)}" alt="${stLoc.name}" referrerPolicy="no-referrer" />
                </button>
              `;
    }).join("")}
          </div>

          <button class="guardian-arrow-btn" id="btn-guardian-next" aria-label="${t("menuNextGuardian")}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>
        </div>

        <div class="guardian-caption-box">
          <h3 class="guardian-active-name" id="menu-guardian-name">${loc.name}</h3>
          <p class="guardian-active-sub" id="menu-guardian-sub">${loc.subtitle} · Fatality: <strong>${loc.fatalityName}</strong></p>
          <button type="button" class="guardian-preview-btn" id="btn-preview-fatality">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
            <span>${t("menuPreviewFatality")}</span>
          </button>
        </div>
      </div>
    `;
  };
  const musicMuted = audio.isMusicMuted();
  const menuModes = [
    { id: "Classic", title: t("modeClassicTitle"), mark: "✦", accent: "#f5c451" },
    { id: "Quick", title: t("modeQuickTitle"), mark: "➤", accent: "#49d6ba" },
    { id: "Power", title: t("modePowerTitle"), mark: "✧", accent: "#c18cff" }
  ];
  container.innerHTML = `
    <div class="realms-menu-shell">
      <header class="realms-menu-topbar">
        <button class="realms-profile-plate" id="user-badge" aria-label="${t("menuProfileAria")}">
          <div class="avatar-circle">${initials}</div>
          <div class="user-info">
            <span class="user-name">${playerName}</span>
            <span class="user-level tabular-nums">${stats.gamesWon} ${t("winsShort")} · ${stats.gamesPlayed} ${t("matchesShort")}</span>
          </div>
        </button>

        <div class="realms-topbar-actions">
          <button
            class="btn-icon ${musicMuted ? "" : "is-music-on"}"
            id="btn-toggle-music-menu"
            aria-label="${musicMuted ? t("menuMusicOffAria") : t("menuMusicOnAria")}"
            title="${t("menuMusicTitle")}"
          >
            ${musicMuted ? MUSIC_OFF_SVG : MUSIC_ON_SVG}
          </button>
          <button class="btn-icon" id="nav-profile" aria-label="${t("menuProfileAria")}">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="8" r="5"/>
              <path d="M20 21a8 8 0 0 0-16 0"/>
            </svg>
          </button>
          <button class="btn-icon" id="btn-quick-settings" aria-label="${t("menuSettingsAria")}">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
          </button>
          <button class="btn-icon menu-help-trigger" id="btn-menu-help" aria-label="${t("menuHelpAria")}" title="${t("menuHelpAria")}">?</button>
        </div>
      </header>

      <div class="realms-mobile-brand" aria-hidden="true">
        <span class="realms-mobile-title">LUDO</span>
        <span class="realms-mobile-sub">EXOTIC REALMS</span>
      </div>

      <div class="realms-menu-stage">
        <aside class="realms-nav-panel">
          <div class="realms-crest-lockup">
            <svg class="realms-crest-wings" viewBox="0 0 180 42" fill="none" aria-hidden="true">
              <path d="M90 6L98 18L90 32L82 18L90 6Z" fill="#c084fc" stroke="#fde68a" stroke-width="1.6"/>
              <path d="M74 18C52 12 30 6 10 10C24 18 36 22 52 24C36 25 22 24 12 28C30 31 54 29 74 24" stroke="#eab308" stroke-width="2" stroke-linecap="round"/>
              <path d="M106 18C128 12 150 6 170 10C156 18 144 22 128 24C144 25 158 24 168 28C150 31 126 29 106 24" stroke="#eab308" stroke-width="2" stroke-linecap="round"/>
            </svg>
            <h1 class="realms-main-title">Ludo</h1>
            <p class="realms-sub-title">Exotic Realms</p>
            <span class="realms-tagline">${t("menuTagline")}</span>
          </div>

          <section class="realms-mode-picker" aria-label="${t("modesTitle")}">
            <h2 class="realms-mode-picker-title">${t("modesTitle")}</h2>
            <div class="realms-mode-options" role="group" aria-label="${t("modesTitle")}">
              ${menuModes.map((mode) => `
                <button type="button" class="realms-mode-option ${mode.id === selectedMode ? "selected" : ""} ${mode.id === "Power" ? "is-featured" : ""}"
                  style="--mode-accent: ${mode.accent};"
                  data-mode-id="${mode.id}" aria-pressed="${mode.id === selectedMode}">
                  <span class="realms-mode-mark" aria-hidden="true">${mode.mark}</span>
                  <span>${mode.title}</span>
                  ${mode.id === "Power" ? `<span class="realms-mode-featured-badge">${t("modeFeaturedBadge")}</span>` : ""}
                </button>
              `).join("")}
            </div>
          </section>

          <div class="realms-nav-buttons">
            <button class="btn-primary realms-play-cta" id="btn-play" aria-label="${t("menuPlay")}">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
              <span>${t("menuPlay")}</span>
              <span class="realms-play-mode-label">${getLocalizedModeName(selectedMode)}</span>
            </button>

            <button class="realms-rail-btn" id="btn-modes" aria-label="${t("menuModes")}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect width="7" height="7" x="3" y="3" rx="1"/>
                <rect width="7" height="7" x="14" y="3" rx="1"/>
                <rect width="7" height="7" x="14" y="14" rx="1"/>
                <rect width="7" height="7" x="3" y="14" rx="1"/>
              </svg>
              <span>${t("menuModes")}</span>
            </button>

            ${savedMatch ? `<button class="resume-saved-shortcut" id="btn-open-resume" type="button">↻ <span>${t("resumeReopenBtn")}</span></button>` : ""}

            <button class="realms-rail-btn" id="btn-classic-quick" aria-label="${t("menuGuardians")}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
              <span>${t("menuGuardians")}</span>
            </button>

            <button class="realms-rail-btn" id="btn-menu-profile" aria-label="${t("menuProfile")}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/>
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
                <path d="M4 22h16"/>
                <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
                <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
              </svg>
              <span>${t("menuProfile")}</span>
            </button>

            <button class="realms-rail-btn" id="nav-settings" aria-label="${t("menuSettingsAria")}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="4" y1="21" x2="4" y2="14"/>
                <line x1="4" y1="10" x2="4" y2="3"/>
                <line x1="12" y1="21" x2="12" y2="12"/>
                <line x1="12" y1="8" x2="12" y2="3"/>
                <line x1="20" y1="21" x2="20" y2="16"/>
                <line x1="20" y1="12" x2="20" y2="3"/>
                <line x1="1" y1="14" x2="7" y2="14"/>
                <line x1="9" y1="8" x2="15" y2="8"/>
                <line x1="17" y1="16" x2="23" y2="16"/>
              </svg>
              <span>${t("menuSettings")}</span>
            </button>
          </div>
        </aside>

        <section class="realms-guardian-showcase" id="guardian-showcase-mount">
          ${renderGuardianStage()}
        </section>
      </div>
    </div>

    <div class="modal-backdrop" id="menu-help-modal" role="dialog" aria-modal="true" aria-labelledby="menu-help-title">
      <div class="modal-card menu-help-card">
        <span class="fatality-banner-tag">LUDO ARENA</span>
        <h3 class="modal-title" id="menu-help-title">${t("menuHelpTitle")}</h3>
        <div class="menu-help-list">
          <p>${t("menuHelpClassic")}</p>
          <p>${t("menuHelpQuick")}</p>
          <p>${t("menuHelpPower")}</p>
          <p>${t("menuHelpDice")}</p>
          <p>${t("menuHelpKills")}</p>
          <p>${t("menuHelpSafety")}</p>
        </div>
        <div class="modal-actions"><button type="button" class="btn-primary" id="btn-close-menu-help">${t("close")}</button></div>
      </div>
    </div>

    <div class="modal-backdrop" id="fatality-preview-modal">
      <div class="modal-card fatality-preview-card" id="fatality-preview-card">
        <span class="fatality-banner-tag">${t("fatalityRevealTitle")}</span>
        <h3 class="modal-title" id="preview-guardian-title"></h3>
        <p class="fatality-preview-move" id="preview-fatality-name"></p>
        <div class="fatality-preview-stage" id="fatality-preview-stage"></div>
        <span class="fatality-preview-step" id="preview-fatality-step"></span>
        <p class="modal-desc" id="preview-fatality-desc"></p>
        <div class="modal-actions">
          <button type="button" class="btn-primary" id="btn-replay-fatality-preview">${t("menuReplayFatality")}</button>
          <button type="button" class="btn-secondary" id="btn-close-fatality-preview">${t("close")}</button>
        </div>
      </div>
    </div>
    ${savedMatchModalHtml}
  `;
  const showcaseMount = container.querySelector("#guardian-showcase-mount");
  const musicBtn = container.querySelector("#btn-toggle-music-menu");
  const previewModal = container.querySelector("#fatality-preview-modal");
  const menuHelpModal = container.querySelector("#menu-help-modal");
  (_a = container.querySelector("#btn-menu-help")) == null ? void 0 : _a.addEventListener("click", () => {
    audio.playSfx("button");
    menuHelpModal == null ? void 0 : menuHelpModal.classList.add("open");
  });
  (_b = container.querySelector("#btn-close-menu-help")) == null ? void 0 : _b.addEventListener("click", () => {
    audio.playSfx("button");
    menuHelpModal == null ? void 0 : menuHelpModal.classList.remove("open");
  });
  const previewCard = container.querySelector("#fatality-preview-card");
  const previewTitle = container.querySelector("#preview-guardian-title");
  const previewMove = container.querySelector("#preview-fatality-name");
  const previewStage = container.querySelector("#fatality-preview-stage");
  const previewStep = container.querySelector("#preview-fatality-step");
  const previewDesc = container.querySelector("#preview-fatality-desc");
  let showcaseController = null;
  const mountShowcaseCanvas = () => {
    const slot = showcaseMount.querySelector("#guardian-showcase-slot");
    if (!slot) return;
    if (!showcaseController) {
      showcaseController = createGuardianShowcaseCanvas(selectedStyle);
    } else {
      showcaseController.setGuardian(selectedStyle);
    }
    slot.innerHTML = "";
    slot.appendChild(showcaseController.canvas);
  };
  let fatalityPreviewPlayer = null;
  const playFatalityPreview = async () => {
    const guardian = getGuardianConfig(selectedStyle);
    const loc = getLocalizedGuardian(selectedStyle);
    previewCard == null ? void 0 : previewCard.style.setProperty("--guardian-accent", guardian.corPrimaria);
    if (previewTitle) previewTitle.textContent = `${loc.name} · ${loc.rarity}`;
    if (previewMove) previewMove.textContent = loc.fatalityName;
    if (previewDesc) previewDesc.textContent = loc.fatalityDesc;
    showcaseController == null ? void 0 : showcaseController.setPaused(true);
    audio.playSfx(guardian.sfxKey);
    haptic.medium();
    if (!fatalityPreviewPlayer) {
      const { createFatalityPreviewCanvas } = await __vitePreload(async () => {
        const { createFatalityPreviewCanvas: createFatalityPreviewCanvas2 } = await import("./FatalityPreviewCanvas-1De4eQwW.js").then((n) => n.a);
        return { createFatalityPreviewCanvas: createFatalityPreviewCanvas2 };
      }, true ? __vite__mapDeps([0,1,2,3]) : void 0, import.meta.url);
      if (!container.isConnected || !previewStage) return;
      fatalityPreviewPlayer = createFatalityPreviewCanvas((label) => {
        if (previewStep) previewStep.textContent = label;
      });
      previewStage.appendChild(fatalityPreviewPlayer.canvas);
    }
    fatalityPreviewPlayer.play(selectedStyle);
  };
  (_c = container.querySelector("#btn-replay-fatality-preview")) == null ? void 0 : _c.addEventListener("click", () => {
    void playFatalityPreview();
  });
  (_d = container.querySelector("#btn-close-fatality-preview")) == null ? void 0 : _d.addEventListener("click", () => {
    audio.playSfx("button");
    fatalityPreviewPlayer == null ? void 0 : fatalityPreviewPlayer.stop();
    showcaseController == null ? void 0 : showcaseController.setPaused(false);
    previewModal == null ? void 0 : previewModal.classList.remove("open");
  });
  musicBtn == null ? void 0 : musicBtn.addEventListener("click", () => {
    haptic.light();
    const isNowPlaying = audio.toggleMusic();
    musicBtn.innerHTML = isNowPlaying ? MUSIC_ON_SVG : MUSIC_OFF_SVG;
    musicBtn.classList.toggle("is-music-on", isNowPlaying);
    musicBtn.setAttribute("aria-label", isNowPlaying ? t("menuMusicOnAria") : t("menuMusicOffAria"));
    if (isNowPlaying) audio.playSfx("button");
  });
  const updateSelectedGuardian = (newId) => {
    selectedStyle = normalizePieceStyleId(newId);
    storage.savePieceStyle(selectedStyle);
    if (showcaseMount) {
      showcaseMount.innerHTML = renderGuardianStage(getPieceStyleMeta(selectedStyle));
      bindGuardianListeners();
      mountShowcaseCanvas();
    }
  };
  const bindGuardianListeners = () => {
    var _a2, _b2, _c2;
    showcaseMount.querySelectorAll(".guardian-mini-tile").forEach((btn) => {
      btn.addEventListener("click", () => {
        const gid = btn.getAttribute("data-guardian-id");
        audio.playSfx("button");
        haptic.light();
        updateSelectedGuardian(gid);
      });
    });
    (_a2 = showcaseMount.querySelector("#btn-guardian-prev")) == null ? void 0 : _a2.addEventListener("click", () => {
      const idx = PIECE_STYLES.findIndex((s) => s.id === selectedStyle);
      const prev = PIECE_STYLES[(idx - 1 + PIECE_STYLES.length) % PIECE_STYLES.length];
      audio.playSfx("button");
      haptic.light();
      updateSelectedGuardian(prev.id);
    });
    (_b2 = showcaseMount.querySelector("#btn-guardian-next")) == null ? void 0 : _b2.addEventListener("click", () => {
      const idx = PIECE_STYLES.findIndex((s) => s.id === selectedStyle);
      const next = PIECE_STYLES[(idx + 1) % PIECE_STYLES.length];
      audio.playSfx("button");
      haptic.light();
      updateSelectedGuardian(next.id);
    });
    (_c2 = showcaseMount.querySelector("#btn-preview-fatality")) == null ? void 0 : _c2.addEventListener("click", () => {
      previewModal == null ? void 0 : previewModal.classList.add("open");
      void playFatalityPreview();
    });
  };
  bindGuardianListeners();
  mountShowcaseCanvas();
  const scheduleIdle = typeof window !== "undefined" && "requestIdleCallback" in window ? (cb) => window.requestIdleCallback(cb, { timeout: 1400 }) : (cb) => window.setTimeout(cb, 900);
  scheduleIdle(() => {
    if (!container.isConnected) return;
    const gid = normalizeGuardianId(selectedStyle);
    void __vitePreload(() => import("./FatalityPreviewCanvas-1De4eQwW.js").then((n) => n.a), true ? __vite__mapDeps([0,1,2,3]) : void 0, import.meta.url).then((mod) => mod.preloadFatalityAssets(selectedStyle, [gid])).catch(() => void 0);
  });
  const resumeModal = container.querySelector("#resume-match-modal");
  if (resumeModal && savedMatch) {
    const closeResumeModal = () => resumeModal.classList.remove("open");
    (_e = container.querySelector("#btn-close-resume-modal")) == null ? void 0 : _e.addEventListener("click", () => {
      audio.playSfx("button");
      haptic.light();
      closeResumeModal();
    });
    (_f = container.querySelector("#btn-open-resume")) == null ? void 0 : _f.addEventListener("click", () => {
      audio.playSfx("button");
      haptic.light();
      resumeModal.classList.add("open");
    });
    resumeModal.addEventListener("click", (event) => {
      if (event.target === resumeModal) closeResumeModal();
    });
    (_g = container.querySelector("#btn-resume-saved-match")) == null ? void 0 : _g.addEventListener("click", () => {
      audio.playSfx("button");
      haptic.medium();
      resumeModal.classList.remove("open");
      nav.navigate("GAME", { resumeSnapshot: savedMatch });
    });
    (_h = container.querySelector("#btn-discard-saved-match")) == null ? void 0 : _h.addEventListener("click", () => {
      audio.playSfx("button");
      haptic.light();
      storage.clearSavedMatch();
      resumeModal.classList.remove("open");
      window.setTimeout(() => resumeModal.remove(), 220);
    });
  }
  container.querySelectorAll(".realms-mode-option").forEach((button) => {
    button.addEventListener("click", () => {
      var _a2;
      selectedMode = button.dataset.modeId;
      container.querySelectorAll(".realms-mode-option").forEach((option) => {
        const isSelected = option === button;
        option.classList.toggle("selected", isSelected);
        option.setAttribute("aria-pressed", String(isSelected));
      });
      const playModeLabel = container.querySelector(".realms-play-mode-label");
      if (playModeLabel) playModeLabel.textContent = getLocalizedModeName(selectedMode);
      (_a2 = container.querySelector("#btn-play")) == null ? void 0 : _a2.setAttribute("aria-label", `${t("menuPlay")} · ${getLocalizedModeName(selectedMode)}`);
      audio.playSfx("button");
      haptic.light();
    });
  });
  (_i = container.querySelector("#btn-play")) == null ? void 0 : _i.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.medium();
    nav.navigate("PLAYER_SETUP", { mode: selectedMode });
  });
  (_j = container.querySelector("#btn-classic-quick")) == null ? void 0 : _j.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
    nav.navigate("PLAYER_SETUP", { mode: "Classic" });
  });
  (_k = container.querySelector("#btn-modes")) == null ? void 0 : _k.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
    nav.navigate("MODE_SELECT");
  });
  (_l = container.querySelector("#user-badge")) == null ? void 0 : _l.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
    nav.navigate("PROFILE");
  });
  (_m = container.querySelector("#nav-profile")) == null ? void 0 : _m.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
    nav.navigate("PROFILE");
  });
  (_n = container.querySelector("#btn-menu-profile")) == null ? void 0 : _n.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
    nav.navigate("PROFILE");
  });
  (_o = container.querySelector("#btn-quick-settings")) == null ? void 0 : _o.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
    nav.navigate("SETTINGS");
  });
  (_p = container.querySelector("#nav-settings")) == null ? void 0 : _p.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
    nav.navigate("SETTINGS");
  });
  return container;
}
export {
  createMainMenu
};
