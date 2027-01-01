import { JAAP_PER_MALA } from './jaap.js';

export const TOTAL_MALA_BEADS = JAAP_PER_MALA;
export const DEFAULT_TAP_COOLDOWN_MS = 160;

/**
 * Clamp a numeric input into a non-negative integer.
 * @param {unknown} value
 * @returns {number}
 */
function toNonNegativeInt(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.floor(num);
}

/**
 * Compute deterministic bead, progress, and Mala counters from saved Jaap state.
 * @param {{ currentMalaCount?: number; totalJaap?: number; totalMala?: number; totalJyoti?: number }} [input]
 */
export function getBeadDisplayState(input = {}) {
  const completedInMala = Math.min(
    TOTAL_MALA_BEADS,
    toNonNegativeInt(input.currentMalaCount) % TOTAL_MALA_BEADS
  );
  const totalJaap = toNonNegativeInt(input.totalJaap);
  const totalMala = toNonNegativeInt(input.totalMala);
  const totalJyoti = toNonNegativeInt(input.totalJyoti);

  const activeBeadIndex = completedInMala;
  const activeBeadNumber = completedInMala + 1;
  const remainingInMala = TOTAL_MALA_BEADS - completedInMala;
  const progressPercent = Math.round((completedInMala / TOTAL_MALA_BEADS) * 100);

  return {
    totalBeads: TOTAL_MALA_BEADS,
    completedInMala,
    activeBeadIndex,
    activeBeadNumber,
    remainingInMala,
    progressPercent,
    totalJaap,
    totalMala,
    totalJyoti,
  };
}

/**
 * Single-source guard preventing rapid hardware bounce or double callbacks from
 * counting more than 1 Jaap per intentional tap.
 * @param {{ lastTapAt?: number; now: number; busy?: boolean; ready?: boolean; minIntervalMs?: number }} params
 * @returns {boolean}
 */
export function shouldAcceptBeadTap(params) {
  if (!params || !params.ready || params.busy) return false;
  if (!Number.isFinite(params.now)) return false;

  const minIntervalMs = Number.isFinite(params.minIntervalMs)
    ? Math.max(0, Number(params.minIntervalMs))
    : DEFAULT_TAP_COOLDOWN_MS;
  const lastTapAt = Number(params.lastTapAt || 0);

  if (lastTapAt > 0 && params.now - lastTapAt < minIntervalMs) {
    return false;
  }

  return true;
}

/**
 * Resolve whether the interactive experience should render WebGL 3D or the
 * lightweight accessible SVG/CSS fallback view.
 * @param {{ webglAvailable?: boolean; reducedMotion?: boolean; userPreference?: 'auto' | '3d' | 'lightweight' }} [options]
 * @returns {'3d' | 'lightweight'}
 */
export function resolveMalaRenderMode(options = {}) {
  const { webglAvailable = false, reducedMotion = false, userPreference = 'auto' } = options;

  if (userPreference === 'lightweight') return 'lightweight';
  if (!webglAvailable) return 'lightweight';
  if (reducedMotion && userPreference !== '3d') return 'lightweight';
  return '3d';
}

/**
 * Compute deterministic 3D and 2D projected coordinates for the traditional
 * 108-bead Japa Mala loop draped across the hand with Sumēru bead at the base.
 * Angle 0 sits at the top counting apex (index/middle finger + thumb pinch point).
 * @param {number} [beadCount]
 */
export function computeMalaBeadLayout(beadCount = TOTAL_MALA_BEADS) {
  const count = Math.max(1, Math.min(216, toNonNegativeInt(beadCount) || TOTAL_MALA_BEADS));
  const beads = [];

  for (let i = 0; i < count; i += 1) {
    // Fraction around full circle, slightly leaving room at bottom (PI) for Sumēru
    const t = i / count;
    const rawAngle = t * Math.PI * 2;
    // Slight gap around bottom (PI) so Sumēru nestles cleanly between bead 54 and bead 55
    const sumeruGap = Math.sin(rawAngle / 2) ** 10 * 0.08 * (rawAngle > Math.PI ? -1 : 1);
    const theta = rawAngle + sumeruGap;

    // Asymmetric natural catenary oval: wider gently at bottom drape, tucked near fingers at top
    const radiusX = 1.02 + 0.14 * Math.sin(theta * 0.5) ** 2;
    const radiusY = 1.56;
    const x = Math.sin(theta) * radiusX;
    const y = Math.cos(theta) * radiusY - 0.36;
    // Gentle forward/back 3D drape as the loop passes over the middle finger and hangs free
    const z = Math.cos(theta) * 0.32 - 0.16 * Math.sin(theta * 2);

    const svgX = Number((160 + x * 88).toFixed(2));
    const svgY = Number((146 - y * 68).toFixed(2));

    beads.push({
      index: i,
      beadNumber: i + 1,
      theta: Number(theta.toFixed(5)),
      x: Number(x.toFixed(5)),
      y: Number(y.toFixed(5)),
      z: Number(z.toFixed(5)),
      svgX,
      svgY,
    });
  }

  const sumeru = {
    x: 0,
    y: Number((-1.56 - 0.36 - 0.1).toFixed(5)),
    z: -0.32,
    svgX: 160,
    svgY: 282,
  };

  return { count, beads, sumeru };
}

/**
 * Localized devotional text for the 3D & fallback Mala experience.
 * @param {'en' | 'hi' | 'gu'} [language]
 */
export function getLocalizedMalaCopy(language = 'gu') {
  if (language === 'gu') {
    return {
      mantraScript: 'શ્રી રામ જય રામ જય જય રામ',
      mantraSub: 'Shri Ram Jai Ram Jai Jai Ram',
      chantAction: 'એક રામ નામ જાપ કરો',
      savingAction: 'સેવ થઈ રહ્યું છે…',
      tapStageHint: 'માળાના મણકા પર ક્લિક કરો અથવા નીચેનું બટન દબાવો',
      currentBeadLabel: 'હાલનો મણકો',
      totalJaapLabel: 'કુલ રામ નામ',
      completedMalaLabel: 'પૂર્ણ માળા',
      jyotiLabel: 'પ્રગટાવેલ દીવા',
      sumeruLabel: 'સુમેરુ મણકો',
      mode3d: '3D માળા',
      modeLightweight: 'હળવું દૃશ્ય',
      modeAutoFallback: 'સહજ સુલભ દૃશ્ય સક્રિય',
      stageAriaLabel: 'શ્રી રામ નામ જપ માળા. એક મણકો ગણવા ક્લિક કરો અથવા Enter દબાવો.',
      liveAnnouncement: (bead, completed, totalJaap) =>
        `રામ નામ ગણાયું. માળાના ૧૦૮માંથી ${completed} મણકા પૂર્ણ, આગળનો મણકો ${bead}. કુલ જાપ ${totalJaap}.`,
    };
  }

  if (language === 'hi') {
    return {
      mantraScript: 'श्री राम जय राम जय जय राम',
      mantraSub: 'Shri Ram Jai Ram Jai Jai Ram',
      chantAction: 'एक राम नाम जाप करें',
      savingAction: 'सहेजा जा रहा है…',
      tapStageHint: 'माला के मनके पर क्लिक करें या नीचे वाला बटन दबाएँ',
      currentBeadLabel: 'वर्तमान मनका',
      totalJaapLabel: 'कुल राम नाम',
      completedMalaLabel: 'पूर्ण माला',
      jyotiLabel: 'प्रज्वलित दीपक',
      sumeruLabel: 'सुमेरु मनका',
      mode3d: '3D माला',
      modeLightweight: 'सरल दृश्य',
      modeAutoFallback: 'सुगम सरल दृश्य सक्रिय',
      stageAriaLabel: 'श्री राम नाम जप माला। एक मनका गिनने के लिए क्लिक करें या Enter दबाएँ।',
      liveAnnouncement: (bead, completed, totalJaap) =>
        `एक राम नाम जप पूर्ण। माला में १०८ में से ${completed} मनके पूर्ण, अगला मनका ${bead}। कुल जप ${totalJaap}।`,
    };
  }

  return {
    mantraScript: 'श्री राम जय राम जय जय राम',
    mantraSub: 'Shri Ram Jai Ram Jai Jai Ram',
    chantAction: 'I chanted one naam',
    savingAction: 'Saving…',
    tapStageHint: 'Tap the bead in hand or press the button below',
    currentBeadLabel: 'Current Bead',
    totalJaapLabel: 'Total Jaap',
    completedMalaLabel: 'Mala Completed',
    jyotiLabel: 'Digital Diya',
    sumeruLabel: 'Sumēru Bead',
    mode3d: '3D Mala',
    modeLightweight: 'Lightweight',
    modeAutoFallback: 'Accessible lightweight view active',
    stageAriaLabel: 'Sacred 108-bead Ram Naam Japa Mala. Click or press Enter to count one bead.',
    liveAnnouncement: (bead, completed, totalJaap) =>
      `One Ram Naam counted. ${completed} of 108 beads completed, next bead ${bead}. Total Jaap ${totalJaap}.`,
  };
}
