import type { FlowRegime } from '../data/installationData';

export const REGIME_OPENING_PERCENT: Record<FlowRegime, number> = {
  Q1: 18,
  Q2: 34,
  Q3: 100,
};

export interface HydraulicInput {
  pumpOn: boolean;
  ballValveOpen: boolean;
  valveOpeningPercent: number;
}

export interface HydraulicState {
  statusCode: 'IDLE' | 'BLOCKED' | 'FLOWING';
  blockedAt: 'ball-valve' | 'gate-valve' | null;
  activeRegime: FlowRegime | null;
  statusLabel: string;
  statusNote: string;
  suctionActive: boolean;
  upstreamActive: boolean;
  midstreamActive: boolean;
  downstreamActive: boolean;
  returnActive: boolean;
  flowRateLph: number;
  pressureBar: number;
  valveOpeningPercent: number;
}

const REGIME_SPEC: Record<
  FlowRegime,
  { flowRateLph: number; pressureBar: number; valveOpeningPercent: number; tolerancePercent: number }
> = {
  Q1: { flowRateLph: 32, pressureBar: 1.8, valveOpeningPercent: 18, tolerancePercent: 5.0 },
  Q2: { flowRateLph: 50, pressureBar: 1.6, valveOpeningPercent: 34, tolerancePercent: 2.0 },
  Q3: { flowRateLph: 2500, pressureBar: 1.2, valveOpeningPercent: 100, tolerancePercent: 2.0 },
};

export function clampValveOpening(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getRegimeFromOpening(valveOpeningPercent: number): FlowRegime | null {
  const pct = clampValveOpening(valveOpeningPercent);
  if (pct <= 0) return null;
  if (pct < 26) return 'Q1';
  if (pct < 65) return 'Q2';
  return 'Q3';
}

export function calculateFlowRateForOpening(valveOpeningPercent: number): number {
  const pct = clampValveOpening(valveOpeningPercent);
  if (pct <= 0) return 0;
  if (pct === 18) return 32;
  if (pct === 34) return 50;
  if (pct === 100) return 2500;
  if (pct < 18) {
    return Math.max(2, Math.round((pct / 18) * 32));
  }
  if (pct < 34) {
    return Math.round(32 + ((pct - 18) / 16) * 18);
  }
  return Math.round(50 + Math.pow((pct - 34) / 66, 1.85) * 2450);
}

export function calculatePressureForOpening(valveOpeningPercent: number): number {
  const pct = clampValveOpening(valveOpeningPercent);
  if (pct <= 0) return 2.4;
  if (pct <= 18) {
    return Math.round((2.2 - (pct / 18) * 0.4) * 10) / 10;
  }
  if (pct <= 34) {
    return Math.round((1.8 - ((pct - 18) / 16) * 0.2) * 10) / 10;
  }
  return Math.round((1.6 - ((pct - 34) / 66) * 0.4) * 10) / 10;
}

export function getNextValvePresetOpening(currentPercent: number): number {
  const pct = clampValveOpening(currentPercent);
  if (pct === 0) return REGIME_OPENING_PERCENT.Q1;
  if (pct < REGIME_OPENING_PERCENT.Q2) return REGIME_OPENING_PERCENT.Q2;
  if (pct < REGIME_OPENING_PERCENT.Q3) return REGIME_OPENING_PERCENT.Q3;
  return 0;
}

export function computeHydraulicState(input: HydraulicInput): HydraulicState {
  const pct = clampValveOpening(input.valveOpeningPercent);
  const activeRegime = getRegimeFromOpening(pct);

  if (!input.pumpOn) {
    return {
      statusCode: 'IDLE',
      blockedAt: null,
      activeRegime,
      statusLabel: 'SIAGA · Pompa Mati',
      statusNote:
        'Sumber listrik nonaktif dan pipa tidak bertekanan. Aman untuk memasang atau melepas Meter Air Uji.',
      suctionActive: false,
      upstreamActive: false,
      midstreamActive: false,
      downstreamActive: false,
      returnActive: false,
      flowRateLph: 0,
      pressureBar: 0,
      valveOpeningPercent: pct,
    };
  }

  if (!input.ballValveOpen) {
    return {
      statusCode: 'BLOCKED',
      blockedAt: 'ball-valve',
      activeRegime,
      statusLabel: 'TERTAHAN · Kran Utama Tertutup',
      statusNote:
        'Pompa Air aktif namun aliran tertahan pada Valve/Kran Pipa Utama (03). Buka kran atau matikan Sumber Listrik.',
      suctionActive: true,
      upstreamActive: true,
      midstreamActive: false,
      downstreamActive: false,
      returnActive: false,
      flowRateLph: 0,
      pressureBar: 2.4,
      valveOpeningPercent: pct,
    };
  }

  if (pct === 0) {
    return {
      statusCode: 'BLOCKED',
      blockedAt: 'gate-valve',
      activeRegime: null,
      statusLabel: 'TERTAHAN · Kran Pengatur Tertutup',
      statusNote:
        'Kran Utama terbuka, namun Kran Pengatur Laju Alir (04) tertutup 0%. Putar roda kran untuk mengalirkan air menuju Meter Air Uji.',
      suctionActive: true,
      upstreamActive: true,
      midstreamActive: true,
      downstreamActive: false,
      returnActive: false,
      flowRateLph: 0,
      pressureBar: 2.4,
      valveOpeningPercent: 0,
    };
  }

  const flowRateLph = calculateFlowRateForOpening(pct);
  const pressureBar = calculatePressureForOpening(pct);
  const regimeTag = activeRegime ?? 'Q1';

  return {
    statusCode: 'FLOWING',
    blockedAt: null,
    activeRegime: regimeTag,
    statusLabel: `ALIRAN AKTIF · Zona ${regimeTag} (${pct}%)`,
    statusNote: `Sirkulasi tertutup berjalan pada ${flowRateLph.toLocaleString('id-ID')} L/jam dengan bukaan Kran Pengatur ${pct}%.`,
    suctionActive: true,
    upstreamActive: true,
    midstreamActive: true,
    downstreamActive: true,
    returnActive: true,
    flowRateLph,
    pressureBar,
    valveOpeningPercent: pct,
  };
}

export interface ErrorCalculationInput {
  testedVolumeL: number;
  masterVolumeL: number;
  regime: FlowRegime;
}

export interface ErrorCalculationResult {
  valid: boolean;
  errorPercent: number | null;
  tolerancePercent: number;
  isWithinTolerance: boolean | null;
  statusLabel: 'LULUS UJI' | 'PERLU KALIBRASI' | 'INPUT TIDAK VALID';
  recommendation: string;
}

export function getToleranceForRegime(regime: FlowRegime): number {
  return REGIME_SPEC[regime].tolerancePercent;
}

export function calculateMeterError(input: ErrorCalculationInput): ErrorCalculationResult {
  const tolerancePercent = getToleranceForRegime(input.regime);

  if (
    !Number.isFinite(input.testedVolumeL) ||
    !Number.isFinite(input.masterVolumeL) ||
    input.testedVolumeL < 0 ||
    input.masterVolumeL <= 0
  ) {
    return {
      valid: false,
      errorPercent: null,
      tolerancePercent,
      isWithinTolerance: null,
      statusLabel: 'INPUT TIDAK VALID',
      recommendation:
        'Masukkan volume Master Meter lebih besar dari 0 liter dan volume Meter Uji bernilai positif.',
    };
  }

  const rawError = ((input.testedVolumeL - input.masterVolumeL) / input.masterVolumeL) * 100;
  const errorPercent = Math.round(rawError * 100) / 100;
  const isWithinTolerance = Math.abs(errorPercent) <= tolerancePercent;

  return {
    valid: true,
    errorPercent,
    tolerancePercent,
    isWithinTolerance,
    statusLabel: isWithinTolerance ? 'LULUS UJI' : 'PERLU KALIBRASI',
    recommendation: isWithinTolerance
      ? `Nilai galat berada dalam batas toleransi ±${tolerancePercent.toFixed(1)}% untuk titik uji ${input.regime}.`
      : `Galat melampaui batas toleransi ±${tolerancePercent.toFixed(1)}% untuk titik uji ${input.regime}. Lakukan pemeriksaan ulang, pembersihan strainer, atau kalibrasi meter.`,
  };
}
