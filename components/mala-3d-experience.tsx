'use client';

import dynamic from 'next/dynamic';
import { Flame, RotateCcw, Sparkles } from 'lucide-react';
import { Component, type ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  computeMalaBeadLayout,
  getBeadDisplayState,
  getLocalizedMalaCopy,
  resolveMalaRenderMode,
  TOTAL_MALA_BEADS,
} from '../lib/mala-display';

const Mala3dCanvas = dynamic(() => import('./mala-3d-canvas'), {
  ssr: false,
  loading: () => (
    <div className="mala-3d-loading" role="status" aria-live="polite">
      <span className="mala-3d-loading-ring" aria-hidden="true" />
      <small>Preparing Ram Naam Mala…</small>
    </div>
  ),
});

class Mala3dErrorBoundary extends Component<
  { onErrorFallback: () => void; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { onErrorFallback: () => void; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onErrorFallback();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

type Language = 'en' | 'hi' | 'gu';

type Mala3dExperienceProps = {
  language: Language;
  currentMalaCount: number;
  totalJaap: number;
  totalMala: number;
  totalJyoti: number;
  disabled?: boolean;
  busy?: boolean;
  formatNumber: (value: number, language: Language) => string;
  statusLine: React.ReactNode;
  resetLabel: string;
  onChantTap: () => void;
  onResetMala: () => void;
  children?: React.ReactNode;
};

let cachedWebglSupport: boolean | null = null;

function subscribeNoop() {
  return () => {};
}

function getWebglSnapshot(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (cachedWebglSupport !== null) return cachedWebglSupport;
  try {
    const testCanvas = document.createElement('canvas');
    const gl =
      testCanvas.getContext('webgl2') ||
      testCanvas.getContext('webgl') ||
      testCanvas.getContext('experimental-webgl');
    cachedWebglSupport = Boolean(gl);
  } catch {
    cachedWebglSupport = false;
  }
  return cachedWebglSupport;
}

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', callback);
    return () => mq.removeEventListener('change', callback);
  }
  return () => {};
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Rich, responsive SVG/CSS fallback hand + 108-bead Japa Mala for devices without
 * WebGL, with `prefers-reduced-motion`, or when the user chooses lightweight view.
 */
function MalaLightweightFallback({
  activeBeadIndex,
  completedInMala,
  reducedMotion,
}: {
  activeBeadIndex: number;
  completedInMala: number;
  reducedMotion: boolean;
}) {
  const layout = useMemo(() => computeMalaBeadLayout(TOTAL_MALA_BEADS), []);

  // Rotate slotted beads smoothly around the fixed catenary coordinate loop
  const beadsWithSlots = useMemo(() => {
    return layout.beads.map((_, slotIdx) => {
      const targetSlot = layout.beads[(slotIdx - activeBeadIndex + TOTAL_MALA_BEADS) % TOTAL_MALA_BEADS];
      const isActive = slotIdx === activeBeadIndex;
      const isQuarterMarker = slotIdx % 27 === 0;
      const isCompleted = slotIdx < completedInMala;
      return {
        slotIdx,
        x: targetSlot.svgX,
        y: targetSlot.svgY,
        isActive,
        isQuarterMarker,
        isCompleted,
      };
    });
  }, [layout, activeBeadIndex, completedInMala]);

  const sumeruSlot =
    layout.beads[
      (TOTAL_MALA_BEADS - 1 - activeBeadIndex + TOTAL_MALA_BEADS) % TOTAL_MALA_BEADS
    ] || layout.sumeru;

  return (
    <svg
      className={`mala-svg-fallback${reducedMotion ? ' is-reduced' : ''}`}
      viewBox="0 0 320 308"
      role="img"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="malaAura" cx="50%" cy="44%" r="54%">
          <stop offset="0%" stopColor="#e8e0cf" stopOpacity="0.42" />
          <stop offset="55%" stopColor="#f2eee6" stopOpacity="0.20" />
          <stop offset="100%" stopColor="#fdfcf9" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="skinPalmGrad" x1="15%" y1="10%" x2="88%" y2="95%">
          <stop offset="0%" stopColor="#e6bfa5" />
          <stop offset="52%" stopColor="#d9aa8c" />
          <stop offset="100%" stopColor="#c59274" />
        </linearGradient>
        <linearGradient id="skinThumbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ebc6ae" />
          <stop offset="100%" stopColor="#ce9b7d" />
        </linearGradient>
        <radialGradient id="beadWoodGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#b06b3f" />
          <stop offset="60%" stopColor="#7f4624" />
          <stop offset="100%" stopColor="#4f2611" />
        </radialGradient>
        <radialGradient id="beadActiveGrad" cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#f2dfb4" />
          <stop offset="55%" stopColor="#c49454" />
          <stop offset="100%" stopColor="#784f24" />
        </radialGradient>
        <radialGradient id="sumeruGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#dec08e" />
          <stop offset="65%" stopColor="#a77238" />
          <stop offset="100%" stopColor="#653f18" />
        </radialGradient>
      </defs>

      <circle cx="160" cy="146" r="144" fill="url(#malaAura)" />

      {/* Braided prayer cord loop */}
      <path
        d={
          layout.beads
            .map((b, idx) => `${idx === 0 ? 'M' : 'L'} ${b.svgX} ${b.svgY}`)
            .join(' ') + ' Z'
        }
        fill="none"
        stroke="#b48745"
        strokeWidth="2.1"
        strokeOpacity="0.65"
      />

      {/* Sculpted hand behind top loop (Index raised, Middle finger cradling apex) */}
      <g opacity="0.96">
        {/* Soft wrist tapering bottom-right */}
        <path
          d="M 192 98 C 216 116, 242 136, 266 176 L 232 198 C 204 166, 186 142, 166 122 Z"
          fill="url(#skinPalmGrad)"
          opacity="0.88"
        />
        {/* Sculpted palm + gently raised index finger (Tarjani) */}
        <path
          d="M 142 94 C 134 74, 134 46, 146 36 C 154 30, 162 39, 160 56 L 158 78 C 166 56, 174 36, 186 38 C 196 40, 194 64, 184 82 C 196 66, 206 58, 214 64 C 221 70, 212 88, 202 101 C 214 88, 224 85, 229 92 C 234 99, 220 118, 206 130 C 188 144, 160 132, 142 94 Z"
          fill="url(#skinPalmGrad)"
          stroke="#9c6342"
          strokeOpacity="0.28"
          strokeWidth="1"
        />
      </g>

      {/* All 108 individual beads along loop */}
      <g>
        {beadsWithSlots.map((bead) => {
          const r = bead.isActive ? 6.4 : bead.isQuarterMarker ? 4.8 : 4.1;
          return (
            <g key={bead.slotIdx}>
              {bead.isActive ? (
                <circle
                  cx={bead.x}
                  cy={bead.y}
                  r={10.5}
                  fill="none"
                  stroke="#c99b52"
                  strokeWidth="1.7"
                  strokeOpacity="0.85"
                />
              ) : null}
              <circle
                cx={bead.x}
                cy={bead.y}
                r={r}
                fill={bead.isActive ? 'url(#beadActiveGrad)' : 'url(#beadWoodGrad)'}
                opacity={bead.isCompleted || bead.isActive ? 1 : 0.88}
                stroke={bead.isActive ? '#fff7e0' : '#43210e'}
                strokeWidth={bead.isActive ? 1.1 : 0.45}
              />
            </g>
          );
        })}
      </g>

      {/* Sacred Sumēru bead + silk tassel */}
      <g transform={`translate(${sumeruSlot.svgX}, ${sumeruSlot.svgY})`}>
        <path d="M -3 6 L 3 6 L 6 24 L -6 24 Z" fill="#b44834" opacity="0.9" />
        <rect x="-3.4" y="4.2" width="6.8" height="3.2" rx="1.4" fill="#c99b52" />
        <circle cx="0" cy="0" r="6.8" fill="url(#sumeruGrad)" stroke="#5b3710" strokeWidth="0.8" />
      </g>

      {/* Thumb smoothly pinching over active counting bead */}
      <g className="mala-svg-thumb">
        <path
          d="M 140 86 C 142 66, 150 48, 162 43 C 170 40, 177 48, 173 61 C 169 75, 164 86, 155 98 Z"
          fill="url(#skinThumbGrad)"
          stroke="#965d3b"
          strokeOpacity="0.35"
          strokeWidth="1"
        />
        <ellipse cx="163" cy="50" rx="4.2" ry="3.2" fill="#f3dfd0" opacity="0.72" transform="rotate(-18 163 50)" />
      </g>
    </svg>
  );
}

export default function Mala3dExperience({
  language,
  currentMalaCount,
  totalJaap,
  totalMala,
  totalJyoti,
  disabled = false,
  busy = false,
  formatNumber,
  statusLine,
  resetLabel,
  onChantTap,
  onResetMala,
  children,
}: Mala3dExperienceProps) {
  const [userPreference, setUserPreference] = useState<'auto' | '3d' | 'lightweight'>('auto');
  const [webglContextLost, setWebglContextLost] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [shouldMount3d, setShouldMount3d] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const webglSupported = useSyncExternalStore(subscribeNoop, getWebglSnapshot, () => false);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotionSnapshot, () => false);

  const webglAvailable = webglSupported && !webglContextLost;
  const effectivePreference = !webglAvailable && userPreference === '3d' ? 'lightweight' : userPreference;
  const renderMode = resolveMalaRenderMode({
    webglAvailable,
    reducedMotion,
    userPreference: effectivePreference,
  });

  useEffect(() => {
    if (renderMode !== '3d' || shouldMount3d) return;
    const node = stageRef.current;
    if (typeof IntersectionObserver === 'undefined' || !node) {
      const raf = requestAnimationFrame(() => setShouldMount3d(true));
      return () => cancelAnimationFrame(raf);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMount3d(true);
          observer.disconnect();
        }
      },
      { rootMargin: '280px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [renderMode, shouldMount3d]);

  const display = useMemo(
    () =>
      getBeadDisplayState({
        currentMalaCount,
        totalJaap,
        totalMala,
        totalJyoti,
      }),
    [currentMalaCount, totalJaap, totalMala, totalJyoti]
  );

  const copy = useMemo(() => getLocalizedMalaCopy(language), [language]);

  const handleStageKeyDown = (ev: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled || busy) return;
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      onChantTap();
    }
  };

  const toggleViewMode = () => {
    if (!webglAvailable) return;
    setUserPreference((prev) => {
      const currentMode = resolveMalaRenderMode({
        webglAvailable,
        reducedMotion,
        userPreference: prev,
      });
      const next = currentMode === '3d' ? 'lightweight' : '3d';
      if (next === '3d') setSceneReady(false);
      return next;
    });
  };

  return (
    <div className="jaap-card mala-experience-card" data-mala-mode={renderMode}>
      <div className="card-topline">
        <span>{statusLine}</span>
        <div className="mala-topline-right">
          <span className="mala-label">108 · MALA</span>
          {webglAvailable ? (
            <button
              type="button"
              className="mala-mode-toggle"
              onClick={toggleViewMode}
              aria-pressed={renderMode === '3d'}
            >
              {renderMode === '3d' ? copy.modeLightweight : copy.mode3d}
            </button>
          ) : null}
        </div>
      </div>

      {/* Screen-reader polite status announcement for bead counts */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {totalJaap > 0
          ? copy.liveAnnouncement(display.activeBeadNumber, display.completedInMala, display.totalJaap)
          : ''}
      </div>

      {/* Interactive 3D / Accessible SVG Hand & 108-Bead Mala Stage */}
      <div
        ref={stageRef}
        role="button"
        tabIndex={disabled || busy ? -1 : 0}
        aria-label={copy.stageAriaLabel}
        aria-disabled={disabled || busy}
        className={`mala-stage${disabled || busy ? ' is-disabled' : ''}`}
        onPointerEnter={() => {
          if (renderMode === '3d' && !shouldMount3d) setShouldMount3d(true);
        }}
        onFocus={() => {
          if (renderMode === '3d' && !shouldMount3d) setShouldMount3d(true);
        }}
        onClick={() => {
          if (renderMode === '3d' && !shouldMount3d) setShouldMount3d(true);
          if (!disabled && !busy) onChantTap();
        }}
        onKeyDown={handleStageKeyDown}
      >
        <div className="mala-stage-glow" aria-hidden="true" />
        {renderMode === '3d' ? (
          <>
            {!shouldMount3d ? (
              <MalaLightweightFallback
                activeBeadIndex={display.activeBeadIndex}
                completedInMala={display.completedInMala}
                reducedMotion={reducedMotion}
              />
            ) : (
              <>
                {!sceneReady ? (
                  <div className="mala-3d-loading mala-3d-loading-overlay" role="status" aria-live="polite">
                    <span className="mala-3d-loading-ring" aria-hidden="true" />
                    <small>Preparing Ram Naam Mala…</small>
                  </div>
                ) : null}
                <Mala3dErrorBoundary onErrorFallback={() => setWebglContextLost(true)}>
                  <Mala3dCanvas
                    activeBeadIndex={display.activeBeadIndex}
                    tapSequence={display.totalJaap}
                    onContextLostFallback={() => setWebglContextLost(true)}
                    onSceneReady={() => setSceneReady(true)}
                  />
                </Mala3dErrorBoundary>
              </>
            )}
          </>
        ) : (
          <MalaLightweightFallback
            activeBeadIndex={display.activeBeadIndex}
            completedInMala={display.completedInMala}
            reducedMotion={reducedMotion}
          />
        )}
        <div className="mala-bead-badge" aria-hidden="true">
          <Sparkles size={13} aria-hidden="true" />
          <span>
            {copy.currentBeadLabel}: {formatNumber(display.activeBeadNumber, language)} /{' '}
            {formatNumber(TOTAL_MALA_BEADS, language)}
          </span>
        </div>
      </div>

      {!webglAvailable || (reducedMotion && renderMode === 'lightweight') ? (
        <p className="mala-fallback-note">{copy.modeAutoFallback}</p>
      ) : null}

      <p className="mala-stage-hint">{copy.tapStageHint}</p>

      {/* Primary Sacred Counter & Progress Bar */}
      <div className="counter-number">
        <strong>{formatNumber(display.completedInMala, language)}</strong>
        <span> / {formatNumber(TOTAL_MALA_BEADS, language)}</span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${display.progressPercent}%` }} />
      </div>
      <div className="progress-meta">
        <span>
          {formatNumber(display.completedInMala, language)} / {formatNumber(TOTAL_MALA_BEADS, language)}
        </span>
        <span>{formatNumber(display.progressPercent, language)}%</span>
      </div>

      {/* Compact Devotional Stats Strip */}
      <div className="mala-metrics-row">
        <div className="mala-metric-pill">
          <small>{copy.totalJaapLabel}</small>
          <strong>{formatNumber(display.totalJaap, language)}</strong>
        </div>
        <div className="mala-metric-pill">
          <small>{copy.completedMalaLabel}</small>
          <strong>{formatNumber(display.totalMala, language)}</strong>
        </div>
        <div className="mala-metric-pill">
          <small>{copy.jyotiLabel}</small>
          <strong>{formatNumber(display.totalJyoti, language)}</strong>
        </div>
      </div>

      {/* Sacred Trilingual Mantra */}
      <p className="counter-mantra mala-mantra-script">{copy.mantraScript}</p>
      <p className="mala-mantra-sub">{copy.mantraSub}</p>

      {/* Accessible Explicit Chant CTA + Quiet Reset */}
      <button
        type="button"
        className="button button-primary chant-button"
        onClick={onChantTap}
        disabled={disabled || busy}
      >
        <span className="chant-flame">
          <Flame size={20} aria-hidden="true" />
        </span>
        {busy ? copy.savingAction : copy.chantAction}
      </button>
      <button
        type="button"
        className="reset-button"
        onClick={onResetMala}
        disabled={busy}
      >
        <RotateCcw size={13} aria-hidden="true" />
        {resetLabel}
      </button>
      {children}
    </div>
  );
}
