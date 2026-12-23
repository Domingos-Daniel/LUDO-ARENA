export interface FramePerformanceSummary {
  sampleCount: number;
  durationMs: number;
  avgFps: number;
  avgFrameMs: number;
  p95FrameMs: number;
  maxFrameMs: number;
  droppedFrames24ms: number;
  droppedFrames40ms: number;
  smoothScorePct: number;
}

/**
 * Pure frame-delta analyzer used by the Debug panel profiler and unit tests
 * to quantify animation smoothness and detect frame-time spikes.
 */
export function summarizeFrameTimestamps(timestampsMs: number[]): FramePerformanceSummary {
  if (!Array.isArray(timestampsMs) || timestampsMs.length < 2) {
    return {
      sampleCount: 0,
      durationMs: 0,
      avgFps: 0,
      avgFrameMs: 0,
      p95FrameMs: 0,
      maxFrameMs: 0,
      droppedFrames24ms: 0,
      droppedFrames40ms: 0,
      smoothScorePct: 100,
    };
  }

  const deltas: number[] = [];
  for (let i = 1; i < timestampsMs.length; i++) {
    const dt = timestampsMs[i] - timestampsMs[i - 1];
    if (Number.isFinite(dt) && dt > 0) {
      deltas.push(dt);
    }
  }

  if (deltas.length === 0) {
    return {
      sampleCount: 0,
      durationMs: 0,
      avgFps: 0,
      avgFrameMs: 0,
      p95FrameMs: 0,
      maxFrameMs: 0,
      droppedFrames24ms: 0,
      droppedFrames40ms: 0,
      smoothScorePct: 100,
    };
  }

  const durationMs = deltas.reduce((acc, v) => acc + v, 0);
  const avgFrameMs = durationMs / deltas.length;
  const avgFps = avgFrameMs > 0 ? 1000 / avgFrameMs : 0;

  const sorted = [...deltas].sort((a, b) => a - b);
  const p95Index = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
  const p95FrameMs = sorted[p95Index];
  const maxFrameMs = sorted[sorted.length - 1];

  const droppedFrames24ms = deltas.filter((d) => d > 24).length;
  const droppedFrames40ms = deltas.filter((d) => d > 40).length;
  const smoothFrames = deltas.length - droppedFrames24ms;
  const smoothScorePct = Math.round((smoothFrames / deltas.length) * 100);

  return {
    sampleCount: deltas.length,
    durationMs: Math.round(durationMs),
    avgFps: Math.round(avgFps * 10) / 10,
    avgFrameMs: Math.round(avgFrameMs * 10) / 10,
    p95FrameMs: Math.round(p95FrameMs * 10) / 10,
    maxFrameMs: Math.round(maxFrameMs * 10) / 10,
    droppedFrames24ms,
    droppedFrames40ms,
    smoothScorePct,
  };
}

export function measureFramesOverWindow(
  durationMs: number = 2200
): Promise<FramePerformanceSummary> {
  if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') {
    return Promise.resolve(summarizeFrameTimestamps([]));
  }

  return new Promise((resolve) => {
    const stamps: number[] = [];
    let rafId = 0;
    const start = performance.now();

    const step = (now: number) => {
      stamps.push(now);
      if (now - start >= durationMs) {
        cancelAnimationFrame(rafId);
        resolve(summarizeFrameTimestamps(stamps));
        return;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
  });
}
