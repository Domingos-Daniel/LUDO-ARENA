import { t, A as AudioService, N as NavigationService } from "./index-CdmhU4g6.js";
import { H as HapticService } from "./HapticService-CPKpKV-k.js";
function createGameModeCard(options) {
  const { mode, isSelected, onSelect } = options;
  const card = document.createElement("div");
  card.className = `mode-card ${isSelected ? "selected" : ""} ${!mode.enabled ? "disabled" : ""}`;
  card.id = `mode-card-${mode.id.toLowerCase()}`;
  card.setAttribute("role", "button");
  card.setAttribute("tabindex", mode.enabled ? "0" : "-1");
  card.setAttribute("aria-label", `${mode.title} - ${mode.description}`);
  card.style.setProperty("--mode-accent", mode.accentColor);
  const statusText = mode.enabled ? `<span class="mode-status-text active">${mode.tag || t("modeQuickTag")}</span>` : `<span class="mode-status-text">${mode.tag || t("modePowerTag")}</span>`;
  card.innerHTML = `
    <div class="mode-card-header">
      <div class="mode-card-icon">
        ${mode.iconSvg}
      </div>
      ${statusText}
    </div>
    <div class="mode-card-content">
      <h3 class="mode-card-title">${mode.title}</h3>
      <p class="mode-card-subtitle">${mode.subtitle}</p>
      <p class="mode-card-desc">${mode.description}</p>
    </div>
  `;
  if (mode.enabled) {
    const handleTrigger = () => {
      AudioService.getInstance().playSfx("button");
      HapticService.getInstance().light();
      onSelect(mode.id);
    };
    card.addEventListener("click", handleTrigger);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleTrigger();
      }
    });
  } else {
    card.addEventListener("click", () => {
      HapticService.getInstance().light();
      const toast = document.createElement("div");
      toast.className = "quick-toast";
      toast.textContent = t("modeSoonToast", { mode: mode.title });
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 2200);
    });
  }
  return card;
}
function createModeSelect() {
  var _a, _b;
  const container = document.createElement("div");
  container.className = "screen-view mode-select-screen active";
  container.id = "screen-mode-select";
  const gameModes = [
    {
      id: "Classic",
      title: t("modeClassicTitle"),
      subtitle: t("modeClassicSub"),
      description: t("modeClassicDesc"),
      enabled: true,
      tag: t("modeClassicTag"),
      accentColor: "#d4af37",
      iconSvg: `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect width="18" height="18" x="3" y="3" rx="4"/>
          <circle cx="8" cy="8" r="1.5" fill="currentColor"/>
          <circle cx="16" cy="16" r="1.5" fill="currentColor"/>
          <circle cx="12" cy="12" r="1.5" fill="currentColor"/>
        </svg>
      `
    },
    {
      id: "Quick",
      title: t("modeQuickTitle"),
      subtitle: t("modeQuickSub"),
      description: t("modeQuickDesc"),
      enabled: true,
      tag: t("modeQuickTag"),
      accentColor: "#22c55e",
      iconSvg: `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
        </svg>
      `
    },
    {
      id: "Power",
      title: t("modePowerTitle"),
      subtitle: t("modePowerSub"),
      description: t("modePowerDesc"),
      enabled: true,
      tag: t("modePowerTag"),
      accentColor: "#a855f7",
      iconSvg: `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/>
        </svg>
      `
    }
  ];
  let selectedModeId = "Classic";
  container.innerHTML = `
    <header class="screen-top-nav">
      <button class="btn-icon" id="btn-mode-back" aria-label="${t("back")}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <div class="screen-title-group">
        <h2 class="screen-title">${t("modesTitle")}</h2>
        <span class="screen-subtitle">${t("modesSubtitle")}</span>
      </div>
      <div style="width: 44px;"></div>
    </header>

    <main class="modes-scroll-container" id="modes-list"></main>

    <footer class="mode-select-footer">
      <button class="btn-primary" id="btn-continue-mode" aria-label="${t("continue")}">
        <span>${t("continue")}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6"/>
        </svg>
      </button>
    </footer>
  `;
  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();
  const modesList = container.querySelector("#modes-list");
  const renderCards = () => {
    modesList.innerHTML = "";
    gameModes.forEach((mode) => {
      const card = createGameModeCard({
        mode,
        isSelected: mode.id === selectedModeId,
        onSelect: (id) => {
          selectedModeId = id;
          renderCards();
        }
      });
      modesList.appendChild(card);
    });
  };
  renderCards();
  (_a = container.querySelector("#btn-mode-back")) == null ? void 0 : _a.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.light();
    nav.goBack();
  });
  (_b = container.querySelector("#btn-continue-mode")) == null ? void 0 : _b.addEventListener("click", () => {
    audio.playSfx("button");
    haptic.medium();
    nav.navigate("PLAYER_SETUP", { mode: selectedModeId });
  });
  return container;
}
export {
  createModeSelect
};
