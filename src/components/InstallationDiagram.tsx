import React, { useRef, useState } from 'react';
import {
  INSTALLATION_COMPONENTS,
  type InstallationComponent,
} from '../data/installationData';
import {
  clampValveOpening,
  getNextValvePresetOpening,
  type HydraulicState,
} from '../utils/metrology';

export type VisualMode = 'minimalist' | 'reference';

interface InstallationDiagramProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  visualMode: VisualMode;
  showGrid: boolean;
  showCallouts: boolean;
  selectedId: string;
  highlightedIds: string[];
  pumpOn: boolean;
  ballValveOpen: boolean;
  valveOpeningPercent: number;
  hydraulic: HydraulicState;
  onSelectComponent: (id: string) => void;
  onTogglePump: () => void;
  onToggleBallValve: () => void;
  onChangeValveOpening: (nextPercent: number) => void;
}

const REFERENCE_IMAGE_PATH = `${import.meta.env.BASE_URL}assets/aistudio/Instalasi_Pengujian_Meter_Air_Menggunakan_Master_Meter_66f790b5.png`;

function getEffectiveAnchor(
  comp: InstallationComponent,
  visualMode: VisualMode
): { x: number; y: number } {
  if (visualMode === 'reference') {
    if (comp.id === 'pump') return { x: 150, y: 396 };
    if (comp.id === 'gate-valve') return { x: 606, y: 374 };
    if (comp.id === 'test-meter') return { x: 758, y: 368 };
    if (comp.id === 'master-meter') return { x: 938, y: 368 };
    if (comp.id === 'suction-pipe') return { x: 524, y: 663 };
  }
  return comp.anchor;
}

function buildLeaderPath(
  comp: InstallationComponent,
  visualMode: VisualMode
): string {
  const anchor = getEffectiveAnchor(comp, visualMode);
  const { labelPos } = comp;
  if (comp.id === 'switch-box') {
    return `M ${anchor.x} ${anchor.y - 28} L ${anchor.x} ${labelPos.y + 18} L ${labelPos.x} ${labelPos.y + 18}`;
  }
  if (comp.id === 'suction-pipe') {
    return `M ${anchor.x} ${anchor.y - 12} L ${labelPos.x} ${labelPos.y + 16}`;
  }
  if (comp.id === 'reservoir') {
    return `M ${anchor.x} ${anchor.y} L ${labelPos.x} ${labelPos.y - 16}`;
  }
  if (Math.abs(anchor.x - labelPos.x) < 4) {
    return `M ${anchor.x} ${anchor.y} L ${labelPos.x} ${labelPos.y + 16}`;
  }
  const midY = labelPos.y + 38;
  return `M ${anchor.x} ${anchor.y} L ${anchor.x} ${midY} L ${labelPos.x} ${midY} L ${labelPos.x} ${labelPos.y + 16}`;
}

export const InstallationDiagram: React.FC<InstallationDiagramProps> = ({
  svgRef,
  visualMode,
  showGrid,
  showCallouts,
  selectedId,
  highlightedIds,
  pumpOn,
  ballValveOpen,
  valveOpeningPercent,
  hydraulic,
  onSelectComponent,
  onTogglePump,
  onToggleBallValve,
  onChangeValveOpening,
}) => {
  const [imageError, setImageError] = useState(false);
  const [isDraggingValve, setIsDraggingValve] = useState(false);
  const valveDragRef = useRef<{
    active: boolean;
    startX: number;
    startPercent: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startPercent: valveOpeningPercent,
    moved: false,
  });

  const flowClass =
    hydraulic.flowRateLph >= 400
      ? 'flow-stream-fast'
      : hydraulic.flowRateLph >= 40
        ? 'flow-stream-medium'
        : hydraulic.flowRateLph > 0
          ? 'flow-stream-slow'
          : '';

  const stemLift = Math.round((valveOpeningPercent / 100) * 8);
  const wheelAngleRad = (valveOpeningPercent / 100) * Math.PI * 4;
  const wheelSpokeOffsets = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]
    .map((phase) => {
      const theta = wheelAngleRad + phase;
      return {
        x: 606 + Math.sin(theta) * 23,
        front: Math.cos(theta) >= -0.15,
      };
    })
    .filter((s) => s.front);

  const handleValvePointerDown = (e: React.PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    valveDragRef.current = {
      active: true,
      startX: e.clientX,
      startPercent: valveOpeningPercent,
      moved: false,
    };
    setIsDraggingValve(true);
  };

  const handleValvePointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!valveDragRef.current.active) return;
    const dx = e.clientX - valveDragRef.current.startX;
    if (Math.abs(dx) > 4) {
      valveDragRef.current.moved = true;
      onChangeValveOpening(
        clampValveOpening(valveDragRef.current.startPercent + dx * 0.75)
      );
    }
  };

  const handleValvePointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (!valveDragRef.current.active) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const didMove = valveDragRef.current.moved;
    valveDragRef.current.active = false;
    setIsDraggingValve(false);
    onSelectComponent('gate-valve');
    if (!didMove) {
      onChangeValveOpening(getNextValvePresetOpening(valveOpeningPercent));
    }
  };

  const handleValvePointerCancel = (e: React.PointerEvent<SVGGElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    valveDragRef.current.active = false;
    setIsDraggingValve(false);
  };

  const getDimOpacity = (id: string) => {
    if (!selectedId) return 1;
    if (selectedId === id || highlightedIds.includes(id)) return 1;
    return 0.58;
  };

  return (
    <div
      className="relative w-full overflow-hidden rounded-lg border border-slate-200 bg-white select-none"
      style={{ aspectRatio: '16 / 9' }}
      data-testid="installation-diagram-stage"
    >
      {/* Reference image layer (shown when visualMode === 'reference') */}
      {visualMode === 'reference' && (
        <div className="absolute inset-0 bg-white">
          {!imageError ? (
            <img
              src={REFERENCE_IMAGE_PATH}
              alt="Gambar referensi alat instalasi pengujian meter air menggunakan master meter"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 p-6 text-center text-slate-600">
              <p className="text-sm font-medium text-slate-800">
                Gambar referensi asli tidak tersedia
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Gunakan mode Ilustrasi Minimalis untuk menampilkan skema teknis lengkap.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Main SVG Technical Plate (Minimalist Schematic + Interactive/Export Leader Overlay) */}
      <svg
        ref={svgRef}
        viewBox="0 0 1200 675"
        className="relative z-[1] h-full w-full"
        role="img"
        aria-label="Ilustrasi teknis instalasi pengujian meter air menggunakan master meter"
      >
        <defs>
          <pattern id="drafting-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="0.6"
            />
          </pattern>
          <pattern
            id="concrete-hatch"
            width="10"
            height="10"
            patternTransform="rotate(45 0 0)"
            patternUnits="userSpaceOnUse"
          >
            <line x1="0" y1="0" x2="0" y2="10" stroke="#CBD5E1" strokeWidth="1.1" />
          </pattern>
          <marker
            id="flow-arrow"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 1 2 L 8 5 L 1 8 z" fill="#0284C7" />
          </marker>
        </defs>

        {/* Minimalist Plate Canvas */}
        {visualMode === 'minimalist' && (
          <g>
            <rect x="0" y="0" width="1200" height="675" fill="#FFFFFF" />
            {showGrid && <rect x="0" y="0" width="1200" height="675" fill="url(#drafting-grid)" />}
          </g>
        )}

        {/* Top Technical Plate Title Block & Minimalist Legend */}
        <g>
          {visualMode === 'reference' && (
            <rect
              x="18"
              y="12"
              width="1164"
              height="54"
              rx="4"
              fill="#FFFFFF"
              fillOpacity="0.94"
              stroke="#E2E8F0"
              strokeWidth="1"
            />
          )}
          <text
            x="30"
            y="33"
            fill="#0F172A"
            fontSize="13"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
            letterSpacing="0.03em"
          >
            PELAT 01 · INSTALASI PENGUJIAN METER AIR MENGGUNAKAN MASTER METER
          </text>
          <text
            x="30"
            y="51"
            fill="#64748B"
            fontSize="11"
            fontWeight="500"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Skema Sirkulasi Tertutup · Tata Letak Seri Horizontal · Standar Uji Q₁ / Q₂ / Q₃
          </text>

          {/* Compact Legend */}
          <g transform="translate(840, 25)">
            <rect x="0" y="4" width="14" height="6" rx="1" fill="#0284C7" />
            <text
              x="20"
              y="10.5"
              fill="#475569"
              fontSize="10.5"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              Jalur Air
            </text>

            <rect x="86" y="4" width="14" height="6" rx="1" fill="#DC2626" />
            <text
              x="106"
              y="10.5"
              fill="#475569"
              fontSize="10.5"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              Katup / Kontrol
            </text>

            <rect x="208" y="4" width="14" height="6" rx="1" fill="#0F172A" />
            <text
              x="228"
              y="10.5"
              fill="#475569"
              fontSize="10.5"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              Alat Ukur
            </text>
          </g>

          {visualMode === 'minimalist' && (
            <line x1="30" y1="68" x2="1170" y2="68" stroke="#E2E8F0" strokeWidth="1" />
          )}
        </g>

        {/* Minimalist Vector Schematic Layer */}
        {visualMode === 'minimalist' && (
          <g>
            {/* Sub-bench architectural cavity */}
            <rect x="0" y="544" width="912" height="131" fill="#F8FAFC" />
            <line x1="0" y1="544" x2="912" y2="544" stroke="#94A3B8" strokeWidth="1" />

            {/* Ground Tank (10) */}
            <g
              style={{ opacity: getDimOpacity('reservoir') }}
              onClick={() => onSelectComponent('reservoir')}
              className="cursor-pointer"
            >
              {/* Tank Outer Cavity */}
              <rect x="936" y="486" width="264" height="189" fill="#F1F5F9" />
              {/* Tank Water Volume */}
              <rect x="936" y="518" width="264" height="157" fill="#E0F2FE" />
              {/* Crisp Water Surface Line */}
              <line x1="936" y1="518" x2="1200" y2="518" stroke="#0284C7" strokeWidth="2" />
              {/* Subtle water surface ticks */}
              <line x1="964" y1="532" x2="1020" y2="532" stroke="#7DD3FC" strokeWidth="1.2" />
              <line x1="1044" y1="542" x2="1096" y2="542" stroke="#7DD3FC" strokeWidth="1.2" />
              {/* Tank Left Concrete Wall */}
              <rect
                x="912"
                y="486"
                width="24"
                height="189"
                fill="#E2E8F0"
                stroke="#334155"
                strokeWidth="1.5"
              />
              <rect x="912" y="486" width="24" height="189" fill="url(#concrete-hatch)" opacity="0.55" />
            </g>

            {/* Bench Concrete Slab */}
            <g>
              <polygon
                points="0,444 974,444 974,486 936,486 936,544 0,544"
                fill="#E2E8F0"
                stroke="#334155"
                strokeWidth="1.5"
              />
              <polygon
                points="0,444 974,444 974,486 936,486 936,544 0,544"
                fill="url(#concrete-hatch)"
                opacity="0.45"
              />
              {/* Slab edge bevel line */}
              <line x1="0" y1="518" x2="936" y2="518" stroke="#94A3B8" strokeWidth="1" />
            </g>

            {/* Pipa Penghubung / Suction Line (09) */}
            <g
              style={{ opacity: getDimOpacity('suction-pipe') }}
              onClick={() => onSelectComponent('suction-pipe')}
              className="cursor-pointer"
            >
              {/* Vertical drop from pump pedestal */}
              <rect
                x="112"
                y="508"
                width="22"
                height="136"
                fill="#BAE6FD"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              {/* 90-deg bottom elbow */}
              <path
                d="M 112 638 Q 112 666 138 666 L 154 666 L 154 644 L 138 644 Q 134 644 134 638 Z"
                fill="#BAE6FD"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              {/* Horizontal suction pipe */}
              <rect
                x="154"
                y="644"
                width="758"
                height="22"
                fill="#BAE6FD"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              {/* Pipe flange collars */}
              <rect x="109" y="598" width="28" height="9" rx="1" fill="#0284C7" stroke="#0F172A" strokeWidth="1.2" />
              <rect x="254" y="641" width="10" height="28" rx="1" fill="#0284C7" stroke="#0F172A" strokeWidth="1.2" />
              <rect x="764" y="641" width="10" height="28" rx="1" fill="#0284C7" stroke="#0F172A" strokeWidth="1.2" />
              <rect x="902" y="641" width="10" height="28" rx="1" fill="#0284C7" stroke="#0F172A" strokeWidth="1.2" />
            </g>

            {/* Pump Concrete Pedestal */}
            <g style={{ opacity: getDimOpacity('pump') }}>
              <rect
                x="44"
                y="436"
                width="196"
                height="72"
                rx="2"
                fill="#CBD5E1"
                stroke="#1E293B"
                strokeWidth="1.5"
              />
              <line x1="44" y1="452" x2="240" y2="452" stroke="#94A3B8" strokeWidth="1" />
            </g>

            {/* Sumber Listrik & Switch Box (01) */}
            <g
              style={{ opacity: getDimOpacity('switch-box') }}
              onClick={() => {
                onSelectComponent('switch-box');
                onTogglePump();
              }}
              className="cursor-pointer"
            >
              {/* Conduit cable to back of motor */}
              <path
                d="M 35 294 L 35 384 Q 35 393 44 393 L 60 393"
                fill="none"
                stroke="#1E293B"
                strokeWidth="5"
                strokeLinecap="round"
              />
              {/* Switch Enclosure */}
              <rect
                x="15"
                y="236"
                width="48"
                height="58"
                rx="3"
                fill="#F8FAFC"
                stroke="#0F172A"
                strokeWidth="1.75"
              />
              <rect
                x="24"
                y="246"
                width="30"
                height="38"
                rx="2"
                fill="#FFFFFF"
                stroke="#94A3B8"
                strokeWidth="1"
              />
              {/* Push Button */}
              <circle
                cx="39"
                cy="265"
                r="11"
                fill={pumpOn ? '#059669' : '#DC2626'}
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              <text
                x="72"
                y="269"
                textAnchor="start"
                fill={pumpOn ? '#059669' : '#475569'}
                fontSize="9.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {pumpOn ? 'ON' : 'OFF'}
              </text>
            </g>

            {/* Pompa Air (02) */}
            <g
              style={{ opacity: getDimOpacity('pump') }}
              onClick={() => onSelectComponent('pump')}
              className="cursor-pointer"
            >
              {/* Mounting Feet */}
              <rect x="76" y="432" width="60" height="12" fill="#0284C7" stroke="#0F172A" strokeWidth="1.4" />
              <rect x="164" y="432" width="52" height="12" fill="#0284C7" stroke="#0F172A" strokeWidth="1.4" />
              {/* Motor Housing */}
              <rect
                x="60"
                y="366"
                width="102"
                height="66"
                rx="6"
                fill="#0284C7"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              {/* Terminal Top Box */}
              <rect
                x="96"
                y="354"
                width="44"
                height="12"
                rx="1.5"
                fill="#38BDF8"
                stroke="#0F172A"
                strokeWidth="1.4"
              />
              {/* Minimalist Cooling Fins */}
              <line x1="78" y1="378" x2="148" y2="378" stroke="#0F172A" strokeWidth="1.2" />
              <line x1="78" y1="389" x2="148" y2="389" stroke="#0F172A" strokeWidth="1.2" />
              <line x1="78" y1="400" x2="148" y2="400" stroke="#0F172A" strokeWidth="1.2" />
              <line x1="78" y1="411" x2="148" y2="411" stroke="#0F172A" strokeWidth="1.2" />
              <line x1="78" y1="422" x2="148" y2="422" stroke="#0F172A" strokeWidth="1.2" />
              {/* Pump Volute & Discharge */}
              <path
                d="M 162 368 L 204 368 L 222 384 L 254 384 L 254 418 L 222 418 L 204 432 L 162 432 Z"
                fill="#38BDF8"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              {/* Impeller status ring */}
              <circle
                cx="188"
                cy="401"
                r="15"
                fill="#FFFFFF"
                fillOpacity="0.88"
                stroke="#0F172A"
                strokeWidth="1.2"
              />
              <path
                d="M 180 401 A 8 8 0 0 1 196 401"
                fill="none"
                stroke={pumpOn ? '#0284C7' : '#94A3B8'}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </g>

            {/* Upper Horizontal Test Pipework */}
            <g>
              {/* Pipe Segment 1: Pump to Ball Valve */}
              <rect
                x="254"
                y="391"
                width="90"
                height="22"
                fill="#BAE6FD"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              {/* Pipe Segment 2: Ball Valve to Coupling */}
              <rect
                x="432"
                y="391"
                width="24"
                height="22"
                fill="#BAE6FD"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              {/* Continuous Pipe Segment 3: Coupling through Flow Valve, Test Meter & Master Meter to Return Elbow */}
              <rect
                x="500"
                y="391"
                width="635"
                height="22"
                fill="#BAE6FD"
                stroke="#0F172A"
                strokeWidth="1.5"
              />

              {/* Minimalist Flange Collars matching attached image */}
              {[336, 444, 500, 704, 808, 888, 992, 1114].map((fx) => (
                <rect
                  key={fx}
                  x={fx}
                  y="385"
                  width="6"
                  height="34"
                  rx="1"
                  fill="#0284C7"
                  stroke="#0F172A"
                  strokeWidth="1.2"
                />
              ))}
            </g>

            {/* Right vertical return pipe into Ground Tank (structural) */}
            <g>
              {/* Elbow */}
              <path
                d="M 1126 389 L 1148 389 Q 1160 389 1160 401 L 1160 426 L 1136 426 L 1136 413 L 1126 413 Z"
                fill="#7DD3FC"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              {/* Vertical drop into Ground Tank */}
              <rect
                x="1136"
                y="426"
                width="22"
                height="249"
                fill="#BAE6FD"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              {/* Submerged sleeve collar */}
              <rect
                x="1132"
                y="652"
                width="30"
                height="12"
                rx="1"
                fill="#0284C7"
                stroke="#0F172A"
                strokeWidth="1.2"
              />
            </g>

            {/* Valve / Kran Pipa Utama (03) */}
            <g
              style={{ opacity: getDimOpacity('ball-valve') }}
              onClick={() => {
                onSelectComponent('ball-valve');
                onToggleBallValve();
              }}
              className="cursor-pointer"
            >
              <polygon
                points="344,384 412,384 432,391 432,413 412,420 344,420"
                fill="#1E293B"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              {/* Stem */}
              <rect x="382" y="364" width="12" height="20" fill="#CBD5E1" stroke="#0F172A" strokeWidth="1.2" />
              {/* Lever Handle (Horizontal = Open, Vertical = Closed) */}
              {ballValveOpen ? (
                <rect
                  x="342"
                  y="356"
                  width="48"
                  height="8"
                  rx="2"
                  fill="#DC2626"
                  stroke="#0F172A"
                  strokeWidth="1.3"
                />
              ) : (
                <rect
                  x="384"
                  y="318"
                  width="8"
                  height="46"
                  rx="2"
                  fill="#DC2626"
                  stroke="#0F172A"
                  strokeWidth="1.3"
                />
              )}
            </g>

            {/* Inline pipe sleeve (structural) */}
            <g>
              <rect
                x="456"
                y="387"
                width="44"
                height="30"
                rx="2"
                fill="#334155"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              <rect x="466" y="387" width="7" height="30" fill="#CBD5E1" stroke="#0F172A" strokeWidth="1" />
              <rect x="484" y="387" width="7" height="30" fill="#CBD5E1" stroke="#0F172A" strokeWidth="1" />
            </g>

            {/* Kran Pengatur Laju Alir (04) — Interactive Stem, Rotating Handwheel & Drag/Click */}
            <g
              style={{ opacity: getDimOpacity('gate-valve'), touchAction: 'none' }}
              onPointerDown={handleValvePointerDown}
              onPointerMove={handleValvePointerMove}
              onPointerUp={handleValvePointerUp}
              onPointerCancel={handleValvePointerCancel}
              data-testid="svg-gate-valve"
              className={isDraggingValve ? 'cursor-grabbing' : 'cursor-ew-resize'}
            >
              {/* Generous invisible hit area for effortless grab */}
              <rect x="570" y="346" width="72" height="46" fill="transparent" />
              {/* Valve Stem extending proportionally as valve opens */}
              <rect
                x="600"
                y={381 - stemLift}
                width="12"
                height={10 + stemLift}
                fill="#94A3B8"
                stroke="#0F172A"
                strokeWidth="1.2"
              />
              {/* Orange-Red Multi-Spoke Handwheel */}
              <rect
                x="576"
                y={372 - stemLift}
                width="60"
                height="9"
                rx="4.5"
                fill={valveOpeningPercent === 0 ? '#DC2626' : '#EA580C'}
                stroke="#0F172A"
                strokeWidth="1.4"
              />
              {/* Rotating handwheel spokes */}
              {wheelSpokeOffsets.map((spoke, idx) => (
                <line
                  key={`spoke-${idx}`}
                  x1={spoke.x}
                  y1={372 - stemLift}
                  x2={spoke.x}
                  y2={381 - stemLift}
                  stroke="#0F172A"
                  strokeWidth="1.25"
                />
              ))}
              {/* Regime & opening readout placed beside handwheel clear of the vertical 04 leader line */}
              <text
                x="644"
                y={379 - stemLift}
                textAnchor="start"
                fill={valveOpeningPercent === 0 ? '#B91C1C' : '#334155'}
                fontSize="9.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {hydraulic.activeRegime ?? 'TUTUP'} · {valveOpeningPercent}%
              </text>
            </g>

            {/* Meter Air Uji (06) sitting atop pipe */}
            <g
              style={{ opacity: getDimOpacity('test-meter') }}
              onClick={() => onSelectComponent('test-meter')}
              className="cursor-pointer"
            >
              <rect
                x="724"
                y="370"
                width="70"
                height="21"
                rx="2"
                fill="#0284C7"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              <ellipse
                cx="759"
                cy="370"
                rx="32"
                ry="6"
                fill="#FDE047"
                stroke="#0F172A"
                strokeWidth="1.4"
              />
              {/* Flow arrow */}
              <path
                d="M 744 381 L 774 381 M 768 377.5 L 774 381 L 768 384.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Master Meter Reference (07) sitting atop pipe */}
            <g
              style={{ opacity: getDimOpacity('master-meter') }}
              onClick={() => onSelectComponent('master-meter')}
              className="cursor-pointer"
            >
              <rect
                x="905"
                y="366"
                width="74"
                height="25"
                rx="2"
                fill="#0F172A"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              {/* Signature Red Stripe near base */}
              <rect x="906" y="384" width="72" height="3.5" fill="#DC2626" />
              {/* Digital LCD Reading Window */}
              <rect x="913" y="369" width="58" height="13" rx="1.5" fill="#ECFEFF" />
              <text
                x="942"
                y="378.5"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="8.5"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                {hydraulic.flowRateLph.toLocaleString('id-ID')} L/h
              </text>
            </g>
          </g>
        )}

        {/* Reference-mode cleanup: mask baked-in duplicate PNG labels and provide interactive apparatus targets */}
        {visualMode === 'reference' && (
          <g>
            {/* Seamless background-matched masks over baked-in reference text so only unified 01–08 labels appear */}
            <g className="pointer-events-none">
              {/* Sumber Listrik */}
              <rect x="8" y="198" width="148" height="28" fill="#FFFFFF" />
              {/* Pompa Air */}
              <rect x="94" y="312" width="112" height="30" fill="#FFFFFF" />
              {/* Valve/Kran pipa utama */}
              <rect x="290" y="312" width="182" height="30" fill="#FFFFFF" />
              {/* Kran Pengatur Laju Alir */}
              <rect x="516" y="314" width="170" height="30" fill="#FFFFFF" />
              {/* Meter Air Uji */}
              <rect x="714" y="312" width="98" height="30" fill="#FFFFFF" />
              {/* Master Meter */}
              <rect x="884" y="312" width="106" height="28" fill="#FFFFFF" />
              {/* Pipa penghubung */}
              <rect x="458" y="618" width="134" height="28" fill="#6B6A66" />
              {/* Ground Tank */}
              <rect x="1004" y="600" width="102" height="28" fill="#27BCF7" />
            </g>

            {/* Interactive Switch Box hit target in Reference Mode */}
            <rect
              x="10"
              y="230"
              width="60"
              height="70"
              fill="transparent"
              className="cursor-pointer"
              onClick={() => {
                onSelectComponent('switch-box');
                onTogglePump();
              }}
            />

            {/* Interactive Main Ball Valve hit target in Reference Mode */}
            <rect
              x="340"
              y="344"
              width="96"
              height="74"
              fill="transparent"
              className="cursor-pointer"
              onClick={() => {
                onSelectComponent('ball-valve');
                onToggleBallValve();
              }}
            />

            {/* Interactive Kran Pengatur Laju Alir hit target + live opening readout in Reference Mode */}
            <g
              style={{ touchAction: 'none' }}
              onPointerDown={handleValvePointerDown}
              onPointerMove={handleValvePointerMove}
              onPointerUp={handleValvePointerUp}
              onPointerCancel={handleValvePointerCancel}
              className={isDraggingValve ? 'cursor-grabbing' : 'cursor-ew-resize'}
            >
              <rect x="570" y="348" width="72" height="48" fill="transparent" />
              <text
                x="644"
                y="372"
                textAnchor="start"
                fill={valveOpeningPercent === 0 ? '#B91C1C' : '#334155'}
                fontSize="9.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {hydraulic.activeRegime ?? 'TUTUP'} · {valveOpeningPercent}%
              </text>
            </g>
          </g>
        )}

        {/* Hydraulic Flow Visualization Overlay (works in BOTH Minimalist & Reference modes!) */}
        {(() => {
          const pipeY = visualMode === 'reference' ? 396 : 402;
          const suctionY = visualMode === 'reference' ? 663 : 658;
          const returnX = visualMode === 'reference' ? 1145 : 1147;
          const suctionStopY = visualMode === 'reference' ? 506 : 512;

          return (
            <g className="pointer-events-none">
              {/* Suction flow from Ground Tank right -> left -> up to pump */}
              {hydraulic.suctionActive && (
                <path
                  d={`M 910 ${suctionY} L 128 ${suctionY} Q 123 ${suctionY} 123 ${suctionY - 6} L 123 ${suctionStopY}`}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="4"
                  strokeLinecap="round"
                  className={flowClass}
                />
              )}

              {/* Upstream pipe from pump to Ball Valve */}
              {hydraulic.upstreamActive && (
                <line
                  x1="256"
                  y1={pipeY}
                  x2="342"
                  y2={pipeY}
                  stroke={hydraulic.blockedAt === 'ball-valve' ? '#DC2626' : '#0284C7'}
                  strokeWidth="4"
                  className={hydraulic.blockedAt === 'ball-valve' ? '' : flowClass}
                />
              )}

              {/* Midstream pipe from Ball Valve to Gate Valve when blocked at Gate Valve */}
              {hydraulic.midstreamActive && hydraulic.blockedAt === 'gate-valve' && (
                <line
                  x1="432"
                  y1={pipeY}
                  x2="604"
                  y2={pipeY}
                  stroke="#DC2626"
                  strokeWidth="4"
                />
              )}

              {/* Blocked barrier sign at Ball Valve */}
              {hydraulic.blockedAt === 'ball-valve' && (
                <g transform={`translate(344, ${pipeY})`}>
                  <line x1="0" y1="-15" x2="0" y2="15" stroke="#DC2626" strokeWidth="3" />
                  <rect x="-48" y="-36" width="96" height="18" rx="2" fill="#FEF2F2" stroke="#DC2626" strokeWidth="1" />
                  <text
                    x="0"
                    y="-24"
                    textAnchor="middle"
                    fill="#B91C1C"
                    fontSize="9"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    TERTAHAN 2.4 bar
                  </text>
                </g>
              )}

              {/* Blocked barrier sign at Gate Valve (0%) */}
              {hydraulic.blockedAt === 'gate-valve' && (
                <g transform={`translate(606, ${pipeY})`}>
                  <line x1="0" y1="-15" x2="0" y2="15" stroke="#DC2626" strokeWidth="3" />
                  <rect x="-50" y="18" width="100" height="18" rx="2" fill="#FEF2F2" stroke="#DC2626" strokeWidth="1" />
                  <text
                    x="0"
                    y="30"
                    textAnchor="middle"
                    fill="#B91C1C"
                    fontSize="9"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    TERTAHAN 2.4 bar
                  </text>
                </g>
              )}

              {/* Downstream flow through meters & return pipe to Ground Tank */}
              {hydraulic.downstreamActive && (
                <g>
                  <path
                    d={`M 432 ${pipeY} L ${returnX - 9} ${pipeY} Q ${returnX} ${pipeY} ${returnX} ${pipeY + 9} L ${returnX} 668`}
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth="4"
                    strokeLinecap="round"
                    className={flowClass}
                  />
                  {/* Crisp flow direction arrows */}
                  <line
                    x1="274"
                    y1={pipeY + 28}
                    x2="316"
                    y2={pipeY + 28}
                    stroke="#0284C7"
                    strokeWidth="1.6"
                    markerEnd="url(#flow-arrow)"
                  />
                  <line
                    x1="826"
                    y1={pipeY + 28}
                    x2="868"
                    y2={pipeY + 28}
                    stroke="#0284C7"
                    strokeWidth="1.6"
                    markerEnd="url(#flow-arrow)"
                  />
                  <line
                    x1={returnX - 31}
                    y1="472"
                    x2={returnX - 31}
                    y2="510"
                    stroke="#0284C7"
                    strokeWidth="1.6"
                    markerEnd="url(#flow-arrow)"
                  />
                </g>
              )}
            </g>
          );
        })()}

        {/* Minimalist Technical Leader Lines & Anchors */}
        {showCallouts && (
          <g>
            {INSTALLATION_COMPONENTS.map((comp) => {
              const isSelected = selectedId === comp.id;
              const isStageFocus = highlightedIds.includes(comp.id);
              const anchor = getEffectiveAnchor(comp, visualMode);
              const strokeColor = isSelected
                ? '#0F172A'
                : isStageFocus
                  ? '#0284C7'
                  : '#64748B';

              return (
                <g key={comp.id}>
                  <path
                    d={buildLeaderPath(comp, visualMode)}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isSelected ? '1.8' : '1.15'}
                  />
                  <circle
                    cx={anchor.x}
                    cy={anchor.y}
                    r={isSelected ? '4.5' : '3.4'}
                    fill={isSelected ? '#DC2626' : '#FFFFFF'}
                    stroke={strokeColor}
                    strokeWidth="1.6"
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* Export-Only Static Labels */}
        <g data-export-only="true" display="none">
          {INSTALLATION_COMPONENTS.map((comp) => (
            <g
              key={`export-${comp.id}`}
              transform={`translate(${comp.labelPos.x}, ${comp.labelPos.y})`}
            >
              <rect
                x="-70"
                y="-14"
                width="140"
                height="26"
                rx="3"
                fill="#FFFFFF"
                stroke="#334155"
                strokeWidth="1.1"
              />
              <text
                x="0"
                y="3"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="10"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {comp.code} · {comp.shortLabel}
              </text>
            </g>
          ))}
        </g>
      </svg>

      {/* Accessible Interactive HTML Callout Buttons aligned identically to SVG labelPos */}
      {showCallouts && (
        <div className="pointer-events-none absolute inset-0 z-[2]">
          {INSTALLATION_COMPONENTS.map((comp) => {
            const isSelected = selectedId === comp.id;
            const isStageFocus = highlightedIds.includes(comp.id);
            const leftPct = (comp.labelPos.x / 1200) * 100;
            const topPct = (comp.labelPos.y / 675) * 100;

            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => onSelectComponent(comp.id)}
                aria-label={`Pilih komponen ${comp.code}: ${comp.name}`}
                aria-pressed={isSelected}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded border px-1.5 py-0.5 text-[10px] font-medium leading-none transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 md:px-2 md:py-1 md:text-[11px] ${
                  isSelected
                    ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                    : isStageFocus
                      ? 'border-sky-600 bg-sky-50 text-sky-950 hover:bg-sky-100'
                      : 'border-slate-300 bg-white/95 text-slate-800 hover:border-slate-500 hover:bg-slate-50'
                }`}
              >
                <span className="font-mono tabular-nums font-semibold">
                  {comp.code}
                </span>
                <span className="mx-1 hidden opacity-40 md:inline" aria-hidden="true">
                  ·
                </span>
                <span className="hidden md:inline">{comp.shortLabel}</span>
              </button>
            );
          })}
        </div>
      )}
      {/* Accessible Interactive Bench Valve Control aligned under Kran Pengatur Laju Alir */}
      <div
        data-testid="diagram-gate-valve-control"
        style={{ left: '50.5%', top: '73.2%' }}
        className="no-print pointer-events-auto absolute z-[3] flex -translate-x-1/2 -translate-y-1/2 items-center rounded border border-slate-300 bg-white/95 shadow-xs"
        role="group"
        aria-label="Kontrol langsung bukaan Kran Pengatur Laju Alir"
      >
        <button
          type="button"
          onClick={() => {
            onSelectComponent('gate-valve');
            onChangeValveOpening(clampValveOpening(valveOpeningPercent - 5));
          }}
          disabled={valveOpeningPercent <= 0}
          aria-label="Kecilkan bukaan kran pengatur"
          className="flex h-6 w-6 items-center justify-center border-r border-slate-200 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-sky-600 md:h-7 md:w-7"
        >
          −
        </button>
        <button
          type="button"
          onClick={() => {
            onSelectComponent('gate-valve');
            onChangeValveOpening(getNextValvePresetOpening(valveOpeningPercent));
          }}
          aria-label={`Putar kran pengatur laju alir, bukaan saat ini ${valveOpeningPercent} persen`}
          title="Klik untuk ganti preset Q₁ / Q₂ / Q₃ / Tutup atau geser roda kran"
          className="flex h-6 items-center gap-1 px-2 font-mono text-[10px] font-semibold tabular-nums text-slate-900 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-sky-600 md:h-7 md:px-2.5 md:text-[11px]"
        >
          <span className="hidden text-slate-500 md:inline">Bukaan</span>
          <span>{valveOpeningPercent}%</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onSelectComponent('gate-valve');
            onChangeValveOpening(clampValveOpening(valveOpeningPercent + 5));
          }}
          disabled={valveOpeningPercent >= 100}
          aria-label="Besarkan bukaan kran pengatur"
          className="flex h-6 w-6 items-center justify-center border-l border-slate-200 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-sky-600 md:h-7 md:w-7"
        >
          +
        </button>
      </div>
    </div>
  );
};
