import { G as GUARDIANS_MANIFEST, C as getAtlasJsonPath, e as normalizeGuardianId, Y as GUARDIAN_IDS } from "./index-CdmhU4g6.js";
const assetCache = /* @__PURE__ */ new Map();
const resolvedAssets = /* @__PURE__ */ new Map();
function getGuardianShowcaseImagePath(id) {
  return `./assets/sprites/showcase/${id}.webp`;
}
function loadAndDecodeImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.crossOrigin = "anonymous";
    const finalize = () => {
      if (img.naturalWidth > 0 && typeof img.decode === "function") {
        img.decode().then(
          () => resolve(img),
          () => resolve(img)
        );
      } else {
        resolve(img);
      }
    };
    img.onload = finalize;
    img.onerror = () => resolve(img);
    img.src = src;
    if (img.complete && img.naturalWidth > 0) {
      finalize();
    }
  });
}
async function loadAtlasFrames(jsonUrl) {
  try {
    const res = await fetch(jsonUrl);
    if (!res.ok) return {};
    const data = await res.json();
    const out = {};
    if (data.frames) {
      for (const [k, v] of Object.entries(data.frames)) {
        if (v && v.frame) out[k] = v.frame;
      }
    }
    return out;
  } catch {
    return {};
  }
}
function loadGuardianRenderAssets(guardianId) {
  const existing = assetCache.get(guardianId);
  if (existing) return existing;
  const manifest = GUARDIANS_MANIFEST[guardianId];
  const promise = Promise.all([
    loadAndDecodeImage(getGuardianShowcaseImagePath(guardianId)),
    loadAndDecodeImage(manifest.assets.baseAtlas),
    loadAtlasFrames(getAtlasJsonPath(manifest.assets.baseAtlas))
  ]).then(([showcaseImg, baseImg, baseFrames]) => {
    const bundle = {
      showcaseImg,
      heroImg: showcaseImg,
      baseImg,
      baseFrames
    };
    if (showcaseImg.naturalWidth > 0) {
      resolvedAssets.set(guardianId, bundle);
    }
    return bundle;
  });
  assetCache.set(guardianId, promise);
  return promise;
}
function preloadAllGuardianRenderAssets(priorityId) {
  const ordered = priorityId ? [priorityId, ...GUARDIAN_IDS.filter((id) => id !== priorityId)] : GUARDIAN_IDS;
  ordered.forEach((gid, idx) => {
    if (idx === 0) {
      void loadGuardianRenderAssets(gid);
    } else if (typeof window !== "undefined") {
      window.setTimeout(() => {
        void loadGuardianRenderAssets(gid);
      }, idx * 50);
    }
  });
}
function createGuardianShowcaseCanvas(initialIdOrStyle) {
  const canvas = document.createElement("canvas");
  canvas.className = "guardian-showcase-canvas";
  canvas.setAttribute("aria-label", "Animação em tempo real do Guardião");
  let guardianId = normalizeGuardianId(initialIdOrStyle);
  let assets = resolvedAssets.get(guardianId) ?? null;
  let rafId = 0;
  let paused = false;
  let destroyed = false;
  let lastTime = performance.now();
  let startTime = lastTime;
  let burstStartTime = -10;
  let enterTime = lastTime;
  const particles = [];
  const gleamCanvas = document.createElement("canvas");
  gleamCanvas.width = 512;
  gleamCanvas.height = 512;
  canvas.dataset.guardian = guardianId;
  canvas.dataset.pose = "idle";
  canvas.dataset.ready = assets ? "true" : "false";
  const loadCurrent = () => {
    const target = guardianId;
    const cached = resolvedAssets.get(target);
    if (cached) {
      assets = cached;
      enterTime = performance.now();
      canvas.dataset.ready = "true";
      preloadAllGuardianRenderAssets(target);
      return;
    }
    assets = null;
    canvas.dataset.ready = "false";
    loadGuardianRenderAssets(target).then((loaded) => {
      if (destroyed || target !== guardianId) return;
      assets = loaded;
      enterTime = performance.now();
      canvas.dataset.ready = "true";
      preloadAllGuardianRenderAssets(target);
    });
  };
  loadCurrent();
  const spawnElementalParticle = (w, h, burst = false) => {
    const manifest = GUARDIANS_MANIFEST[guardianId];
    const cx = w * 0.5;
    const cy = h * 0.52;
    const palette = [manifest.colors.vfx, manifest.colors.secondary, manifest.colors.primary, "#fef3c7"];
    const color = palette[Math.floor(Math.random() * palette.length)];
    const angle = Math.random() * Math.PI * 2;
    const speed = burst ? 65 + Math.random() * 125 : 10 + Math.random() * 22;
    let kind = "orb";
    if (guardianId === "astral-golem") kind = "shard";
    else if (guardianId === "chrono-scarab" || guardianId === "shadow-oni" || guardianId === "solar-phoenix") {
      kind = Math.random() < 0.55 ? "spark" : "orb";
    }
    particles.push({
      x: cx + (Math.random() - 0.5) * (burst ? 24 : w * 0.56),
      y: cy + (Math.random() - 0.5) * (burst ? 24 : h * 0.48),
      vx: burst ? Math.cos(angle) * speed : (Math.random() - 0.5) * 14,
      vy: burst ? Math.sin(angle) * speed - 16 : -14 - Math.random() * 28,
      size: burst ? 2.4 + Math.random() * 4.2 : 1.5 + Math.random() * 2.6,
      alpha: burst ? 0.95 : 0.7,
      life: 0,
      maxLife: burst ? 0.48 + Math.random() * 0.36 : 1.3 + Math.random() * 1.1,
      color,
      kind,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 5
    });
  };
  const triggerFlourish = () => {
    if (!assets) return;
    burstStartTime = (performance.now() - startTime) / 1e3;
    const w = canvas.clientWidth || 240;
    const h = canvas.clientHeight || 210;
    for (let i = 0; i < 18; i++) {
      spawnElementalParticle(w, h, true);
    }
  };
  canvas.addEventListener("click", () => {
    triggerFlourish();
  });
  const drawSignatureAura = (ctx, cx, footY, cssW, cssH, elapsed, energy) => {
    const manifest = GUARDIANS_MANIFEST[guardianId];
    const centerY = footY - cssH * 0.42;
    const backGrad = ctx.createRadialGradient(cx, centerY, 6, cx, centerY, cssH * (0.44 + energy * 0.08));
    backGrad.addColorStop(0, `${manifest.colors.vfx}${energy > 0.15 ? "58" : "32"}`);
    backGrad.addColorStop(0.5, `${manifest.colors.primary}${energy > 0.15 ? "30" : "1c"}`);
    backGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = backGrad;
    ctx.beginPath();
    ctx.arc(cx, centerY, cssH * (0.44 + energy * 0.08), 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(cx, footY + 1);
    ctx.scale(1, 0.27);
    ctx.rotate(elapsed * 0.42);
    ctx.strokeStyle = `${manifest.colors.vfx}88`;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, cssW * 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-elapsed * 0.88);
    ctx.strokeStyle = `${manifest.colors.secondary}66`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, cssW * 0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    if (guardianId === "chrono-scarab") {
      ctx.translate(cx, centerY);
      ctx.rotate(elapsed * 0.55);
      ctx.strokeStyle = "rgba(250, 204, 21, 0.42)";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, cssH * 0.37, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(-elapsed * 1.15);
      ctx.strokeStyle = "rgba(99, 179, 237, 0.4)";
      ctx.lineWidth = 1.3;
      ctx.setLineDash([3, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, cssH * 0.29, 0, Math.PI * 2);
      ctx.stroke();
    } else if (guardianId === "void-leviathan") {
      for (let i = 0; i < 2; i++) {
        const phase = (elapsed * 0.65 + i * 0.5) % 1;
        const r = cssW * (0.18 + phase * 0.22);
        ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - phase) * 0.48})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, footY, r, r * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (guardianId === "solar-phoenix") {
      ctx.translate(cx, centerY - cssH * 0.06);
      ctx.rotate(elapsed * 0.22);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI * 2 / 12;
        ctx.fillStyle = `rgba(253, 224, 71, ${0.075 + energy * 0.06})`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, cssH * 0.46, a - 0.06, a + 0.06);
        ctx.closePath();
        ctx.fill();
      }
    } else if (guardianId === "shadow-oni") {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.2);
      ctx.translate(cx, centerY);
      ctx.rotate(-elapsed * 0.35);
      ctx.strokeStyle = `rgba(192, 132, 252, ${0.24 + pulse * 0.16 + energy * 0.25})`;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, cssH * 0.36, 0, Math.PI * 2);
      ctx.stroke();
    } else if (guardianId === "astral-golem") {
      for (let i = 0; i < 4; i++) {
        const a = elapsed * 1.25 + i * Math.PI / 2;
        const ox = cx + Math.cos(a) * (cssW * 0.31);
        const oy = centerY + Math.sin(a) * (cssH * 0.11);
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(elapsed * 2.2 + i);
        ctx.fillStyle = Math.sin(a) > 0 ? "#e9d5ff" : "#a855f7";
        ctx.beginPath();
        ctx.moveTo(0, -5.5);
        ctx.lineTo(4.2, 0);
        ctx.lineTo(0, 5.5);
        ctx.lineTo(-4.2, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (guardianId === "venomous-wyrm") {
      for (let i = 0; i < 2; i++) {
        const phase = (elapsed * 0.45 + i * 0.5) % 1;
        const r = cssW * (0.2 + phase * 0.18);
        ctx.strokeStyle = `rgba(74, 222, 128, ${(1 - phase) * 0.38})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(cx, footY - 2, r, r * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  };
  const drawMaskedGleam = (ctx, img, dx, dy, dw, dh, sweepProgress) => {
    if (sweepProgress < 0 || sweepProgress > 1) return;
    const gctx = gleamCanvas.getContext("2d");
    if (!gctx) return;
    const gw = gleamCanvas.width;
    const gh = gleamCanvas.height;
    gctx.clearRect(0, 0, gw, gh);
    gctx.globalCompositeOperation = "source-over";
    gctx.drawImage(img, 0, 0, gw, gh);
    gctx.globalCompositeOperation = "source-atop";
    const bandX = -gw * 0.4 + sweepProgress * (gw * 1.8);
    const grad = gctx.createLinearGradient(bandX - 65, 0, bandX + 65, gh * 0.5);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(0.5, "rgba(255,250,220,0.42)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, gw, gh);
    gctx.globalCompositeOperation = "source-over";
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.55;
    ctx.drawImage(gleamCanvas, dx, dy, dw, dh);
    ctx.restore();
  };
  const tick = (now) => {
    if (destroyed || paused) return;
    if (!canvas.isConnected && now - startTime > 1200) {
      destroyed = true;
      return;
    }
    const dt = Math.min(0.05, Math.max(1e-3, (now - lastTime) / 1e3));
    lastTime = now;
    const elapsed = (now - startTime) / 1e3;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const cssW = canvas.clientWidth || 240;
    const cssH = canvas.clientHeight || 210;
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      rafId = requestAnimationFrame(tick);
      return;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    if (!assets || !assets.showcaseImg.complete || assets.showcaseImg.naturalWidth === 0) {
      rafId = requestAnimationFrame(tick);
      return;
    }
    if (particles.length < 22 && Math.random() < 0.34) {
      spawnElementalParticle(cssW, cssH, false);
    }
    const manifest = GUARDIANS_MANIFEST[guardianId];
    const cx = cssW * 0.5;
    const footY = cssH * 0.9;
    const enterAge = Math.min(1, Math.max(0, (now - enterTime) / 280));
    const enterEase = 1 - Math.pow(1 - enterAge, 3);
    const bAge = elapsed - burstStartTime;
    const burstNorm = bAge >= 0 && bAge < 0.72 ? bAge / 0.72 : -1;
    const energy = burstNorm >= 0 ? Math.sin(burstNorm * Math.PI) : 0;
    const burstLift = burstNorm >= 0 ? -Math.sin(burstNorm * Math.PI) * (cssH * 0.055) : 0;
    canvas.dataset.pose = energy > 0.2 ? "highlight" : "idle";
    canvas.dataset.phase = energy > 0.2 ? "highlight" : "idle";
    const isHovering = guardianId === "solar-phoenix" || guardianId === "astral-golem" || guardianId === "chrono-scarab";
    const floatAmp = isHovering ? cssH * 0.032 : cssH * 0.013;
    const bob = Math.sin(elapsed * (isHovering ? 2.15 : 1.9)) * floatAmp;
    const breath = Math.sin(elapsed * 2.4);
    const sway = Math.sin(elapsed * 1.15) * (isHovering ? 0.022 : 0.012);
    drawSignatureAura(ctx, cx, footY, cssW, cssH, elapsed, energy);
    const shadowScale = Math.max(0.76, 1 - Math.abs(bob + burstLift) * 0.014);
    ctx.save();
    ctx.fillStyle = "rgba(2, 6, 18, 0.62)";
    ctx.beginPath();
    ctx.ellipse(cx, footY + 3, cssW * 0.25 * shadowScale, 8.5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (burstNorm >= 0) {
      const ringR = cssH * (0.16 + burstNorm * 0.44);
      const ringA = (1 - burstNorm) * 0.75;
      ctx.save();
      ctx.strokeStyle = `${manifest.colors.vfx}${Math.round(ringA * 255).toString(16).padStart(2, "0")}`;
      ctx.lineWidth = 3.2 * (1 - burstNorm * 0.6);
      ctx.beginPath();
      ctx.arc(cx, footY - cssH * 0.42 + burstLift, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const drawSize = cssH * 0.94 * (0.9 + 0.1 * enterEase);
    const drawY = footY + bob + burstLift + (1 - enterEase) * 14;
    const sx = (1 - breath * 0.012) * (1 + energy * 0.045);
    const sy = (1 + breath * 0.016) * (1 + energy * 0.045);
    const footAnchor = 0.935;
    ctx.save();
    ctx.globalAlpha = enterEase;
    ctx.translate(cx, drawY);
    ctx.rotate(sway);
    ctx.scale(sx, sy);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const dx = -drawSize * 0.5;
    const dy = -drawSize * footAnchor;
    ctx.drawImage(assets.showcaseImg, dx, dy, drawSize, drawSize);
    const sweepCycle = elapsed % 3.8;
    if (sweepCycle < 0.85) {
      drawMaskedGleam(ctx, assets.showcaseImg, dx, dy, drawSize, drawSize, sweepCycle / 0.85);
    }
    ctx.restore();
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      const t = p.life / p.maxLife;
      const a = Math.sin(t * Math.PI) * p.alpha;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      if (p.kind === "shard") {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.72, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.72, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === "spark") {
        ctx.fillRect(-p.size * 0.3, -p.size * 1.4, p.size * 0.6, p.size * 2.8);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
  return {
    canvas,
    setGuardian: (idOrStyle) => {
      guardianId = normalizeGuardianId(idOrStyle);
      canvas.dataset.guardian = guardianId;
      canvas.dataset.pose = "idle";
      particles.length = 0;
      loadCurrent();
      if (assets) {
        triggerFlourish();
      }
    },
    triggerFlourish,
    setPaused: (nextPaused) => {
      if (paused === nextPaused || destroyed) return;
      paused = nextPaused;
      if (paused) {
        cancelAnimationFrame(rafId);
      } else {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    },
    destroy: () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
    }
  };
}
export {
  createGuardianShowcaseCanvas as c,
  loadGuardianRenderAssets as l
};
