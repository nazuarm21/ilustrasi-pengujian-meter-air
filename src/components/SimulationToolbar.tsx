import React from 'react';
import { AlertTriangle, CheckCircle2, Droplets, Power } from 'lucide-react';
import {
  REGIME_OPENING_PERCENT,
  type HydraulicState,
} from '../utils/metrology';

interface SimulationToolbarProps {
  pumpOn: boolean;
  ballValveOpen: boolean;
  valveOpeningPercent: number;
  hydraulic: HydraulicState;
  onTogglePump: () => void;
  onToggleBallValve: () => void;
  onChangeValveOpening: (nextPercent: number) => void;
}

const VALVE_PRESETS: { label: string; percent: number }[] = [
  { label: 'Tutup', percent: 0 },
  { label: 'Q₁ Min', percent: REGIME_OPENING_PERCENT.Q1 },
  { label: 'Q₂ Transisi', percent: REGIME_OPENING_PERCENT.Q2 },
  { label: 'Q₃ Nominal', percent: REGIME_OPENING_PERCENT.Q3 },
];

export const SimulationToolbar: React.FC<SimulationToolbarProps> = ({
  pumpOn,
  ballValveOpen,
  valveOpeningPercent,
  hydraulic,
  onTogglePump,
  onToggleBallValve,
  onChangeValveOpening,
}) => {
  const zoneLabel =
    valveOpeningPercent === 0
      ? 'Tertutup (0 L/jam)'
      : `Zona ${hydraulic.activeRegime ?? 'Q1'} · ~${hydraulic.flowRateLph.toLocaleString('id-ID')} L/jam`;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Interactive Hydraulic Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onTogglePump}
            aria-pressed={pumpOn}
            className={`inline-flex min-h-10 items-center gap-2 rounded-md border px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              pumpOn
                ? 'border-emerald-700 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Power className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sumber Listrik: {pumpOn ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleBallValve}
            aria-pressed={ballValveOpen}
            className={`inline-flex min-h-10 items-center gap-2 rounded-md border px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              ballValveOpen
                ? 'border-sky-700 bg-sky-50 text-sky-900 hover:bg-sky-100'
                : 'border-red-700 bg-red-50 text-red-900 hover:bg-red-100'
            }`}
          >
            <span>Kran Pipa Utama: {ballValveOpen ? 'TERBUKA' : 'TERTUTUP'}</span>
          </button>

          <div
            className="flex flex-wrap items-center rounded-md border border-slate-200 bg-slate-100 p-0.5"
            role="group"
            aria-label="Pilih titik preset bukaan kran pengatur laju alir"
          >
            {VALVE_PRESETS.map((item) => {
              const active = valveOpeningPercent === item.percent;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onChangeValveOpening(item.percent)}
                  aria-pressed={active}
                  className={`min-h-9 rounded px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Tabular Metrics */}
        <div className="flex flex-wrap items-center gap-6 border-t border-slate-100 pt-3 lg:border-t-0 lg:pt-0">
          <div>
            <div className="text-[11px] font-medium text-slate-500">Debit Aliran</div>
            <div
              data-testid="metric-flow-rate"
              className="font-mono text-sm font-semibold tabular-nums text-slate-900"
            >
              {hydraulic.flowRateLph.toLocaleString('id-ID')} L/jam
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Tekanan Jalur</div>
            <div
              data-testid="metric-pressure"
              className="font-mono text-sm font-semibold tabular-nums text-slate-900"
            >
              {hydraulic.pressureBar.toFixed(1)} bar
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Status Sistem</div>
            <div
              data-testid="hydraulic-status"
              className={`flex items-center gap-1.5 text-xs font-semibold ${
                hydraulic.statusCode === 'FLOWING'
                  ? 'text-sky-700'
                  : hydraulic.statusCode === 'BLOCKED'
                    ? 'text-red-700'
                    : 'text-slate-700'
              }`}
            >
              {hydraulic.statusCode === 'FLOWING' ? (
                <Droplets className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : hydraulic.statusCode === 'BLOCKED' ? (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="whitespace-nowrap">{hydraulic.statusLabel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Continuous Kran Pengatur Laju Alir Slider */}
      <div className="mt-4 border-t border-slate-100 pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="valve-opening-slider"
            className="text-xs font-semibold text-slate-800"
          >
            Bukaan Kran Pengatur Laju Alir (04)
          </label>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">{zoneLabel}</span>
            <span
              data-testid="valve-opening-readout"
              className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-slate-900"
            >
              {valveOpeningPercent}%
            </span>
          </div>
        </div>

        <input
          id="valve-opening-slider"
          type="range"
          min={0}
          max={100}
          step={1}
          value={valveOpeningPercent}
          onChange={(e) => onChangeValveOpening(Number(e.target.value))}
          aria-valuetext={`${valveOpeningPercent} persen (${zoneLabel})`}
          className="mt-2 h-2 w-full cursor-pointer accent-sky-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        />

        <div className="mt-1 flex items-center justify-between font-mono text-[11px] tabular-nums text-slate-500">
          {VALVE_PRESETS.map((preset) => (
            <button
              key={`tick-${preset.percent}`}
              type="button"
              onClick={() => onChangeValveOpening(preset.percent)}
              className={`rounded px-1 py-0.5 transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-sky-600 ${
                valveOpeningPercent === preset.percent
                  ? 'font-semibold text-sky-700'
                  : 'text-slate-500'
              }`}
            >
              {preset.percent}% · {preset.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-600">
        {hydraulic.statusNote}
      </p>
    </div>
  );
};

