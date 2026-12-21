import{t as e,A as v,N as b}from"./index-DRkTan1V.js";import{H as a}from"./HapticService-D9LgbBet.js";function h(n){const{mode:t,isSelected:c,onSelect:r}=n,o=document.createElement("div");o.className=`mode-card ${c?"selected":""} ${t.enabled?"":"disabled"}`,o.id=`mode-card-${t.id.toLowerCase()}`,o.setAttribute("role","button"),o.setAttribute("tabindex",t.enabled?"0":"-1"),o.setAttribute("aria-label",`${t.title} - ${t.description}`),o.style.setProperty("--mode-accent",t.accentColor);const d=t.enabled?`<span class="mode-status-text active">${t.tag||e("modeQuickTag")}</span>`:`<span class="mode-status-text">${t.tag||e("modePowerTag")}</span>`;if(o.innerHTML=`
    <div class="mode-card-header">
      <div class="mode-card-icon">
        ${t.iconSvg}
      </div>
      ${d}
    </div>
    <div class="mode-card-content">
      <h3 class="mode-card-title">${t.title}</h3>
      <p class="mode-card-subtitle">${t.subtitle}</p>
      <p class="mode-card-desc">${t.description}</p>
    </div>
  `,t.enabled){const i=()=>{v.getInstance().playSfx("button"),a.getInstance().light(),r(t.id)};o.addEventListener("click",i),o.addEventListener("keydown",s=>{(s.key==="Enter"||s.key===" ")&&(s.preventDefault(),i())})}else o.addEventListener("click",()=>{a.getInstance().light();const i=document.createElement("div");i.className="quick-toast",i.textContent=e("modeSoonToast",{mode:t.title}),document.body.appendChild(i),setTimeout(()=>i.remove(),2200)});return o}function f(){var l,u;const n=document.createElement("div");n.className="screen-view mode-select-screen active",n.id="screen-mode-select";const t=[{id:"Classic",title:e("modeClassicTitle"),subtitle:e("modeClassicSub"),description:e("modeClassicDesc"),enabled:!0,tag:e("modeClassicTag"),accentColor:"#d4af37",iconSvg:`
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect width="18" height="18" x="3" y="3" rx="4"/>
          <circle cx="8" cy="8" r="1.5" fill="currentColor"/>
          <circle cx="16" cy="16" r="1.5" fill="currentColor"/>
          <circle cx="12" cy="12" r="1.5" fill="currentColor"/>
        </svg>
      `},{id:"Quick",title:e("modeQuickTitle"),subtitle:e("modeQuickSub"),description:e("modeQuickDesc"),enabled:!0,tag:e("modeQuickTag"),accentColor:"#22c55e",iconSvg:`
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
        </svg>
      `},{id:"Power",title:e("modePowerTitle"),subtitle:e("modePowerSub"),description:e("modePowerDesc"),enabled:!0,tag:e("modePowerTag"),accentColor:"#a855f7",iconSvg:`
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/>
        </svg>
      `}];let c="Classic";n.innerHTML=`
    <header class="screen-top-nav">
      <button class="btn-icon" id="btn-mode-back" aria-label="${e("back")}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <div class="screen-title-group">
        <h2 class="screen-title">${e("modesTitle")}</h2>
        <span class="screen-subtitle">${e("modesSubtitle")}</span>
      </div>
      <div style="width: 44px;"></div>
    </header>

    <main class="modes-scroll-container" id="modes-list"></main>

    <footer class="mode-select-footer">
      <button class="btn-primary" id="btn-continue-mode" aria-label="${e("continue")}">
        <span>${e("continue")}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6"/>
        </svg>
      </button>
    </footer>
  `;const r=v.getInstance(),o=a.getInstance(),d=b.getInstance(),i=n.querySelector("#modes-list"),s=()=>{i.innerHTML="",t.forEach(m=>{const g=h({mode:m,isSelected:m.id===c,onSelect:p=>{c=p,s()}});i.appendChild(g)})};return s(),(l=n.querySelector("#btn-mode-back"))==null||l.addEventListener("click",()=>{r.playSfx("button"),o.light(),d.goBack()}),(u=n.querySelector("#btn-continue-mode"))==null||u.addEventListener("click",()=>{r.playSfx("button"),o.medium(),d.navigate("PLAYER_SETUP",{mode:c})}),n}export{f as createModeSelect};
