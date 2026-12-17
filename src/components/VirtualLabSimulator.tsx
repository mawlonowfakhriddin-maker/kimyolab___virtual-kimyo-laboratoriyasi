import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Atom,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  FlaskConical,
  Minus,
  Move,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Send,
  ShieldCheck,
  Snowflake,
  Thermometer,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  REAGENTS,
  type GradeConfigData,
  type ReactionOutcome,
  type Reagent,
} from '../data/chemistryData';
import {
  findAnyReagentById,
  findAnyReactionOutcome,
  getCatalogElement,
  getCatalogIndexFromId,
  getCatalogPage,
  getNitrogenThermalProfile,
  getReactionProducts,
  PERIODIC_ELEMENTS_118,
  searchCatalogElements,
  TOTAL_CATALOG_ELEMENTS,
} from '../data/elementCatalog';
import {
  TemperatureTimeChart,
  type TemperatureDataPoint,
} from './TemperatureTimeChart';

interface VirtualLabSimulatorProps {
  activeGrade: number;
  gradeConfig: GradeConfigData;
  canSubmit: boolean;
  onSubmitExperiment: (payload: {
    reagentIds: string[];
    reactionTitle: string;
    reactionFormula: string;
    temperatureC: number;
    safetyLevel: 'safe' | 'caution' | 'hazard_blocked';
    observationNote: string;
  }) => Promise<void>;
}

type MassUnit = 'mg' | 'g' | 'kg';

interface SelectedReagentEntry {
  id: string;
  amount: number;
  unit: MassUnit;
  grams: number;
}

interface PouringAnimationState {
  key: number;
  reagent: Reagent;
  entry: SelectedReagentEntry;
  formula: string;
  name: string;
  amountLabel: string;
  color: string;
  isSolid: boolean;
  isGas: boolean;
}

interface LabSnapshot {
  selectedEntries: SelectedReagentEntry[];
  temperatureC: number;
  flamePower: number;
  flaskPos: { x: number; y: number };
  evaporationLevel: number;
  freezeLevel: number;
  isShattered: boolean;
  meltLevel: number;
}

const SAFETY_LABELS: Record<
  'safe' | 'caution' | 'hazard_blocked',
  { label: string; textClass: string; bgClass: string; borderClass: string }
> = {
  safe: {
    label: '● Xavfsiz simulyatsiya',
    textClass: 'text-emerald-800',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
  },
  caution: {
    label: '▲ Ehtiyotkorlik talab qilinadi',
    textClass: 'text-amber-800',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
  },
  hazard_blocked: {
    label: '✖ Xavfli reaksiya himoyalangan',
    textClass: 'text-rose-800',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-200',
  },
};

function formatAmount(amount: number, unit: MassUnit): string {
  if (unit === 'mg') return `${amount.toFixed(1)} mg`;
  if (unit === 'kg') return `${Number(amount.toFixed(3))} kg`;
  return `${Number(amount.toFixed(2))} g`;
}

function tempToFlamePower(tempC: number): number {
  if (tempC <= 25) return 0;
  if (tempC <= 120) {
    return Math.round(8 + ((tempC - 26) / 94) * 22);
  }
  if (tempC <= 700) {
    return Math.round(30 + ((tempC - 120) / 580) * 35);
  }
  return Math.min(100, Math.round(65 + ((tempC - 700) / 1300) * 35));
}

function flamePowerToTemp(power: number): number {
  const p = Math.min(100, Math.max(0, power));
  if (p <= 0) return 22;
  if (p <= 30) {
    return Math.round(35 + (p / 30) * 85);
  }
  if (p <= 65) {
    return Math.round(120 + ((p - 30) / 35) * 580);
  }
  return Math.round(700 + ((p - 65) / 35) * 1300);
}

function formatGramsSmart(grams: number): string {
  if (grams <= 0) return '0.0 g';
  if (grams < 1) return `${(grams * 1000).toFixed(1)} mg`;
  if (grams >= 1000) return `${(grams / 1000).toFixed(2)} kg`;
  return `${grams.toFixed(1)} g`;
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  return null;
}

function blendHexColors(hexA: string, hexB: string, t: number): string {
  const clamped = Math.min(1, Math.max(0, t));
  const rgbA = parseHexRgb(hexA);
  const rgbB = parseHexRgb(hexB);
  if (!rgbA || !rgbB) return hexB;
  const r = Math.round(rgbA[0] + (rgbB[0] - rgbA[0]) * clamped);
  const g = Math.round(rgbA[1] + (rgbB[1] - rgbA[1]) * clamped);
  const b = Math.round(rgbA[2] + (rgbB[2] - rgbA[2]) * clamped);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function getDistinctSwirlColor(hex: string, index: number): string {
  const lower = hex.trim().toLowerCase();
  if (
    lower === '#ffffff' ||
    lower === '#f8fafc' ||
    lower === '#f1f5f9' ||
    lower === '#e0f2fe'
  ) {
    return index % 2 === 0 ? '#94A3B8' : '#38BDF8';
  }
  return hex;
}

function buildEntryFromGrams(id: string, grams: number): SelectedReagentEntry {
  const clamped = Number(Math.min(100000, Math.max(0, grams)).toFixed(3));
  if (clamped > 0 && clamped < 1) {
    return {
      id,
      amount: Number((clamped * 1000).toFixed(1)),
      unit: 'mg',
      grams: clamped,
    };
  }
  if (clamped >= 1000) {
    return {
      id,
      amount: Number((clamped / 1000).toFixed(3)),
      unit: 'kg',
      grams: clamped,
    };
  }
  return {
    id,
    amount: Number(clamped.toFixed(1)),
    unit: 'g',
    grams: clamped,
  };
}

export function VirtualLabSimulator({
  activeGrade,
  gradeConfig,
  canSubmit,
  onSubmitExperiment,
}: VirtualLabSimulatorProps) {
  const [selectedEntries, setSelectedEntries] = useState<SelectedReagentEntry[]>([]);
  const [temperatureC, setTemperatureC] = useState<number>(22);
  const [flamePower, setFlamePower] = useState<number>(0);
  const [flaskPos, setFlaskPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [flaskSway, setFlaskSway] = useState<number>(0);
  const [swirlMode, setSwirlMode] = useState<'off' | 'pulse' | 'auto'>('off');
  const [swirlBoost, setSwirlBoost] = useState<'normal' | 'strong' | 'hyper'>('hyper');
  const [mixProgress, setMixProgress] = useState<number>(1);
  const [mixVortexPhase, setMixVortexPhase] = useState<number>(0);
  const [isDraggingFlask, setIsDraggingFlask] = useState<boolean>(false);
  const [isDraggingDial, setIsDraggingDial] = useState<boolean>(false);
  const [offFlameTemp, setOffFlameTemp] = useState<number | null>(null);
  const [handPos, setHandPos] = useState<{ x: number; y: number } | null>(null);
  const [isHandPressing, setIsHandPressing] = useState<boolean>(false);
  const [handBurnLevel, setHandBurnLevel] = useState<number>(0);
  const [handBurnTemp, setHandBurnTemp] = useState<number>(22);
  const [handBurnSource, setHandBurnSource] = useState<'flame' | 'molten' | 'flask' | null>(null);
  const [observationNote, setObservationNote] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Evaporation state: 0 = full liquid, 1 = completely evaporated
  const [evaporationLevel, setEvaporationLevel] = useState<number>(0);
  // Freezing state: 0 = liquid, 1 = solid ice; isShattered triggers at -273°C
  const [freezeLevel, setFreezeLevel] = useState<number>(0);
  const [isShattered, setIsShattered] = useState<boolean>(false);
  // Melting state at ~1000°C: 0 = intact glass, 1 = melted molten puddle
  const [meltLevel, setMeltLevel] = useState<number>(0);
  // Cryo shatter cinematic stage: bright flash ("porlab") -> black screen -> slow fade away
  const [cryoStage, setCryoStage] = useState<'none' | 'flash' | 'blackout' | 'fading'>('none');

  const [pouring, setPouring] = useState<PouringAnimationState | null>(null);
  const [pourPhase, setPourPhase] = useState<'idle' | 'ready' | 'pouring' | 'exiting'>(
    'idle',
  );
  const [beakerPos, setBeakerPos] = useState<{ x: number; y: number }>({ x: 252, y: 92 });
  const [isDraggingBeaker, setIsDraggingBeaker] = useState<boolean>(false);
  const [sessionPouredGrams, setSessionPouredGrams] = useState<number>(0);

  const [historyStack, setHistoryStack] = useState<LabSnapshot[]>([]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [shelfTab, setShelfTab] = useState<'grade' | 'periodic' | 'million'>('grade');
  const [catalogQuery, setCatalogQuery] = useState<string>('');
  const [catalogPage, setCatalogPage] = useState<number>(1);
  const [jumpInput, setJumpInput] = useState<string>('');
  const [highlightedElementId, setHighlightedElementId] = useState<string | null>(null);
  const elementCardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const flaskDragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const flaskPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const flaskSwayRef = useRef<number>(0);
  const lastFlaskClientXRef = useRef<number | null>(null);
  const swirlPulseRef = useRef<{ startMs: number; amp: number; dir: number }>({
    startMs: 0,
    amp: 14,
    dir: 1,
  });
  const sessionPouredRef = useRef<number>(0);
  const pourTicksRef = useRef<number>(0);
  const hasPushedPourSnapshotRef = useRef<boolean>(false);
  const timersRef = useRef<number[]>([]);
  const cryoTimersRef = useRef<number[]>([]);
  const prevShatteredRef = useRef<boolean>(false);
  const isDraggingSliderRef = useRef<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const handPosRef = useRef<{ x: number; y: number } | null>(null);
  const handPointerTypeRef = useRef<string>('mouse');
  const touchHideTimerRef = useRef<number | null>(null);
  const lastBurnAudioMsRef = useRef<number>(0);
  const prevBurnLevelRef = useRef<number>(0);

  const [tempHistory, setTempHistory] = useState<TemperatureDataPoint[]>([
    { timeLabel: '0s', elapsedSec: 0, targetTemp: 22, effectiveTemp: 22 },
  ]);
  const elapsedSecRef = useRef<number>(0);
  const latestTempsRef = useRef<{ targetTemp: number; effectiveTemp: number }>({
    targetTemp: 22,
    effectiveTemp: 22,
  });

  const ensureAudioContext = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  };

  const clearPourTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  const clearCryoTimers = () => {
    cryoTimersRef.current.forEach((t) => window.clearTimeout(t));
    cryoTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearPourTimers();
      clearCryoTimers();
      if (touchHideTimerRef.current !== null) {
        window.clearTimeout(touchHideTimerRef.current);
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => undefined);
      }
    };
  }, []);

  const handleSelectReagentForPour = (reagent: Reagent) => {
    ensureAudioContext();
    clearPourTimers();
    const pourColor =
      reagent.liquidColor === '#FFFFFF' || reagent.liquidColor === '#F8FAFC'
        ? '#CBD5E1'
        : reagent.liquidColor;

    sessionPouredRef.current = 0;
    pourTicksRef.current = 0;
    hasPushedPourSnapshotRef.current = false;
    setSessionPouredGrams(0);
    setIsDraggingBeaker(false);
    setBeakerPos({ x: 252, y: 92 });
    setPouring({
      key: Date.now(),
      reagent,
      entry: buildEntryFromGrams(reagent.id, 0),
      formula: reagent.formula,
      name: reagent.name,
      amountLabel: '0.0 g',
      color: pourColor,
      isSolid: reagent.state === 'Qattiq' || reagent.state === 'Metall',
      isGas: reagent.state === 'Gaz',
    });
    setPourPhase('ready');
    setSubmitSuccess(false);
  };

  const runPourAnimationOnly = (
    reagent: Reagent,
    entry: SelectedReagentEntry,
    amountLabel: string,
  ) => {
    clearPourTimers();
    const pourColor =
      reagent.liquidColor === '#FFFFFF' || reagent.liquidColor === '#F8FAFC'
        ? '#CBD5E1'
        : reagent.liquidColor;

    setBeakerPos({ x: 196, y: 42 });
    setIsDraggingBeaker(false);
    setPouring({
      key: Date.now(),
      reagent,
      entry,
      formula: reagent.formula,
      name: reagent.name,
      amountLabel,
      color: pourColor,
      isSolid: reagent.state === 'Qattiq' || reagent.state === 'Metall',
      isGas: reagent.state === 'Gaz',
    });
    setPourPhase('pouring');

    const t1 = window.setTimeout(() => setPourPhase('exiting'), 1150);
    const t2 = window.setTimeout(() => {
      setPourPhase('idle');
      setPouring(null);
      setBeakerPos({ x: 252, y: 92 });
    }, 1550);

    timersRef.current = [t1, t2];
  };

  const handleDismissPourVessel = () => {
    clearPourTimers();
    setIsDraggingBeaker(false);
    setPourPhase('idle');
    setPouring(null);
    setBeakerPos({ x: 252, y: 92 });
    sessionPouredRef.current = 0;
    setSessionPouredGrams(0);
  };

  const clientToSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 252, y: 92 };
    const rect = svg.getBoundingClientRect();
    const scale = Math.min(rect.width / 320, rect.height / 362);
    const renderedW = 320 * scale;
    const renderedH = 362 * scale;
    const offsetX = (rect.width - renderedW) / 2;
    const offsetY = (rect.height - renderedH) / 2;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  };

  const getRotatedFlaskMouth = (
    fPos: { x: number; y: number } = flaskPosRef.current,
    swayDeg: number = flaskSwayRef.current,
  ) => {
    const rad = (swayDeg * Math.PI) / 180;
    const pivotY = 224;
    const dy = 86 - pivotY;
    return {
      x: 140 + fPos.x + swayDeg * 0.45 - dy * Math.sin(rad),
      y: pivotY + fPos.y + dy * Math.cos(rad),
    };
  };

  const isOverPourZone = (
    pos: { x: number; y: number },
    fPos: { x: number; y: number } = flaskPosRef.current,
  ) => {
    const neck = getRotatedFlaskMouth(fPos, flaskSwayRef.current);
    const mouthX = neck.x + 44;
    const mouthY = neck.y - 24;
    return (
      pos.x >= mouthX - 48 &&
      pos.x <= mouthX + 48 &&
      pos.y >= mouthY - 40 &&
      pos.y <= mouthY + 44
    );
  };

  const updateHandPointer = (
    clientX: number,
    clientY: number,
    pointerType = 'mouse',
    pressing?: boolean,
  ) => {
    const pt = clientToSvgCoords(clientX, clientY);
    const clamped = {
      x: Math.min(314, Math.max(6, pt.x)),
      y: Math.min(354, Math.max(8, pt.y)),
    };
    handPointerTypeRef.current = pointerType;
    if (touchHideTimerRef.current !== null) {
      window.clearTimeout(touchHideTimerRef.current);
      touchHideTimerRef.current = null;
    }
    setHandPos(clamped);
    if (pressing !== undefined) {
      setIsHandPressing(pressing);
    }
    return pt;
  };

  const handleStagePointerLeave = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'mouse' && !isDraggingFlask && !isDraggingBeaker && !isDraggingDial) {
      setHandPos(null);
      setIsHandPressing(false);
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    setIsHandPressing(false);
    if (e.pointerType !== 'mouse') {
      if (touchHideTimerRef.current !== null) {
        window.clearTimeout(touchHideTimerRef.current);
      }
      touchHideTimerRef.current = window.setTimeout(() => {
        setHandPos(null);
        touchHideTimerRef.current = null;
      }, 2400);
    }
  };

  const handleBeakerPointerDown = (e: React.PointerEvent<SVGGElement>) => {
    if (!pouring || (pourPhase !== 'ready' && pourPhase !== 'pouring')) return;
    e.preventDefault();
    e.stopPropagation();
    ensureAudioContext();
    const pt = updateHandPointer(e.clientX, e.clientY, e.pointerType, true);
    dragOffsetRef.current = {
      dx: pt.x - beakerPos.x,
      dy: pt.y - beakerPos.y,
    };
    hasPushedPourSnapshotRef.current = false;
    setIsDraggingBeaker(true);
  };

  const handleFlaskPointerDown = (e: React.PointerEvent<SVGGElement>) => {
    e.preventDefault();
    e.stopPropagation();
    ensureAudioContext();
    const pt = updateHandPointer(e.clientX, e.clientY, e.pointerType, true);
    flaskDragOffsetRef.current = {
      dx: pt.x - flaskPos.x,
      dy: pt.y - flaskPos.y,
    };
    lastFlaskClientXRef.current = e.clientX;
    setIsDraggingFlask(true);
  };

  const swirlMaxAngle = swirlBoost === 'hyper' ? 24 : swirlBoost === 'strong' ? 19 : 14;

  const triggerSwirlPulse = (dir: -1 | 1, amp = swirlMaxAngle) => {
    ensureAudioContext();
    const clampedAmp = Math.min(swirlMaxAngle, Math.max(6, amp));
    swirlPulseRef.current = {
      startMs: performance.now(),
      amp: clampedAmp,
      dir,
    };
    setFlaskSway(dir * clampedAmp);
    setSwirlMode('pulse');
  };

  const updateSwayFromDialX = (svgX: number) => {
    const clampedX = Math.min(256, Math.max(64, svgX));
    const rawSway = Number((((clampedX - 160) / 96) * swirlMaxAngle).toFixed(1));
    setFlaskSway(Math.abs(rawSway) <= 0.8 ? 0 : rawSway);
  };

  const handleDialPointerDown = (e: React.PointerEvent<SVGGElement>) => {
    e.preventDefault();
    e.stopPropagation();
    ensureAudioContext();
    setSwirlMode('off');
    const pt = updateHandPointer(e.clientX, e.clientY, e.pointerType, true);
    updateSwayFromDialX(pt.x);
    setIsDraggingDial(true);
  };

  useEffect(() => {
    flaskPosRef.current = flaskPos;
  }, [flaskPos]);

  useEffect(() => {
    flaskSwayRef.current = flaskSway;
  }, [flaskSway]);

  useEffect(() => {
    handPosRef.current = handPos;
  }, [handPos]);

  useEffect(() => {
    if (swirlMode === 'off' || isDraggingDial) return;

    let rafId = 0;
    const startAutoMs = performance.now();

    const autoFreq = swirlBoost === 'hyper' ? 0.036 : swirlBoost === 'strong' ? 0.022 : 0.011;
    const autoAmp = swirlBoost === 'hyper' ? 23.5 : swirlBoost === 'strong' ? 18 : 13;
    const pulseFreq = swirlBoost === 'hyper' ? 24 : swirlBoost === 'strong' ? 16 : 10;
    const pulseDecay = swirlBoost === 'hyper' ? 1.25 : swirlBoost === 'strong' ? 1.6 : 2.1;

    const tick = (now: number) => {
      if (swirlMode === 'auto') {
        const val = Math.sin((now - startAutoMs) * autoFreq) * autoAmp;
        setFlaskSway(Number(val.toFixed(2)));
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (swirlMode === 'pulse') {
        const { startMs, amp, dir } = swirlPulseRef.current;
        const elapsed = (now - startMs) / 1000;
        const decay = Math.exp(-elapsed * pulseDecay);
        if (decay < 0.025) {
          setFlaskSway(0);
          setSwirlMode('off');
          return;
        }
        const val = dir * amp * decay * Math.cos(elapsed * pulseFreq);
        setFlaskSway(Number(val.toFixed(2)));
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [swirlMode, swirlBoost, isDraggingDial]);

  useEffect(() => {
    if (!isDraggingBeaker && !isDraggingFlask && !isDraggingDial) return;

    const onWinMove = (e: PointerEvent) => {
      const pt = updateHandPointer(e.clientX, e.clientY, e.pointerType, true);
      if (isDraggingBeaker && pouring) {
        const nextX = Math.min(286, Math.max(52, pt.x - dragOffsetRef.current.dx));
        const nextY = Math.min(232, Math.max(24, pt.y - dragOffsetRef.current.dy));
        const nextPos = { x: nextX, y: nextY };
        setBeakerPos(nextPos);
        if (isOverPourZone(nextPos)) {
          setPourPhase((prev) => (prev !== 'pouring' ? 'pouring' : prev));
        } else {
          setPourPhase((prev) => (prev === 'pouring' ? 'ready' : prev));
        }
      }
      if (isDraggingFlask) {
        const nextFx = Math.min(92, Math.max(-52, pt.x - flaskDragOffsetRef.current.dx));
        const nextFy = Math.min(74, Math.max(-56, pt.y - flaskDragOffsetRef.current.dy));
        setFlaskPos({ x: nextFx, y: nextFy });
        if (lastFlaskClientXRef.current !== null && swirlMode !== 'auto') {
          const dx = e.clientX - lastFlaskClientXRef.current;
          const mult = swirlBoost === 'hyper' ? 1.35 : swirlBoost === 'strong' ? 0.95 : 0.6;
          const handTilt = Math.max(-swirlMaxAngle, Math.min(swirlMaxAngle, dx * mult));
          setSwirlMode('off');
          setFlaskSway(Number(handTilt.toFixed(1)));
        }
        lastFlaskClientXRef.current = e.clientX;
      }
      if (isDraggingDial) {
        updateSwayFromDialX(pt.x);
      }
    };

    const onWinUp = (e: PointerEvent) => {
      setIsHandPressing(false);
      if (e.pointerType !== 'mouse') {
        if (touchHideTimerRef.current !== null) {
          window.clearTimeout(touchHideTimerRef.current);
        }
        touchHideTimerRef.current = window.setTimeout(() => {
          setHandPos(null);
          touchHideTimerRef.current = null;
        }, 2400);
      }
      if (isDraggingBeaker) {
        setIsDraggingBeaker(false);
        setPourPhase((prev) => (prev === 'pouring' ? 'ready' : prev));
        setBeakerPos({ x: 252, y: 92 });
      }
      if (isDraggingFlask) {
        setIsDraggingFlask(false);
        lastFlaskClientXRef.current = null;
        setFlaskPos((prev) =>
          Math.hypot(prev.x, prev.y) <= 18 ? { x: 0, y: 0 } : prev,
        );
        if (Math.abs(flaskSwayRef.current) > 1.5 && swirlMode !== 'auto') {
          triggerSwirlPulse(flaskSwayRef.current < 0 ? -1 : 1, Math.abs(flaskSwayRef.current));
        } else if (swirlMode !== 'auto') {
          setFlaskSway(0);
        }
      }
      if (isDraggingDial) {
        setIsDraggingDial(false);
        if (Math.abs(flaskSwayRef.current) > 1.5) {
          triggerSwirlPulse(flaskSwayRef.current < 0 ? -1 : 1, Math.abs(flaskSwayRef.current));
        } else {
          setFlaskSway(0);
        }
      }
    };

    window.addEventListener('pointermove', onWinMove);
    window.addEventListener('pointerup', onWinUp);
    window.addEventListener('pointercancel', onWinUp);
    return () => {
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinUp);
    };
  }, [isDraggingBeaker, isDraggingFlask, isDraggingDial, pouring, swirlMode, swirlBoost, swirlMaxAngle]);

  const isMelted = meltLevel >= 0.99;

  // Continuous manual pouring loop while the user holds the dragged beaker over the flask mouth
  useEffect(() => {
    if (pourPhase !== 'pouring' || !pouring || !isDraggingBeaker) {
      pourTicksRef.current = 0;
      return;
    }

    const activeReagent = pouring.reagent;
    if (!hasPushedPourSnapshotRef.current) {
      hasPushedPourSnapshotRef.current = true;
      pushSnapshot();
      const hasOtherReagent = selectedEntries.some(
        (e) => e.grams > 0 && e.id !== activeReagent.id,
      );
      if (hasOtherReagent) {
        setMixProgress(0.06);
      }
      if (
        activeReagent.state === 'Suyuqlik' ||
        activeReagent.state === 'Eritma'
      ) {
        setEvaporationLevel(0);
      }
      if (isShattered || isMelted) {
        clearCryoTimers();
        setCryoStage('none');
        setFreezeLevel(0);
        setIsShattered(false);
        setMeltLevel(0);
      }
      setSubmitSuccess(false);
    }

    const pourInterval = window.setInterval(() => {
      pourTicksRef.current += 1;
      const tick = pourTicksRef.current;
      const stepGrams =
        tick <= 10 ? 0.5 : tick <= 25 ? 1.5 : tick <= 50 ? 5.0 : 20.0;

      const nextSession = Math.min(
        100000,
        Number((sessionPouredRef.current + stepGrams).toFixed(3)),
      );
      sessionPouredRef.current = nextSession;
      setSessionPouredGrams(nextSession);

      setSelectedEntries((prev) => {
        const existing = prev.find((item) => item.id === activeReagent.id);
        const updatedGrams = Math.min(
          100000,
          Number(((existing?.grams ?? 0) + stepGrams).toFixed(3)),
        );
        const nextEntry = buildEntryFromGrams(activeReagent.id, updatedGrams);
        const filtered = prev.filter((item) => item.id !== activeReagent.id);
        const updated = [...filtered, nextEntry];
        return updated.length > 4 ? updated.slice(updated.length - 4) : updated;
      });
    }, 80);

    return () => window.clearInterval(pourInterval);
  }, [pourPhase, pouring, isDraggingBeaker, isShattered, isMelted]);

  const allowedReagents = useMemo(() => {
    const allowedSet = new Set(gradeConfig.allowedReagentIds);
    return REAGENTS.filter((r) => allowedSet.has(r.id));
  }, [gradeConfig.allowedReagentIds]);

  const selectedReagents = useMemo(
    () =>
      selectedEntries
        .map((entry) => {
          const reagent = findAnyReagentById(entry.id);
          return reagent ? { reagent, entry } : null;
        })
        .filter(
          (item): item is { reagent: Reagent; entry: SelectedReagentEntry } =>
            Boolean(item),
        ),
    [selectedEntries],
  );

  const activeReagentIds = useMemo(
    () =>
      selectedEntries
        .filter((e) => e.grams > 0)
        .map((e) => e.id),
    [selectedEntries],
  );
  const nonZeroCount = activeReagentIds.length;

  const hasLiquidInFlask = useMemo(
    () =>
      selectedReagents.some(
        ({ reagent, entry }) =>
          entry.grams > 0 &&
          (reagent.state === 'Suyuqlik' ||
            reagent.state === 'Eritma' ||
            reagent.state === 'Indikator'),
      ),
    [selectedReagents],
  );

  const hasSolidResidue = useMemo(
    () =>
      selectedReagents.some(
        ({ reagent, entry }) =>
          entry.grams > 0 &&
          (reagent.state === 'Qattiq' || reagent.state === 'Metall'),
      ),
    [selectedReagents],
  );

  const hasGasInFlask = useMemo(
    () =>
      selectedReagents.some(
        ({ reagent, entry }) => entry.grams > 0 && reagent.state === 'Gaz',
      ),
    [selectedReagents],
  );

  const isGasOnlyFlask =
    nonZeroCount > 0 && !hasLiquidInFlask && !hasSolidResidue && hasGasInFlask;
  const hasNitrogen = activeReagentIds.includes('cat_7');

  const reactionOutcome: ReactionOutcome | null = useMemo(
    () => findAnyReactionOutcome(activeReagentIds, temperatureC),
    [activeReagentIds, temperatureC],
  );

  const MILLION_PAGE_SIZE = 16;
  const MILLION_TOTAL_PAGES = Math.ceil(TOTAL_CATALOG_ELEMENTS / MILLION_PAGE_SIZE);

  const periodicReagents = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase().replace(/['’‘`ʻ]/g, '');
    return PERIODIC_ELEMENTS_118.filter((el) => {
      if (!q) return true;
      return (
        el.name.toLowerCase().replace(/['’‘`ʻ]/g, '').includes(q) ||
        el.symbol.toLowerCase().includes(q) ||
        el.category.toLowerCase().replace(/['’‘`ʻ]/g, '').includes(q) ||
        String(el.z) === q.replace(/^#/, '')
      );
    }).map((el) => getCatalogElement(el.z));
  }, [catalogQuery]);

  const globalSearchResults = useMemo(() => {
    const q = catalogQuery.trim();
    if (!q) return [];
    const lower = q.toLowerCase().replace(/['’‘`ʻ]/g, '');
    const matchingGrade = allowedReagents.filter(
      (r) =>
        r.name.toLowerCase().replace(/['’‘`ʻ]/g, '').includes(lower) ||
        r.formula.toLowerCase().replace(/['’‘`ʻ]/g, '').includes(lower),
    );
    const catalogMatches = searchCatalogElements(q, MILLION_PAGE_SIZE);
    const seen = new Set<string>();
    const combined: Reagent[] = [];
    for (const item of [...matchingGrade, ...catalogMatches]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        combined.push(item);
      }
      if (combined.length >= MILLION_PAGE_SIZE) break;
    }
    return combined;
  }, [catalogQuery, allowedReagents]);

  const waterReagent = useMemo(
    () => REAGENTS.find((r) => r.id === 'water'),
    [],
  );

  const jumpToCatalogElement = (target: Reagent) => {
    const catIdx = getCatalogIndexFromId(target.id);
    if (catIdx !== null) {
      const targetPage = Math.floor((catIdx - 1) / MILLION_PAGE_SIZE) + 1;
      setShelfTab('million');
      setCatalogQuery('');
      setCatalogPage(targetPage);
      setHighlightedElementId(target.id);
      window.setTimeout(() => {
        elementCardRefs.current[target.id]?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 60);
      return;
    }

    // If matched a curated reagent, highlight it in grade tab and scroll to it
    setShelfTab('grade');
    setCatalogQuery('');
    setHighlightedElementId(target.id);
    window.setTimeout(() => {
      elementCardRefs.current[target.id]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 60);
  };

  const isFlaskOffFlame =
    Math.abs(flaskPos.x) > 42 || flaskPos.y < -30 || flaskPos.y > 24;

  // When the user moves the flask off the burner flame while heating, it smoothly cools toward 22 °C
  useEffect(() => {
    if (!isFlaskOffFlame || temperatureC <= 22) {
      if (offFlameTemp !== null) {
        setOffFlameTemp(null);
      }
      return;
    }
    setOffFlameTemp((prev) => (prev === null ? temperatureC : prev));
    const coolTimer = window.setInterval(() => {
      setOffFlameTemp((prev) => {
        const current = prev ?? temperatureC;
        if (current <= 22.5) return 22;
        const step = Math.max(1.5, (current - 22) * 0.16);
        return Number(Math.max(22, current - step).toFixed(1));
      });
    }, 150);
    return () => window.clearInterval(coolTimer);
  }, [isFlaskOffFlame, temperatureC]);

  const vesselBaseTemp =
    isFlaskOffFlame && temperatureC > 22 ? (offFlameTemp ?? temperatureC) : temperatureC;

  const effectiveTemp = useMemo(() => {
    const raw = reactionOutcome ? vesselBaseTemp + reactionOutcome.deltaTemp : vesselBaseTemp;
    return Number(Math.max(-273, raw).toFixed(1));
  }, [reactionOutcome, vesselBaseTemp]);

  const nitrogenProfile = useMemo(
    () => (hasNitrogen ? getNitrogenThermalProfile(effectiveTemp) : null),
    [hasNitrogen, effectiveTemp],
  );

  useEffect(() => {
    latestTempsRef.current = { targetTemp: temperatureC, effectiveTemp };
    setTempHistory((prev) => {
      if (prev.length === 0) {
        return [
          {
            timeLabel: `${elapsedSecRef.current}s`,
            elapsedSec: elapsedSecRef.current,
            targetTemp: temperatureC,
            effectiveTemp,
          },
        ];
      }
      const last = prev[prev.length - 1];
      if (last.targetTemp === temperatureC && last.effectiveTemp === effectiveTemp) {
        return prev;
      }
      if (prev.length === 1) {
        elapsedSecRef.current = Math.max(1, elapsedSecRef.current + 1);
        return [
          ...prev,
          {
            timeLabel: `${elapsedSecRef.current}s`,
            elapsedSec: elapsedSecRef.current,
            targetTemp: temperatureC,
            effectiveTemp,
          },
        ];
      }
      if (last.elapsedSec === elapsedSecRef.current) {
        return [
          ...prev.slice(0, -1),
          {
            ...last,
            targetTemp: temperatureC,
            effectiveTemp,
          },
        ];
      }
      return [
        ...prev.slice(-44),
        {
          timeLabel: `${elapsedSecRef.current}s`,
          elapsedSec: elapsedSecRef.current,
          targetTemp: temperatureC,
          effectiveTemp,
        },
      ];
    });
  }, [temperatureC, effectiveTemp]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      elapsedSecRef.current += 1;
      const { targetTemp, effectiveTemp: eff } = latestTempsRef.current;
      setTempHistory((prev) => [
        ...prev.slice(-44),
        {
          timeLabel: `${elapsedSecRef.current}s`,
          elapsedSec: elapsedSecRef.current,
          targetTemp,
          effectiveTemp: eff,
        },
      ]);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleClearTempHistory = () => {
    elapsedSecRef.current = 0;
    setTempHistory([
      {
        timeLabel: '0s',
        elapsedSec: 0,
        targetTemp: temperatureC,
        effectiveTemp,
      },
    ]);
  };

  const kelvinTemp = useMemo(() => {
    return Math.max(0, Math.round(effectiveTemp + 273));
  }, [effectiveTemp]);

  const isMelting = vesselBaseTemp >= 1900 && meltLevel > 0.03 && !isMelted;
  const hasEvapProgress = evaporationLevel > 0;
  const hasFreezeProgress = freezeLevel > 0;
  const freezeCleared = freezeLevel <= 0.05;
  const evapReadyForFreeze = evaporationLevel <= 0.25;

  // Reversible Boiling Loss, Fast Evaporation & Condensation:
  // - At 100°C–200°C, boiling water gradually decreases little by little
  // - Above 200°C (up to 2000°C), liquid rapidly vaporizes until gone
  // - When Celsius is lowered below 100°C (or flask is moved off the burner), substance smoothly condenses back
  useEffect(() => {
    if (nonZeroCount === 0) {
      if (hasEvapProgress) setEvaporationLevel(0);
      return;
    }

    if (hasLiquidInFlask && (vesselBaseTemp > 200 || effectiveTemp > 200)) {
      if (!freezeCleared || isShattered) return;
      const interval = window.setInterval(() => {
        setEvaporationLevel((prev) => {
          if (prev >= 1) return 1;
          const activeHeat = Math.max(vesselBaseTemp, effectiveTemp);
          const factor = Math.min(1, Math.max(0, (activeHeat - 200) / 1800));
          const step = 0.018 + factor * 0.085;
          return Math.min(1, Number((prev + step).toFixed(4)));
        });
      }, 130);
      return () => window.clearInterval(interval);
    }

    if (hasLiquidInFlask && (vesselBaseTemp >= 100 || effectiveTemp >= 100)) {
      if (!freezeCleared || isShattered || isMelted) return;
      const boilInterval = window.setInterval(() => {
        setEvaporationLevel((prev) => {
          if (prev >= 1) return 1;
          const activeHeat = Math.max(vesselBaseTemp, effectiveTemp);
          const boilFactor = Math.min(1, Math.max(0, (activeHeat - 100) / 100));
          const step = 0.0045 + boilFactor * 0.0045;
          return Math.min(1, Number((prev + step).toFixed(4)));
        });
      }, 220);
      return () => window.clearInterval(boilInterval);
    }

    if (hasEvapProgress) {
      const condenseInterval = window.setInterval(() => {
        setEvaporationLevel((prev) => {
          const step = effectiveTemp <= 0 ? 0.095 : 0.06;
          if (prev <= step) return 0;
          return Number((prev - step).toFixed(4));
        });
      }, 90);
      return () => window.clearInterval(condenseInterval);
    }
  }, [
    nonZeroCount,
    hasLiquidInFlask,
    vesselBaseTemp,
    effectiveTemp,
    hasEvapProgress,
    freezeCleared,
    isShattered,
    isMelted,
  ]);

  // Flask Glass Melting at ~2000°C (melted shape persists when cooled so it freezes in its melted state)
  useEffect(() => {
    if (vesselBaseTemp >= 1900) {
      if (isShattered || !freezeCleared) return;
      const meltTimer = window.setInterval(() => {
        setMeltLevel((prev) => {
          if (prev >= 1) return 1;
          return Math.min(1, Number((prev + 0.048).toFixed(3)));
        });
      }, 110);
      return () => window.clearInterval(meltTimer);
    }

    // Only stiffen partial slight softening if not yet melted (< 0.25) and cooled
    if (meltLevel > 0 && meltLevel < 0.25 && vesselBaseTemp < 1200) {
      const coolTimer = window.setInterval(() => {
        setMeltLevel((prev) => {
          if (prev <= 0.04) return 0;
          return Number((prev - 0.05).toFixed(3));
        });
      }, 100);
      return () => window.clearInterval(coolTimer);
    }
  }, [vesselBaseTemp, meltLevel, freezeCleared, isShattered]);

  // Freezing (both intact AND melted flasks freeze in their current shape!) & -273°C Cryogenic Shatter
  useEffect(() => {
    if (effectiveTemp > -265 && isShattered) {
      clearCryoTimers();
      setCryoStage('none');
      setIsShattered(false);
    }

    const shouldThaw =
      hasNitrogen && isGasOnlyFlask ? effectiveTemp > -210 : effectiveTemp > 0;

    if (shouldThaw) {
      if (!hasFreezeProgress) return;
      const thawTimer = window.setInterval(() => {
        setFreezeLevel((prev) => {
          const step = temperatureC >= 500 ? 0.14 : 0.07;
          if (prev <= step) return 0;
          return Number((prev - step).toFixed(3));
        });
      }, 80);
      return () => window.clearInterval(thawTimer);
    }

    if ((!evapReadyForFreeze && meltLevel < 0.15) || isShattered) {
      return;
    }

    const canFreezeLiquid =
      (hasLiquidInFlask && evaporationLevel < 0.99) ||
      (hasNitrogen && isGasOnlyFlask && effectiveTemp <= -210 && evaporationLevel < 0.99);

    // Without liquid and unmelted, frost only builds at deep cryogenic temperatures;
    // If melted, the melted glass itself freezes immediately below 0°C!
    if (!canFreezeLiquid && meltLevel < 0.15 && effectiveTemp > -265) {
      if (!hasFreezeProgress) return;
      const clearFrostTimer = window.setInterval(() => {
        setFreezeLevel((prev) => {
          if (prev <= 0.05) return 0;
          return Number((prev - 0.06).toFixed(3));
        });
      }, 100);
      return () => window.clearInterval(clearFrostTimer);
    }

    const targetFreeze =
      effectiveTemp <= -270
        ? 1
        : Math.min(0.96, Math.max(0.22, Math.abs(effectiveTemp) / 140));

    const freezeTimer = window.setInterval(() => {
      setFreezeLevel((prev) => {
        const diff = targetFreeze - prev;
        if (Math.abs(diff) <= 0.028) {
          if (effectiveTemp <= -270 && targetFreeze >= 0.99) {
            setIsShattered(true);
          }
          return targetFreeze;
        }
        const step = diff > 0 ? 0.05 : -0.05;
        const next = Math.min(1, Math.max(0, Number((prev + step).toFixed(3))));
        if (effectiveTemp <= -270 && next >= 0.95) {
          setIsShattered(true);
        }
        return next;
      });
    }, 85);

    return () => window.clearInterval(freezeTimer);
  }, [
    effectiveTemp,
    temperatureC,
    hasLiquidInFlask,
    hasNitrogen,
    isGasOnlyFlask,
    evaporationLevel,
    hasFreezeProgress,
    meltLevel,
    evapReadyForFreeze,
    isShattered,
  ]);

  // Trigger "porlab -> oyna qoraysin -> asta-sekin yo'qolsin" on cryo shatter
  useEffect(() => {
    if (isShattered && !prevShatteredRef.current) {
      prevShatteredRef.current = true;
      clearCryoTimers();
      setCryoStage('flash');

      const t1 = window.setTimeout(() => setCryoStage('blackout'), 320);
      const t2 = window.setTimeout(() => setCryoStage('fading'), 1900);
      const t3 = window.setTimeout(() => setCryoStage('none'), 4400);
      cryoTimersRef.current = [t1, t2, t3];
    } else if (!isShattered) {
      prevShatteredRef.current = false;
    }
  }, [isShattered]);

  const isLiquidNitrogen =
    hasNitrogen && isGasOnlyFlask && effectiveTemp <= -196 && effectiveTemp > -210;
  const isSolidNitrogen =
    hasNitrogen && isGasOnlyFlask && effectiveTemp <= -210;
  const isGasVaporizing =
    nonZeroCount > 0 &&
    hasGasInFlask &&
    !isMelted &&
    !isShattered &&
    !(hasLiquidInFlask && evaporationLevel >= 0.99) &&
    !isSolidNitrogen;

  const isCompletelyVaporized =
    hasLiquidInFlask && effectiveTemp >= 900 && evaporationLevel >= 0.99;
  const isEvaporating =
    hasLiquidInFlask &&
    (vesselBaseTemp > 200 || effectiveTemp > 200) &&
    evaporationLevel < 1 &&
    !isMelted;
  const isFullyEvaporated = hasLiquidInFlask && evaporationLevel >= 0.99;
  const isBoiling =
    ((hasLiquidInFlask && (vesselBaseTemp >= 100 || effectiveTemp >= 100)) ||
      isLiquidNitrogen) &&
    !isFullyEvaporated &&
    !isMelted &&
    !isShattered &&
    freezeCleared;

  // Synthesized realistic bubbling ("biqir-biqir") sound while boiling at >= 100°C
  useEffect(() => {
    if (!isBoiling || !soundEnabled) return;

    let cancelled = false;
    let bubbleTimeout: number | undefined;

    const triggerBubblePop = () => {
      if (cancelled) return;
      const ctx = audioCtxRef.current;
      if (ctx && ctx.state === 'running') {
        try {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const baseFreq = 260 + Math.random() * 340;
          const endFreq = baseFreq * (1.85 + Math.random() * 0.7);
          const dur = 0.045 + Math.random() * 0.04;

          osc.type = 'sine';
          osc.frequency.setValueAtTime(baseFreq, now);
          osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.042, now + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + dur + 0.01);
        } catch {
          // Ignore transient audio scheduling errors
        }
      }

      const nextDelay = 75 + Math.random() * 115;
      bubbleTimeout = window.setTimeout(triggerBubblePop, nextDelay);
    };

    bubbleTimeout = window.setTimeout(triggerBubblePop, 60);
    return () => {
      cancelled = true;
      if (bubbleTimeout !== undefined) {
        window.clearTimeout(bubbleTimeout);
      }
    };
  }, [isBoiling, soundEnabled]);

  const isSwirlingActive =
    swirlMode !== 'off' || Math.abs(flaskSway) > 1.1 || isDraggingDial;

  // Reset mixing progress if flask drops down to <= 1 reagent; hyper-fast vortex spinning & blending
  useEffect(() => {
    if (nonZeroCount <= 1) {
      if (mixProgress < 1) setMixProgress(1);
    }
  }, [nonZeroCount, mixProgress]);

  useEffect(() => {
    if (!isSwirlingActive && !isBoiling && !isEvaporating) return;
    if (!isSwirlingActive && nonZeroCount === 0) return;

    const tickMs = isSwirlingActive
      ? swirlBoost === 'hyper'
        ? 28
        : swirlBoost === 'strong'
          ? 38
          : 50
      : 55;
    const phaseStep = isSwirlingActive
      ? swirlBoost === 'hyper'
        ? 1.95
        : swirlBoost === 'strong'
          ? 1.15
          : 0.65
      : 0.22;
    const blendStep = isSwirlingActive
      ? swirlBoost === 'hyper'
        ? 0.14
        : swirlBoost === 'strong'
          ? 0.08
          : 0.045
      : 0.012;

    const mixTimer = window.setInterval(() => {
      setMixVortexPhase((p) => (p + phaseStep) % (Math.PI * 20));
      if (nonZeroCount > 0) {
        setMixProgress((prev) => {
          if (prev >= 1) return 1;
          return Math.min(1, Number((prev + blendStep).toFixed(3)));
        });
      }
    }, tickMs);

    return () => window.clearInterval(mixTimer);
  }, [isSwirlingActive, swirlBoost, isBoiling, isEvaporating, nonZeroCount]);

  const nonZeroReagentItems = useMemo(
    () => selectedReagents.filter((s) => s.entry.grams > 0),
    [selectedReagents],
  );

  const liquidColor = useMemo(() => {
    if (reactionOutcome) return reactionOutcome.resultColor;
    if (nonZeroReagentItems.length === 0) return '#F1F5F9';
    return nonZeroReagentItems[nonZeroReagentItems.length - 1].reagent.liquidColor;
  }, [reactionOutcome, nonZeroReagentItems]);

  const displayedLiquidColor = useMemo(() => {
    if (nonZeroReagentItems.length <= 1 || mixProgress >= 0.99) {
      return liquidColor;
    }
    const baseUnmixed = nonZeroReagentItems[0].reagent.liquidColor;
    return blendHexColors(baseUnmixed, liquidColor, mixProgress);
  }, [nonZeroReagentItems, mixProgress, liquidColor]);

  const hasNonWaterReagent = useMemo(
    () => selectedReagents.some((s) => s.entry.grams > 0 && s.reagent.id !== 'water'),
    [selectedReagents],
  );

  const hasResidueOrPrecipitate =
    nonZeroCount > 0 &&
    (Boolean(reactionOutcome?.hasPrecipitate) || hasSolidResidue || hasNonWaterReagent);

  const residueColor = useMemo(() => {
    if (reactionOutcome?.hasPrecipitate && reactionOutcome.precipitateColor) {
      return reactionOutcome.precipitateColor;
    }
    const hasSugar = selectedReagents.some(
      (s) => s.entry.grams > 0 && s.reagent.id === 'sugar',
    );
    if (hasSugar && effectiveTemp >= 180) {
      return '#78350F';
    }
    const firstNonWater = selectedReagents.find(
      (s) => s.entry.grams > 0 && s.reagent.id !== 'water',
    );
    if (!firstNonWater) return '#94A3B8';
    const c = firstNonWater.reagent.liquidColor;
    if (c === '#FFFFFF' || c === '#F8FAFC' || c === '#F1F5F9') {
      return '#CBD5E1';
    }
    return c;
  }, [reactionOutcome, selectedReagents, effectiveTemp]);

  const residueLabel = useMemo(() => {
    if (reactionOutcome?.precipitateName) return reactionOutcome.precipitateName;
    const formulas = selectedReagents
      .filter((s) => s.entry.grams > 0 && s.reagent.id !== 'water')
      .map((s) => s.reagent.formula);
    return formulas.length > 0 ? `${formulas.join(' + ')} cho‘kmasi` : 'Cho‘kma';
  }, [reactionOutcome, selectedReagents]);

  const effectivePh = useMemo(() => {
    if (reactionOutcome) return reactionOutcome.resultingPh;
    const nonZero = selectedReagents.filter((s) => s.entry.grams > 0);
    if (nonZero.length === 0) return 7.0;
    const sum = nonZero.reduce((acc, s) => acc + s.reagent.ph, 0);
    return Number((sum / nonZero.length).toFixed(1));
  }, [reactionOutcome, selectedReagents]);

  const pushSnapshot = () => {
    setHistoryStack((prev) => [
      ...prev.slice(-19),
      {
        selectedEntries: [...selectedEntries],
        temperatureC,
        flamePower,
        flaskPos: { ...flaskPos },
        evaporationLevel,
        freezeLevel,
        isShattered,
        meltLevel,
      },
    ]);
  };

  const handleFlamePowerChange = (nextPower: number, recordUndo = false) => {
    ensureAudioContext();
    const clamped = Math.min(100, Math.max(0, Math.round(nextPower)));
    if (recordUndo && clamped !== flamePower) {
      pushSnapshot();
    }
    setFlamePower(clamped);
    setTemperatureC(flamePowerToTemp(clamped));
  };

  const handleTemperatureChange = (nextTemp: number, recordUndo = false) => {
    ensureAudioContext();
    const clamped = Math.min(2000, Math.max(-273, Math.round(nextTemp)));
    if (recordUndo && clamped !== temperatureC) {
      pushSnapshot();
    }
    setTemperatureC(clamped);
    setFlamePower(tempToFlamePower(clamped));
  };

  const handleUndo = () => {
    if (historyStack.length === 0) return;
    const previous = historyStack[historyStack.length - 1];
    setHistoryStack((prev) => prev.slice(0, -1));
    clearPourTimers();
    clearCryoTimers();
    setPouring(null);
    setPourPhase('idle');
    setCryoStage('none');
    setSelectedEntries(previous.selectedEntries);
    setTemperatureC(previous.temperatureC);
    setFlamePower(previous.flamePower);
    setFlaskPos(previous.flaskPos);
    setSwirlMode('off');
    setFlaskSway(0);
    setMixProgress(1);
    setOffFlameTemp(null);
    setEvaporationLevel(previous.evaporationLevel);
    setFreezeLevel(previous.freezeLevel);
    setIsShattered(previous.isShattered);
    setMeltLevel(previous.meltLevel);
    setSubmitSuccess(false);
  };

  const handleRemoveReagent = (id: string) => {
    pushSnapshot();
    setSubmitSuccess(false);
    setSelectedEntries((prev) => prev.filter((item) => item.id !== id));
    setMixProgress(1);
    if (selectedEntries.length <= 1) {
      setEvaporationLevel(0);
      setFreezeLevel(0);
    }
  };

  const handleReplaceFlask = () => {
    pushSnapshot();
    clearCryoTimers();
    setCryoStage('none');
    setIsShattered(false);
    setFreezeLevel(0);
    setMeltLevel(0);
    setEvaporationLevel(0);
    setFlaskPos({ x: 0, y: 0 });
    setSwirlMode('off');
    setFlaskSway(0);
    setMixProgress(1);
    setOffFlameTemp(null);
    if (temperatureC >= 980 || temperatureC <= -270) {
      setTemperatureC(22);
      setFlamePower(0);
    }
  };

  const handleReplayReaction = () => {
    const nonZero = selectedReagents.filter((s) => s.entry.grams > 0);
    const last = nonZero[nonZero.length - 1];
    if (!last) return;
    pushSnapshot();
    clearCryoTimers();
    setCryoStage('none');
    setEvaporationLevel(0);
    setFreezeLevel(0);
    setIsShattered(false);
    setMeltLevel(0);
    if (nonZero.length >= 2) {
      setMixProgress(0.06);
    }
    runPourAnimationOnly(
      last.reagent,
      last.entry,
      formatAmount(last.entry.amount, last.entry.unit),
    );
  };

  const handleReset = () => {
    if (
      selectedEntries.length > 0 ||
      temperatureC !== 22 ||
      flamePower !== 0 ||
      flaskPos.x !== 0 ||
      flaskPos.y !== 0 ||
      flaskSway !== 0 ||
      swirlMode !== 'off' ||
      isMelted ||
      isShattered
    ) {
      pushSnapshot();
    }
    clearPourTimers();
    clearCryoTimers();
    setPouring(null);
    setPourPhase('idle');
    setIsDraggingBeaker(false);
    setIsDraggingFlask(false);
    setIsDraggingDial(false);
    setFlaskPos({ x: 0, y: 0 });
    setSwirlMode('off');
    setFlaskSway(0);
    setMixProgress(1);
    setOffFlameTemp(null);
    setBeakerPos({ x: 252, y: 92 });
    sessionPouredRef.current = 0;
    setSessionPouredGrams(0);
    setCryoStage('none');
    setSelectedEntries([]);
    setTemperatureC(22);
    setFlamePower(0);
    setEvaporationLevel(0);
    setFreezeLevel(0);
    setIsShattered(false);
    setMeltLevel(0);
    setObservationNote('');
    setSubmitSuccess(false);
    elapsedSecRef.current = 0;
    setTempHistory([
      { timeLabel: '0s', elapsedSec: 0, targetTemp: 22, effectiveTemp: 22 },
    ]);
  };

  const handleSubmit = async () => {
    if (activeReagentIds.length === 0) return;
    setSubmitting(true);
    try {
      const amountsSummary = selectedReagents
        .filter((s) => s.entry.grams > 0)
        .map((s) => `${s.reagent.formula} (${formatAmount(s.entry.amount, s.entry.unit)})`)
        .join(' + ');

      const title = reactionOutcome
        ? reactionOutcome.title
        : `Aralashma tajribasi (${selectedReagents.map((s) => s.reagent.formula).join(' + ')})`;
      const formula = reactionOutcome
        ? reactionOutcome.formula
        : `${selectedReagents.map((s) => s.reagent.formula).join(' + ')} → Fizik aralashma`;
      const safetyLevel = reactionOutcome ? reactionOutcome.safetyLevel : 'safe';

      const notePrefix = `Miqdorlar: ${amountsSummary}. `;
      const evapNote = isMelted
        ? '1000 °C da shisha kolba haddan tashqari qizib erib ketdi. '
        : isShattered
          ? '−273 °C da muzlab, porlab yorilib sindi. '
          : isFullyEvaporated
            ? 'Suv yuqori haroratda to‘liq bug‘lanib ketdi. '
            : freezeLevel > 0.2
              ? `Suyuqlik ${Math.round(freezeLevel * 100)}% muzladi. `
              : '';

      await onSubmitExperiment({
        reagentIds: activeReagentIds,
        reactionTitle: title,
        reactionFormula: formula,
        temperatureC: effectiveTemp,
        safetyLevel,
        observationNote:
          `${notePrefix}${evapNote}${
            observationNote.trim() ||
            reactionOutcome?.observation ||
            'Moddalar xavfsiz muhitda aralashtirildi.'
          }`.slice(0, 500),
      });
      setSubmitSuccess(true);
    } finally {
      setSubmitting(false);
    }
  };

  const safetyMeta = reactionOutcome
    ? SAFETY_LABELS[reactionOutcome.safetyLevel]
    : SAFETY_LABELS.safe;

  const totalGrams = selectedEntries.reduce((sum, e) => sum + e.grams, 0);
  const baseLiquidTopY =
    nonZeroCount === 0
      ? 234
      : Math.max(
          138,
          216 - Math.min(52, Math.log10(totalGrams + 1) * 14) - nonZeroCount * 5,
        );
  // As evaporationLevel approaches 1, liquid surface descends cleanly down to flask floor (234)
  const liquidTopY =
    baseLiquidTopY + (234 - baseLiquidTopY) * evaporationLevel;

  const isPouringActive = pourPhase === 'pouring';
  const activeFlamePower = flamePower > 0 ? flamePower : tempToFlamePower(temperatureC);
  const isHeating = activeFlamePower > 0 || temperatureC > 25;
  const isFreezing = effectiveTemp <= 0;
  const flameIntensity = isHeating ? activeFlamePower / 100 : 0;
  const flameScale = isHeating ? 0.42 + flameIntensity * 1.18 : 0;
  const flameTierLabel =
    !isHeating
      ? 'O‘chiq'
      : activeFlamePower <= 32
        ? 'Past olov'
        : activeFlamePower <= 66
          ? 'O‘rta olov'
          : 'Baland olov';
  const steamIntensity =
    vesselBaseTemp > 200 || effectiveTemp > 200
      ? Math.min(1, (Math.max(vesselBaseTemp, effectiveTemp) - 200) / 1800)
      : 0;
  const isHotMolten = vesselBaseTemp >= 600;
  const meltDropY =
    meltLevel > 0 ? Math.max(0, (313 - (234 + flaskPos.y)) * meltLevel) : 0;

  // Hand heat detection & burn simulation ("men teginganimda qo'l paydo bo'lsin va qo'lni oliborganimda qo'lkuysin")
  const evaluateHandHeat = (pos: { x: number; y: number }): {
    isHot: boolean;
    contactTemp: number;
    source: 'flame' | 'molten' | 'flask' | null;
  } => {
    // 1. Active Bunsen burner flame zone
    if (isHeating) {
      const flameHalfW = 24 + flameIntensity * 14;
      const flameTopY = 276 - 50 * flameScale;
      if (
        pos.x >= 140 - flameHalfW &&
        pos.x <= 140 + flameHalfW &&
        pos.y >= flameTopY &&
        pos.y <= 284
      ) {
        return {
          isHot: true,
          contactTemp: Math.max(480, temperatureC),
          source: 'flame',
        };
      }
    }

    // 2. Melted molten glass puddle & dripping streams down on the bench
    const puddleCenterX = 140 + flaskPos.x;
    if (meltLevel > 0.15) {
      const moltenTemp = Math.max(vesselBaseTemp, effectiveTemp);
      const isPuddleHot = moltenTemp >= 65;
      const puddleRx = 48 + meltLevel * 68;
      const inPuddle =
        Math.abs(pos.x - puddleCenterX) <= puddleRx && pos.y >= 286 && pos.y <= 324;
      const inDripColumn =
        Math.abs(pos.x - puddleCenterX) <= 52 && pos.y >= 224 && pos.y <= 316;
      if (isPuddleHot && (inPuddle || inDripColumn)) {
        return {
          isHot: true,
          contactTemp: moltenTemp,
          source: 'molten',
        };
      }
    }

    // 3. Intact / softening flask body & neck
    const flaskSurfaceTemp = Math.max(vesselBaseTemp, effectiveTemp);
    if (flaskSurfaceTemp >= 55) {
      const fCenterX = 140 + flaskPos.x + flaskSway * 0.45;
      const fTopY = 82 + flaskPos.y + meltDropY * 0.85;
      const fBottomY = 242 + flaskPos.y + meltDropY;
      if (pos.y >= fTopY && pos.y <= fBottomY) {
        const normY = (pos.y - fTopY) / Math.max(20, fBottomY - fTopY);
        const halfWidth = normY < 0.34 ? 30 : 30 + (normY - 0.34) * 76;
        if (Math.abs(pos.x - fCenterX) <= halfWidth) {
          return {
            isHot: true,
            contactTemp: flaskSurfaceTemp,
            source: meltLevel > 0.15 ? 'molten' : 'flask',
          };
        }
      }
    }

    return { isHot: false, contactTemp: 22, source: null };
  };

  useEffect(() => {
    if (!handPos && handBurnLevel <= 0) return;

    const burnTimer = window.setInterval(() => {
      const currentPos = handPosRef.current;
      const heat = currentPos
        ? evaluateHandHeat(currentPos)
        : { isHot: false, contactTemp: 22, source: null as null };

      if (heat.isHot) {
        setHandBurnTemp(Math.round(heat.contactTemp));
        setHandBurnSource(heat.source);
        const speedBoost =
          heat.contactTemp >= 600 || heat.source === 'flame'
            ? 0.24
            : heat.contactTemp >= 180
              ? 0.17
              : 0.11;
        setHandBurnLevel((prev) => {
          const next = Math.min(1, Number((prev + speedBoost).toFixed(3)));
          if (
            prevBurnLevelRef.current < 0.12 &&
            next >= 0.12 &&
            soundEnabled &&
            performance.now() - lastBurnAudioMsRef.current > 1350
          ) {
            lastBurnAudioMsRef.current = performance.now();
            const ctx = audioCtxRef.current;
            if (ctx && ctx.state === 'running') {
              try {
                const now = ctx.currentTime;
                const bufferSize = Math.floor(ctx.sampleRate * 0.22);
                const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
                const data = noiseBuffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i += 1) {
                  data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
                }
                const noise = ctx.createBufferSource();
                noise.buffer = noiseBuffer;
                const filter = ctx.createBiquadFilter();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(2400, now);
                const gain = ctx.createGain();
                gain.gain.setValueAtTime(0.08, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
                noise.connect(filter);
                filter.connect(gain);
                gain.connect(ctx.destination);
                noise.start(now);
              } catch {
                // Ignore transient audio errors
              }
            }
          }
          prevBurnLevelRef.current = next;
          return next;
        });
      } else {
        setHandBurnLevel((prev) => {
          if (prev <= 0.04) {
            prevBurnLevelRef.current = 0;
            setHandBurnSource(null);
            return 0;
          }
          const next = Number((prev - 0.045).toFixed(3));
          prevBurnLevelRef.current = next;
          return next;
        });
      }
    }, 55);

    return () => window.clearInterval(burnTimer);
  }, [
    handPos,
    handBurnLevel > 0,
    isHeating,
    flameScale,
    flameIntensity,
    temperatureC,
    vesselBaseTemp,
    effectiveTemp,
    meltLevel,
    meltDropY,
    flaskPos,
    flaskSway,
    soundEnabled,
  ]);

  const flaskFillColor =
    freezeLevel > 0.2 && meltLevel > 0.15
      ? '#BAE6FD'
      : isHotMolten && meltLevel > 0.15
        ? '#FB923C'
        : meltLevel > 0.15
          ? '#CBD5E1'
          : 'none';
  const flaskStrokeColor =
    freezeLevel > 0.2
      ? '#0284C7'
      : isHotMolten && (meltLevel > 0.65 || vesselBaseTemp >= 1800)
        ? '#FACC15'
        : isHotMolten && (meltLevel > 0.2 || vesselBaseTemp >= 1200)
          ? '#F97316'
          : isShattered
            ? '#0284C7'
            : '#334155';

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-sky-700 mb-1">
            2-o‘quvchi bo‘limi · Xavfsiz virtual simulyatsiya
          </p>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight text-balance">
            Virtual laboratoriya va reaksiya formulasi
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Moddani tanlang — idish tayyor bo‘ladi; uni o‘zingiz kolba og‘ziga olib borib ushlab tursangiz quyiladi va qancha solganingiz ko‘rinib turadi.
          </p>
        </div>

        <div className="text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3.5 py-2 self-start md:self-auto">
          <span className="font-medium text-slate-900">{gradeConfig.title} dasturi:</span>{' '}
          {allowedReagents.length} ta reaktiv ·{' '}
          <span className="font-mono text-sky-700 font-semibold">1 000 000</span> element
        </div>
      </div>

      {gradeConfig.focusNote && (
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-700 flex items-center gap-3">
          <ShieldCheck className="w-4 h-4 text-sky-700 shrink-0" />
          <span>{gradeConfig.focusNote}</span>
        </div>
      )}

      {/* Two-Zone Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone (65% -> 8 cols): Reagent Shelf + Flask Stage + Live Formula */}
        <div className="lg:col-span-8 space-y-6">
          {/* Reagent Shelf & 1,000,000 Element Catalog */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {shelfTab === 'grade'
                    ? `${activeGrade}-sinf uchun ajratilgan moddalar javoni`
                    : shelfTab === 'periodic'
                      ? 'Mendeleyev davriy jadvali (barcha 118 element)'
                      : '1 000 000 ta element va birikmalar bazasi'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Istalgan element ustiga bosing — idishga solinadi, so‘ng uni o‘zingiz kolbaga olib borib quyasiz
                </p>
              </div>

              <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setShelfTab('grade')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    shelfTab === 'grade'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Asosiy ({allowedReagents.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShelfTab('periodic');
                    setCatalogQuery('');
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    shelfTab === 'periodic'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  118 Element
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShelfTab('million');
                    setCatalogQuery('');
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    shelfTab === 'million'
                      ? 'bg-sky-700 text-white shadow-xs'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  <Atom className="w-3.5 h-3.5" />
                  1 000 000 element
                </button>
              </div>
            </div>

            {/* Always-visible top search bar: typing an element name finds it and drops straight to its place */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const firstMatch =
                  shelfTab === 'periodic' ? periodicReagents[0] : globalSearchResults[0];
                if (firstMatch) {
                  jumpToCatalogElement(firstMatch);
                }
              }}
              className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between bg-slate-50 border border-slate-200 rounded-lg p-3"
            >
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={catalogQuery}
                  onChange={(e) => {
                    setCatalogQuery(e.target.value);
                    setCatalogPage(1);
                    setHighlightedElementId(null);
                  }}
                  placeholder="Element nomi, belgisi yoki raqamini yozing (Oltin, Au, Temir, #500000)..."
                  className="w-full rounded-md border border-slate-200 bg-white pl-8 pr-8 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
                {catalogQuery && (
                  <button
                    type="button"
                    aria-label="Qidiruvni tozalash"
                    onClick={() => {
                      setCatalogQuery('');
                      setHighlightedElementId(null);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {catalogQuery.trim() && (globalSearchResults[0] || periodicReagents[0]) && (
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 text-white text-xs font-medium hover:bg-slate-900 transition-colors whitespace-nowrap"
                  >
                    Joyiga tushirish
                  </button>
                )}

                {waterReagent && (
                  <button
                    type="button"
                    onClick={() => handleSelectReagentForPour(waterReagent)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md border border-sky-300 bg-sky-50 text-sky-900 text-xs font-medium hover:bg-sky-100 transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Toza suv (H₂O) olish
                  </button>
                )}
              </div>
            </form>

            {shelfTab === 'million' && !catalogQuery.trim() && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-500">Tezkor o‘tish:</span>
                  {[
                    { label: '1–118', index: 1 },
                    { label: '1 000', index: 1000 },
                    { label: '100 000', index: 100000 },
                    { label: '500 000', index: 500000 },
                    { label: '1 000 000', index: 999985 },
                  ].map((jump) => (
                    <button
                      key={jump.label}
                      type="button"
                      onClick={() => {
                        setHighlightedElementId(null);
                        setCatalogPage(Math.floor((jump.index - 1) / MILLION_PAGE_SIZE) + 1);
                      }}
                      className="px-2 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono text-[11px] text-slate-700"
                    >
                      {jump.label}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const num = Number(jumpInput.replace(/\s+/g, ''));
                    if (Number.isFinite(num) && num >= 1 && num <= TOTAL_CATALOG_ELEMENTS) {
                      const target = getCatalogElement(num);
                      jumpToCatalogElement(target);
                    }
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="number"
                    min={1}
                    max={TOTAL_CATALOG_ELEMENTS}
                    value={jumpInput}
                    onChange={(e) => setJumpInput(e.target.value)}
                    placeholder="1–1000000"
                    className="w-28 rounded border border-slate-200 px-2 py-1 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded bg-slate-800 text-white text-[11px] font-medium hover:bg-slate-900"
                  >
                    O‘tish
                  </button>
                </form>
              </div>
            )}

            {!catalogQuery.trim() && shelfTab === 'grade' && allowedReagents.length === 0 ? (
              <div className="text-sm text-slate-500 py-8 text-center border border-dashed border-slate-200 rounded-lg">
                O‘qituvchi {activeGrade}-sinf uchun hali moddalarni faollashtirmagan.
              </div>
            ) : (
              <>
                {catalogQuery.trim() && (
                  <div className="flex items-center justify-between text-xs text-slate-600 bg-sky-50/70 border border-sky-200 rounded-md px-3 py-1.5">
                    <span>
                      «<strong className="text-slate-900">{catalogQuery}</strong>» bo‘yicha topilgan elementlar
                      (kolbaga quyish uchun bosing yoki <strong className="text-slate-900">Enter</strong> bilan bazadagi joyiga tushing)
                    </span>
                  </div>
                )}

                <div
                  className={`grid grid-cols-2 sm:grid-cols-4 gap-2.5 ${
                    shelfTab === 'periodic' && !catalogQuery.trim()
                      ? 'max-h-[380px] overflow-y-auto pr-1'
                      : ''
                  }`}
                >
                  {(catalogQuery.trim()
                    ? shelfTab === 'periodic'
                      ? periodicReagents
                      : globalSearchResults
                    : shelfTab === 'grade'
                      ? allowedReagents
                      : shelfTab === 'periodic'
                        ? periodicReagents
                        : getCatalogPage(catalogPage, MILLION_PAGE_SIZE)
                  ).map((reagent) => {
                    const existingEntry = selectedEntries.find(
                      (e) => e.id === reagent.id,
                    );
                    const isHighlighted = highlightedElementId === reagent.id;
                    return (
                      <motion.button
                        key={reagent.id}
                        ref={(el) => {
                          elementCardRefs.current[reagent.id] = el;
                        }}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => {
                          setHighlightedElementId(reagent.id);
                          handleSelectReagentForPour(reagent);
                        }}
                        className={`text-left p-3 rounded-lg border transition-colors flex flex-col justify-between min-h-[88px] ${
                          existingEntry
                            ? 'bg-sky-50 border-sky-600 ring-1 ring-sky-600'
                            : isHighlighted
                              ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400'
                              : 'bg-slate-50/70 border-slate-200 hover:border-slate-300 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500">
                          <span className="truncate">{reagent.state}</span>
                          {existingEntry ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                          ) : (
                            <Plus className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                        </div>
                        <div className="mt-1.5">
                          <div className="font-mono text-sm font-semibold text-slate-900 truncate">
                            {reagent.formula}
                          </div>
                          <div className="text-xs text-slate-600 truncate">
                            {existingEntry
                              ? formatAmount(existingEntry.amount, existingEntry.unit)
                              : reagent.name}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                {catalogQuery.trim() &&
                  (shelfTab === 'periodic' ? periodicReagents : globalSearchResults).length === 0 && (
                    <div className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-lg">
                      «{catalogQuery}» bo‘yicha element topilmadi. Masalan: H, Oltin, Fe, NaCl yoki 500000 deb yozib ko‘ring.
                    </div>
                  )}

                {shelfTab === 'million' && !catalogQuery.trim() && (
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs text-slate-600">
                    <span className="font-mono tabular-nums">
                      {((catalogPage - 1) * MILLION_PAGE_SIZE + 1).toLocaleString('en-US').replace(/,/g, ' ')}
                      {' – '}
                      {Math.min(
                        TOTAL_CATALOG_ELEMENTS,
                        catalogPage * MILLION_PAGE_SIZE,
                      )
                        .toLocaleString('en-US')
                        .replace(/,/g, ' ')}{' '}
                      / 1 000 000
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={catalogPage <= 1}
                        onClick={() => setCatalogPage((p) => Math.max(1, p - 1))}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        Oldingi
                      </button>
                      <button
                        type="button"
                        disabled={catalogPage >= MILLION_TOTAL_PAGES}
                        onClick={() =>
                          setCatalogPage((p) => Math.min(MILLION_TOTAL_PAGES, p + 1))
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
                      >
                        Keyingi
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Main Visual Reaction Chamber & Live Safe Formula */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <FlaskConical className="w-4 h-4 text-sky-700" />
                <span>Reaksiya kolbasi va idishdan quyish jarayoni</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = !soundEnabled;
                    setSoundEnabled(next);
                    if (next) ensureAudioContext();
                  }}
                  title={soundEnabled ? 'Qaynash ovozini o‘chirish' : 'Qaynash ovozini yoqish'}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap"
                >
                  {soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 text-sky-700" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span>{soundEnabled ? 'Ovoz yoqilgan' : 'Ovoz o‘chiq'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={historyStack.length === 0}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  Orqaga qaytarish
                </button>
                {(isMelted || isShattered) && (
                  <button
                    type="button"
                    onClick={handleReplaceFlask}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-white bg-sky-700 rounded-md hover:bg-sky-800 transition-colors whitespace-nowrap"
                  >
                    Yangi idish qo‘yish
                  </button>
                )}
                {nonZeroCount > 0 && (
                  <button
                    type="button"
                    onClick={handleReplayReaction}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3 h-3" />
                    Qayta quyish / to‘ldirish
                  </button>
                )}
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md border text-xs font-medium ${safetyMeta.bgClass} ${safetyMeta.borderClass} ${safetyMeta.textClass}`}
                >
                  {reactionOutcome?.safetyLevel === 'hazard_blocked' ? (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{safetyMeta.label}</span>
                </div>
              </div>
            </div>

            {/* Flask + Pouring Vessel + Burner Flame + Evaporation/Melting/Freezing Readout */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center bg-slate-50 border border-slate-200 rounded-xl p-5">
              <div className="md:col-span-7 flex flex-col items-center justify-center relative py-1">
                {handBurnLevel > 0.12 ? (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-900 bg-rose-100 border border-rose-400 rounded-md px-3 py-1 mb-1 shadow-2xs">
                    <Flame className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>
                      Qo‘l kuydi! ({handBurnTemp} °C){' '}
                      {handBurnSource === 'flame'
                        ? '— Gorelka oloviga tegdingiz!'
                        : handBurnSource === 'molten'
                          ? '— Erigan issiq shisha kuydirmoqda!'
                          : '— Qizigan idishga tegmang!'}
                    </span>
                  </div>
                ) : pouring && pourPhase === 'pouring' ? (
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-300 rounded-lg px-3 py-1.5 mb-1">
                    <span>
                      Quyilmoqda: <span className="font-mono font-semibold">{pouring.formula}</span> ·{' '}
                      Solindi:{' '}
                      <span className="font-mono font-bold text-emerald-700">
                        {formatGramsSmart(sessionPouredGrams)}
                      </span>{' '}
                      (to‘xtatish uchun qo‘yib yuboring)
                    </span>
                  </div>
                ) : pouring && pourPhase === 'ready' ? (
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-sky-900 bg-sky-50 border border-sky-300 rounded-lg px-3 py-1.5 mb-1 shadow-2xs">
                    <span>
                      Idishda: <span className="font-mono font-semibold">{pouring.name} ({pouring.formula})</span>
                      {sessionPouredGrams > 0 && (
                        <>
                          {' '}· Solingan:{' '}
                          <span className="font-mono font-semibold text-sky-700">
                            {formatGramsSmart(sessionPouredGrams)}
                          </span>
                        </>
                      )}{' '}
                      — <strong>ushlab kolba og‘ziga olib boring</strong>
                    </span>
                    <button
                      type="button"
                      onClick={handleDismissPourVessel}
                      className="px-2 py-0.5 rounded border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 transition-colors"
                    >
                      Idishni qo‘yish
                    </button>
                  </div>
                ) : pouring ? (
                  <div className="text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-md px-3 py-1 mb-1">
                    Idishdan quyilmoqda:{' '}
                    <span className="font-mono font-semibold">{pouring.formula}</span> ·{' '}
                    <span className="font-mono">{pouring.amountLabel}</span>
                  </div>
                ) : isMelted && isShattered ? (
                  <div className="text-xs font-medium text-sky-900 bg-sky-100 border border-sky-300 rounded-md px-3 py-1 mb-1">
                    −273 °C: Idish erigan holatida muzlab parchalanib sindi!
                  </div>
                ) : isMelted && freezeLevel > 0.05 && isFreezing ? (
                  <div className="text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-md px-3 py-1 mb-1">
                    Erigan shisha idish pastda o‘sha holatida muzlamoqda ({Math.round(freezeLevel * 100)}%)
                  </div>
                ) : isMelted ? (
                  <div className="text-xs font-medium text-orange-900 bg-orange-100 border border-orange-300 rounded-md px-3 py-1 mb-1">
                    {vesselBaseTemp >= 600
                      ? '2000 °C da shisha kolba erib pastga stolga oqib tushdi!'
                      : 'Idish pastga erib tushgan holatida sovumoqda (muzlatish uchun −273 °C ga tushiring)'}
                  </div>
                ) : isMelting ? (
                  <div className="text-xs font-medium text-orange-800 bg-orange-50 border border-orange-200 rounded-md px-3 py-1 mb-1">
                    2000 °C: Shisha idish qizib pastga erib tushmoqda ({Math.round(meltLevel * 100)}%)...
                  </div>
                ) : isShattered ? (
                  <div className="text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-md px-3 py-1 mb-1">
                    ✖ −273 °C: Muzlab, porlab yorilib sindi!
                  </div>
                ) : freezeLevel > 0.05 && isFreezing ? (
                  <div className="text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-md px-3 py-1 mb-1">
                    {isSolidNitrogen
                      ? `Azot muzlab qattiq holatga o‘tmoqda: ${Math.round(freezeLevel * 100)}%`
                      : hasLiquidInFlask
                        ? `Suv asta-sekin qotib muzlamoqda: ${Math.round(freezeLevel * 100)}% qotdi`
                        : `Kriogen muz qoplamoqda: ${Math.round(freezeLevel * 100)}%`}
                  </div>
                ) : isFullyEvaporated ? (
                  <div className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-1 mb-1">
                    {hasResidueOrPrecipitate
                      ? `${effectiveTemp.toFixed(0)} °C: Suyuqlik bug‘landi, tubida cho‘kma qoldi!`
                      : `Modda ${effectiveTemp.toFixed(0)} °C da to‘liq bug‘lanib yo‘qoldi`}
                  </div>
                ) : isEvaporating ? (
                  <div className="text-xs font-medium text-orange-800 bg-orange-50 border border-orange-200 rounded-md px-3 py-1 mb-1">
                    Bug‘lanish ketmoqda (H₂O↑): {Math.round((1 - evaporationLevel) * 100)}% suyuqlik qoldi
                  </div>
                ) : nonZeroCount >= 2 && isSwirlingActive && mixProgress < 0.99 ? (
                  <div className="text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-md px-3 py-1 mb-1">
                    ⚡ Moddalar shiddat bilan aralashmoqda: {Math.round(mixProgress * 100)}%
                  </div>
                ) : isBoiling ? (
                  <div className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-1 mb-1">
                    {isLiquidNitrogen
                      ? `Suyuq azot qaynab bug‘lanmoqda (${effectiveTemp.toFixed(0)} °C) · N₂↑`
                      : `Suv biqirlab qaynamoqda (${Math.max(vesselBaseTemp, effectiveTemp).toFixed(0)} °C) · ${Math.max(0, Math.round((1 - evaporationLevel) * 100))}% suyuqlik qoldi`}
                  </div>
                ) : isFlaskOffFlame && isHeating ? (
                  <div className="text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-md px-3 py-1 mb-1">
                    Idish olovdan chetga olindi ({effectiveTemp.toFixed(0)} °C) — qizdirish uchun shtativ ustiga qaytaring
                  </div>
                ) : isGasVaporizing ? (
                  <div className="text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-md px-3 py-1 mb-1">
                    {reactionOutcome?.title || 'Gaz bug‘lanmoqda'} ·{' '}
                    {reactionOutcome?.bubbleGas || 'N₂↑ (gaz)'} ({effectiveTemp.toFixed(0)} °C)
                  </div>
                ) : nonZeroCount === 0 && temperatureC >= 100 ? (
                  <div className="text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-md px-3 py-1 mb-1">
                    Qaynashini ko‘rish uchun yuqoridan «Toza suv (H₂O)» quying
                  </div>
                ) : null}

                <svg
                  ref={svgRef}
                  viewBox="0 0 320 362"
                  onPointerEnter={(e) => updateHandPointer(e.clientX, e.clientY, e.pointerType)}
                  onPointerMove={(e) => updateHandPointer(e.clientX, e.clientY, e.pointerType)}
                  onPointerDown={(e) => {
                    ensureAudioContext();
                    updateHandPointer(e.clientX, e.clientY, e.pointerType, true);
                  }}
                  onPointerUp={handleStagePointerUp}
                  onPointerCancel={handleStagePointerUp}
                  onPointerLeave={handleStagePointerLeave}
                  className={`w-full max-w-[340px] h-[352px] touch-none select-none ${
                    handPos ? 'cursor-none' : ''
                  }`}
                  role="img"
                  aria-label="Reaksiya kolbasi, chayqaltirgich, qo‘l bilan ushlash, qo‘lda quyiladigan idish va gorelka olovi"
                >
                  <defs>
                    <clipPath id="flask-interior-v4">
                      <path d="M 116 88 L 116 134 L 66 220 Q 60 234 76 234 L 204 234 Q 220 234 214 220 L 164 134 L 164 88 Z" />
                    </clipPath>
                    <clipPath id="pouring-beaker-interior-v4">
                      <rect x="-20" y="-36" width="40" height="54" rx="4" />
                    </clipPath>
                    <radialGradient id="flame-outer-grad-v4" cx="50%" cy="80%" r="70%">
                      <stop offset="0%" stopColor="#FACC15" />
                      <stop offset="55%" stopColor="#F97316" />
                      <stop offset="100%" stopColor="#EA580C" stopOpacity="0.85" />
                    </radialGradient>
                    <radialGradient id="flame-hot-grad-v4" cx="50%" cy="85%" r="65%">
                      <stop offset="0%" stopColor="#E0F2FE" />
                      <stop offset="50%" stopColor="#38BDF8" />
                      <stop offset="100%" stopColor="#0284C7" stopOpacity="0.85" />
                    </radialGradient>
                    <linearGradient id="freeze-glow-v4" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.2" />
                      <stop offset="50%" stopColor="#0EA5E9" stopOpacity="0.65" />
                      <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.2" />
                    </linearGradient>
                  </defs>

                  {/* Laboratory Bench Surface */}
                  <line x1="12" y1="316" x2="308" y2="316" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />

                  {/* Laboratory Tripod Ring & Stand */}
                  <line x1="60" y1="238" x2="220" y2="238" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
                  <line x1="76" y1="238" x2="64" y2="314" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
                  <line x1="204" y1="238" x2="216" y2="314" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
                  <rect x="46" y="312" width="188" height="8" rx="3" fill="#1E293B" />

                  {/* Bunsen Burner Nozzle & Interactive Flame Valve (- / +) */}
                  <rect x="131" y="280" width="18" height="32" rx="2" fill="#334155" />
                  <rect x="126" y="276" width="28" height="6" rx="2" fill="#475569" />
                  <g
                    role="button"
                    aria-label="Olovni pasaytirish"
                    onClick={() => handleFlamePowerChange(activeFlamePower - 15, true)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle cx="110" cy="296" r="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.2" />
                    <line x1="106" y1="296" x2="114" y2="296" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
                  </g>
                  <g
                    role="button"
                    aria-label="Olovni balandlash"
                    onClick={() => handleFlamePowerChange(activeFlamePower === 0 ? 25 : activeFlamePower + 15, true)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle cx="170" cy="296" r="10" fill="#FFF7ED" stroke="#F97316" strokeWidth="1.2" />
                    <line x1="166" y1="296" x2="174" y2="296" stroke="#C2410C" strokeWidth="1.8" strokeLinecap="round" />
                    <line x1="170" y1="292" x2="170" y2="300" stroke="#C2410C" strokeWidth="1.8" strokeLinecap="round" />
                  </g>

                  {/* Animated Flame under the Tripod controlled by flamePower (Past / O'rta / Baland) */}
                  {isHeating && (
                    <g transform={`translate(140, 276) scale(${flameScale})`}>
                      <ellipse
                        cx="0"
                        cy="-18"
                        rx={24 + flameIntensity * 14}
                        ry={16 + flameIntensity * 12}
                        fill={activeFlamePower >= 66 ? '#38BDF8' : '#F97316'}
                        fillOpacity={0.14 + flameIntensity * 0.1}
                      />
                      <g className="animate-flame">
                        <path
                          d="M 0 -46 C 14 -30 18 -12 10 0 L -10 0 C -18 -12 -14 -30 0 -46 Z"
                          fill="url(#flame-outer-grad-v4)"
                        />
                        <path
                          d="M -2 -34 C 8 -22 10 -9 6 0 L -7 0 C -11 -10 -8 -22 -2 -34 Z"
                          fill="#FDE047"
                          fillOpacity="0.88"
                        />
                      </g>
                      <g className="animate-flame-inner">
                        <path
                          d="M 0 -24 C 6 -15 7 -6 4 0 L -4 0 C -7 -6 -6 -15 0 -24 Z"
                          fill={activeFlamePower >= 50 || temperatureC >= 350 ? 'url(#flame-hot-grad-v4)' : '#60A5FA'}
                          fillOpacity={activeFlamePower >= 50 || temperatureC >= 350 ? 0.96 : 0.78}
                        />
                      </g>
                    </g>
                  )}

                  {/* Cryogenic Cooling Glow when Temperature <= 0 °C */}
                  {isFreezing && (
                    <g>
                      <rect
                        x="64"
                        y="234"
                        width="152"
                        height="6"
                        rx="3"
                        fill="url(#freeze-glow-v4)"
                      />
                      <circle cx="90" cy="252" r="2.5" fill="#7DD3FC" opacity="0.8" />
                      <circle cx="188" cy="254" r="3" fill="#BAE6FD" opacity="0.85" />
                      <circle cx="140" cy="258" r="2.5" fill="#38BDF8" opacity="0.7" />
                    </g>
                  )}

                  {/* Protective shield & Vapor wisps follow Flask position & gentle sway */}
                  <g transform={`translate(${flaskPos.x + flaskSway * 0.45}, ${flaskPos.y}) rotate(${flaskSway}, 140, 224)`}>
                    {/* Protective shield ring when hazard is safely contained */}
                    {reactionOutcome?.safetyLevel === 'hazard_blocked' && (
                      <rect
                        x="38"
                        y="58"
                        width="204"
                        height="184"
                        rx="14"
                        fill="none"
                        stroke="#DC2626"
                        strokeWidth="1.6"
                        strokeDasharray="6 4"
                      />
                    )}

                  {/* Steam / Gas Vapor Wisps & Clouds while boiling, evaporating, or gas-vaporizing */}
                  {!isMelted &&
                    !isShattered &&
                    !isFullyEvaporated &&
                    nonZeroCount > 0 &&
                    (isBoiling ||
                      isEvaporating ||
                      isGasVaporizing ||
                      (reactionOutcome && reactionOutcome.deltaTemp > 5)) && (
                      <g
                        opacity={
                          effectiveTemp > 200
                            ? 0.65 + steamIntensity * 0.35
                            : isGasVaporizing && !isBoiling
                              ? 0.58
                              : 0.45
                        }
                      >
                        {/* Wavy vapor trails rising from inside the flask through the neck */}
                        <path
                          d="M 130 148 Q 124 130 132 112 Q 138 96 130 78"
                          fill="none"
                          stroke="#94A3B8"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          className="animate-vapor-wisp"
                        />
                        <path
                          d="M 148 152 Q 154 134 146 114 Q 140 96 148 76"
                          fill="none"
                          stroke="#CBD5E1"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          className="animate-vapor-wisp"
                          style={{ animationDelay: '0.6s' }}
                        />
                        <path
                          d="M 139 144 Q 134 126 141 108 Q 146 92 138 72"
                          fill="none"
                          stroke="#64748B"
                          strokeOpacity="0.65"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          className="animate-vapor-wisp"
                          style={{ animationDelay: '1.15s' }}
                        />

                        {/* Billowing vapor clouds rising out of the flask mouth */}
                        <circle
                          cx="126"
                          cy="76"
                          r={6.5 + steamIntensity * 4.5}
                          fill="#CBD5E1"
                          className="animate-steam"
                        />
                        <circle
                          cx="148"
                          cy="68"
                          r={8.5 + steamIntensity * 5.5}
                          fill="#94A3B8"
                          fillOpacity="0.68"
                          className="animate-steam"
                          style={{ animationDelay: '0.45s' }}
                        />
                        <circle
                          cx="138"
                          cy="58"
                          r={7 + steamIntensity * 4.5}
                          fill="#CBD5E1"
                          className="animate-steam"
                          style={{ animationDelay: '0.95s' }}
                        />
                        {(vesselBaseTemp > 200 || effectiveTemp > 200 || isGasVaporizing) && (
                          <>
                            <circle
                              cx="131"
                              cy="50"
                              r="8.5"
                              fill="#E2E8F0"
                              className="animate-steam"
                              style={{ animationDelay: '0.2s' }}
                            />
                            <circle
                              cx="154"
                              cy="52"
                              r="7"
                              fill="#CBD5E1"
                              className="animate-steam"
                              style={{ animationDelay: '1.35s' }}
                            />
                            <g className="animate-steam" style={{ animationDelay: '0.35s' }}>
                              <rect
                                x="158"
                                y="42"
                                width="92"
                                height="18"
                                rx="5"
                                fill="#FFFFFF"
                                fillOpacity="0.94"
                                stroke="#94A3B8"
                                strokeWidth="1"
                              />
                              <text
                                x="204"
                                y="54"
                                textAnchor="middle"
                                fill="#334155"
                                fontSize="8"
                                fontWeight="700"
                                fontFamily="JetBrains Mono, monospace"
                              >
                                {(reactionOutcome?.bubbleGas || 'H₂O↑ (bug‘)').slice(0, 16)}
                              </text>
                            </g>
                          </>
                        )}
                      </g>
                    )}
                  </g>

                  {/* Target Pour Zone over Flask Mouth while user carries the Beaker */}
                  {pouring && (pourPhase === 'ready' || pourPhase === 'pouring') && (() => {
                    const mouth = getRotatedFlaskMouth(flaskPos, flaskSway);
                    const zoneX = mouth.x + 44;
                    const zoneY = mouth.y - 24;
                    return (
                      <g>
                        <ellipse
                          cx={zoneX}
                          cy={zoneY}
                          rx="36"
                          ry="24"
                          fill={pourPhase === 'pouring' ? '#10B981' : '#0284C7'}
                          fillOpacity={pourPhase === 'pouring' ? '0.12' : isDraggingBeaker ? '0.14' : '0.07'}
                          stroke={pourPhase === 'pouring' ? '#059669' : '#0284C7'}
                          strokeWidth="1.5"
                          strokeDasharray="4 3"
                        />
                        {pourPhase === 'ready' && (
                          <text
                            x={zoneX}
                            y={zoneY - 30}
                            textAnchor="middle"
                            fill="#0369A1"
                            fontSize="7.5"
                            fontWeight="700"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            Shu yerga olib kelib quying
                          </text>
                        )}
                      </g>
                    );
                  })()}

                  {/* Draggable Pouring Vessel ("O'zim olib borib quyaman" - zero-lag native drag) */}
                  {pouring && (
                    <g
                      key={pouring.key}
                      onPointerDown={handleBeakerPointerDown}
                      transform={`translate(${pourPhase === 'exiting' ? 295 : beakerPos.x}, ${pourPhase === 'exiting' ? 10 : beakerPos.y}) rotate(${pourPhase === 'pouring' ? -52 : 0})`}
                      style={{
                        cursor: isDraggingBeaker
                          ? 'grabbing'
                          : pourPhase === 'ready' || pourPhase === 'pouring'
                            ? 'grab'
                            : 'default',
                        opacity: pourPhase === 'exiting' ? 0 : 1,
                        transition: isDraggingBeaker
                          ? 'none'
                          : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms ease',
                      }}
                    >
                      {/* Full transparent hit box so grabbing anywhere on the beaker works immediately */}
                      <rect
                        x="-34"
                        y="-46"
                        width="70"
                        height="76"
                        rx="10"
                        fill="transparent"
                      />
                      {pourPhase === 'ready' && !isDraggingBeaker && (
                        <g>
                          <rect
                            x="-30"
                            y="-44"
                            width="62"
                            height="72"
                            rx="10"
                            fill="#0284C7"
                            fillOpacity="0.06"
                            stroke="#0284C7"
                            strokeWidth="1.5"
                            strokeDasharray="4 3"
                          />
                          <rect
                            x="-36"
                            y="-66"
                            width="74"
                            height="18"
                            rx="5"
                            fill="#0369A1"
                          />
                          <text
                            x="1"
                            y="-54"
                            textAnchor="middle"
                            fill="#FFFFFF"
                            fontSize="8"
                            fontWeight="700"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            Ushlab olib boring
                          </text>
                        </g>
                      )}
                      <g clipPath="url(#pouring-beaker-interior-v4)">
                        <rect
                          x="-22"
                          y={
                            pourPhase === 'pouring'
                              ? `${Math.min(6, -10 + Math.min(12, sessionPouredGrams / 12))}`
                              : '-18'
                          }
                          width="44"
                          height="40"
                          fill={pouring.color}
                          opacity="0.92"
                        />
                      </g>
                      <path
                        d="M -22 -36 L -20 -34 L -20 14 Q -20 20 -14 20 L 14 20 Q 20 20 20 14 L 20 -32 L 26 -38"
                        fill="none"
                        stroke={pourPhase === 'pouring' ? '#059669' : '#0369A1'}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect
                        x="-20"
                        y="-26"
                        width="40"
                        height="24"
                        rx="3"
                        fill="#FFFFFF"
                        fillOpacity="0.94"
                        stroke="#CBD5E1"
                        strokeWidth="0.8"
                      />
                      <text
                        x="0"
                        y="-15"
                        textAnchor="middle"
                        fill="#0F172A"
                        fontSize="7.5"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pouring.formula.slice(0, 7)}
                      </text>
                      <text
                        x="0"
                        y="-5"
                        textAnchor="middle"
                        fill={pourPhase === 'pouring' ? '#059669' : '#0369A1'}
                        fontSize="7"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatGramsSmart(
                          sessionPouredGrams > 0
                            ? sessionPouredGrams
                            : pouring.entry.grams,
                        ).slice(0, 9)}
                      </text>
                    </g>
                  )}

                  {/* Continuous Dynamic Pouring Stream from Beaker Spout into the Flask Neck */}
                  {pouring && isPouringActive && (() => {
                    const neck = getRotatedFlaskMouth(flaskPos, flaskSway);
                    const centerDropY = Math.min(226, liquidTopY + 6) + flaskPos.y;
                    return (
                      <g>
                        {pouring.isSolid ? (
                          <>
                            <circle
                              cx={beakerPos.x - 32}
                              cy={beakerPos.y + 8}
                              r="3"
                              fill={pouring.color}
                              stroke="#64748B"
                              strokeWidth="0.6"
                              className="animate-precipitate"
                            />
                            <circle
                              cx={Math.round((beakerPos.x - 32 + neck.x) / 2)}
                              cy={Math.max(neck.y - 10, beakerPos.y + 32)}
                              r="2.8"
                              fill={pouring.color}
                              stroke="#64748B"
                              strokeWidth="0.6"
                              className="animate-precipitate"
                              style={{ animationDelay: '0.2s' }}
                            />
                            <circle
                              cx={neck.x}
                              cy={neck.y + 40}
                              r="3.2"
                              fill={pouring.color}
                              stroke="#64748B"
                              strokeWidth="0.6"
                              className="animate-precipitate"
                              style={{ animationDelay: '0.42s' }}
                            />
                          </>
                        ) : pouring.isGas ? (
                          <>
                            <path
                              d={`M ${beakerPos.x - 32} ${beakerPos.y - 6} Q ${beakerPos.x - 48} ${beakerPos.y + 18} ${neck.x} ${neck.y + 46}`}
                              fill="none"
                              stroke={pouring.color}
                              strokeWidth="7"
                              strokeLinecap="round"
                              strokeDasharray="6 6"
                              opacity="0.65"
                              className="animate-stream-dash"
                            />
                            <circle
                              cx={neck.x + 6}
                              cy={neck.y - 18}
                              r="5"
                              fill={pouring.color}
                              fillOpacity="0.65"
                              className="animate-steam"
                            />
                            <circle
                              cx={neck.x - 2}
                              cy={neck.y + 6}
                              r="6"
                              fill={pouring.color}
                              fillOpacity="0.55"
                              className="animate-steam"
                              style={{ animationDelay: '0.2s' }}
                            />
                          </>
                        ) : (
                          <>
                            <path
                              d={`M ${beakerPos.x - 32} ${beakerPos.y - 6} Q ${Math.round((beakerPos.x - 32 + neck.x) / 2) - 8} ${beakerPos.y + 14} ${neck.x} ${Math.max(neck.y + 16, centerDropY)}`}
                              fill="none"
                              stroke={pouring.color}
                              strokeWidth="5.5"
                              strokeLinecap="round"
                              opacity="0.82"
                            />
                            <path
                              d={`M ${beakerPos.x - 32} ${beakerPos.y - 6} Q ${Math.round((beakerPos.x - 32 + neck.x) / 2) - 8} ${beakerPos.y + 14} ${neck.x} ${Math.max(neck.y + 16, centerDropY)}`}
                              fill="none"
                              stroke="#FFFFFF"
                              strokeOpacity="0.65"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              className="animate-stream-dash"
                            />
                          </>
                        )}
                      </g>
                    );
                  })()}

                  {/* Draggable & Hyper-Swirling Main Erlenmeyer Flask Group */}
                  <g
                    transform={`translate(${
                      flaskPos.x +
                      flaskSway * 0.45 +
                      (isSwirlingActive && swirlBoost === 'hyper'
                        ? Math.sin(mixVortexPhase * 2.1) * 3.8
                        : 0)
                    }, ${
                      flaskPos.y +
                      (isSwirlingActive && swirlBoost === 'hyper'
                        ? Math.cos(mixVortexPhase * 2.6) * 2.2
                        : 0)
                    }) rotate(${flaskSway}, 140, 224)`}
                    onPointerDown={handleFlaskPointerDown}
                    style={{
                      cursor: handPos
                        ? 'none'
                        : isDraggingFlask
                          ? 'grabbing'
                          : 'grab',
                      transition: isDraggingFlask || isDraggingDial || swirlMode !== 'off'
                        ? 'none'
                        : 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  >
                    {/* Generous transparent hit target (also covers melted bench puddle) */}
                    <path
                      d="M 104 80 L 176 80 L 172 132 L 226 218 Q 230 240 208 240 L 72 240 Q 50 240 54 218 L 108 132 Z"
                      fill="transparent"
                    />
                    <g
                      transform={
                        meltLevel > 0
                          ? `translate(140, ${234 + meltDropY}) scale(${1 + meltLevel * 0.45}, ${Math.max(0.12, 1 - meltLevel * 0.88)}) translate(-140, -234)`
                          : undefined
                      }
                    >
                    <g clipPath="url(#flask-interior-v4)">
                      {/* Frost glaze on dry flask at cryogenic temperatures */}
                      {nonZeroCount === 0 && freezeLevel > 0.04 && (
                        <rect
                          x="54"
                          y={234 - 146 * freezeLevel}
                          width="172"
                          height={146 * freezeLevel}
                          fill="#E0F2FE"
                          fillOpacity={0.35 + freezeLevel * 0.35}
                        />
                      )}

                      {/* Active Gas Vapor Mist inside the Flask when gas-only above condensation point (e.g. N₂ at 22°C) */}
                      {nonZeroCount > 0 &&
                        !isFullyEvaporated &&
                        !isShattered &&
                        isGasOnlyFlask &&
                        !isLiquidNitrogen &&
                        !isSolidNitrogen && (
                          <motion.g
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.4 }}
                          >
                            <rect
                              x="54"
                              y="88"
                              width="172"
                              height="150"
                              fill={liquidColor}
                              fillOpacity="0.26"
                              className="transition-colors duration-500"
                            />
                            {[
                              { cx: 92, cy: 214, r: 4.5, delay: '0s' },
                              { cx: 118, cy: 204, r: 5.5, delay: '0.3s' },
                              { cx: 142, cy: 218, r: 4.8, delay: '0.6s' },
                              { cx: 168, cy: 206, r: 5.2, delay: '0.9s' },
                              { cx: 186, cy: 216, r: 4.0, delay: '0.45s' },
                              { cx: 132, cy: 176, r: 5.0, delay: '0.15s' },
                              { cx: 152, cy: 168, r: 4.4, delay: '0.75s' },
                            ].map((p, idx) => (
                              <circle
                                key={`gas-mist-${idx}`}
                                cx={p.cx}
                                cy={p.cy}
                                r={p.r}
                                fill="#FFFFFF"
                                fillOpacity="0.55"
                                stroke={liquidColor}
                                strokeWidth="1"
                                className="animate-bubble"
                                style={{ animationDelay: p.delay }}
                              />
                            ))}
                            <path
                              d="M 118 220 Q 108 186 124 152 Q 134 128 128 96"
                              fill="none"
                              stroke="#94A3B8"
                              strokeOpacity="0.55"
                              strokeWidth="2"
                              strokeLinecap="round"
                              className="animate-vapor-wisp"
                            />
                            <path
                              d="M 162 220 Q 172 186 156 150 Q 146 126 152 96"
                              fill="none"
                              stroke="#94A3B8"
                              strokeOpacity="0.55"
                              strokeWidth="2"
                              strokeLinecap="round"
                              className="animate-vapor-wisp"
                              style={{ animationDelay: '0.7s' }}
                            />
                          </motion.g>
                        )}

                      {/* Liquid / Cryogenic Liquid Nitrogen / Solid Body (sloshes & forms a tornado vortex when swirling) */}
                      {nonZeroCount > 0 &&
                        !isFullyEvaporated &&
                        !isShattered &&
                        (!isGasOnlyFlask || isLiquidNitrogen || isSolidNitrogen) && (
                          <g
                            transform={
                              flaskSway !== 0 && freezeLevel <= 0.4
                                ? `rotate(${-flaskSway * (swirlBoost === 'hyper' ? 1.55 : 1.2)}, 140, 200)`
                                : undefined
                            }
                          >
                          <motion.g
                            initial={{ opacity: 0, y: 24 }}
                            animate={{ opacity: Math.max(0, 1 - evaporationLevel * 0.9), y: 0 }}
                            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                          >
                            <rect
                              x="-30"
                              y={liquidTopY + 5}
                              width="340"
                              height={Math.max(0, 320 - (liquidTopY + 5))}
                              fill={isLiquidNitrogen ? '#BAE6FD' : displayedLiquidColor}
                              className="transition-colors duration-300"
                            />
                            <path
                              d={`M 20 ${liquidTopY} Q 52 ${liquidTopY - (isBoiling ? 10 : isSwirlingActive ? (swirlBoost === 'hyper' ? 14 : 10) : 6)} 84 ${liquidTopY} T 148 ${liquidTopY} T 212 ${liquidTopY} T 276 ${liquidTopY} T 340 ${liquidTopY} L 340 ${liquidTopY + 26} L 20 ${liquidTopY + 26} Z`}
                              fill={isLiquidNitrogen ? '#BAE6FD' : displayedLiquidColor}
                              className={`${
                                freezeLevel > 0.25
                                  ? ''
                                  : isBoiling || isEvaporating || (isSwirlingActive && swirlBoost === 'hyper')
                                    ? 'animate-wave-boil'
                                    : isPouringActive || swirlMode !== 'off' || Math.abs(flaskSway) > 1.2
                                      ? 'animate-wave-fast'
                                      : 'animate-wave'
                              } transition-colors duration-300`}
                            />

                            {/* Hyper-charged Whirlpool Funnel Cone inside Liquid while Swirling */}
                            {isSwirlingActive && freezeLevel <= 0.25 && (
                              <g>
                                <path
                                  d={`M ${112 + Math.sin(mixVortexPhase) * 6} ${liquidTopY + 2} Q 134 ${liquidTopY + 24} 140 ${Math.min(228, liquidTopY + 42)} Q 146 ${liquidTopY + 24} ${168 + Math.sin(mixVortexPhase) * 6} ${liquidTopY + 2} Z`}
                                  fill="#FFFFFF"
                                  fillOpacity={swirlBoost === 'hyper' ? 0.42 : 0.26}
                                />
                                <ellipse
                                  cx={140 + Math.sin(mixVortexPhase) * 4}
                                  cy={liquidTopY + 3}
                                  rx={swirlBoost === 'hyper' ? 30 : 22}
                                  ry="4.5"
                                  fill="none"
                                  stroke="#FFFFFF"
                                  strokeOpacity="0.8"
                                  strokeWidth="1.6"
                                />
                              </g>
                            )}

                            {/* Unmixed floating reagent layers & solute grains before full mixing */}
                            {nonZeroReagentItems.length >= 2 && mixProgress < 0.98 && (
                              <g opacity={Math.max(0, 1 - mixProgress * 1.02)}>
                                {nonZeroReagentItems.slice(1).map((item, idx) => {
                                  const layerColor = getDistinctSwirlColor(item.reagent.liquidColor, idx + 1);
                                  const bandY = liquidTopY + 4 + idx * 14;
                                  const wobble = Math.sin(mixVortexPhase + idx * 1.5) * (isSwirlingActive ? 14 : 3);
                                  return (
                                    <g key={`unmixed-layer-${item.reagent.id}`}>
                                      <path
                                        d={`M 48 ${bandY} Q 100 ${bandY - 6 + wobble} 145 ${bandY + 4 - wobble * 0.5} T 232 ${bandY + 2} L 232 ${bandY + 20} L 48 ${bandY + 20} Z`}
                                        fill={layerColor}
                                        fillOpacity={0.72}
                                      />
                                      <circle
                                        cx={104 + wobble * 1.4}
                                        cy={Math.min(222, bandY + 12)}
                                        r="4"
                                        fill={layerColor}
                                        stroke="#FFFFFF"
                                        strokeOpacity="0.65"
                                        strokeWidth="0.8"
                                      />
                                      <circle
                                        cx={170 - wobble * 1.2}
                                        cy={Math.min(220, bandY + 16)}
                                        r="3.4"
                                        fill={layerColor}
                                        stroke="#FFFFFF"
                                        strokeOpacity="0.65"
                                        strokeWidth="0.8"
                                      />
                                    </g>
                                  );
                                })}
                              </g>
                            )}

                            {/* Visible Turbo Vortex Streams, Tornado Rings & Blending Droplets while shaking/swirling */}
                            {(isSwirlingActive || (nonZeroReagentItems.length >= 2 && mixProgress > 0.08 && mixProgress < 0.98)) && (
                              <g opacity={nonZeroReagentItems.length >= 2 && mixProgress < 0.98 ? 0.98 : 0.78}>
                                {/* High-speed spiral centrifuge rings */}
                                {isSwirlingActive &&
                                  [0.25, 0.5, 0.78].map((depth, ringIdx) => {
                                    const ry = Math.min(226, liquidTopY + 10 + depth * (224 - liquidTopY));
                                    const ringRx = 20 + depth * 32;
                                    const offsetX = Math.sin(mixVortexPhase * 1.3 + ringIdx) * 8;
                                    return (
                                      <ellipse
                                        key={`centrifuge-ring-${ringIdx}`}
                                        cx={140 + offsetX}
                                        cy={ry}
                                        rx={ringRx}
                                        ry={4 + ringIdx * 1.2}
                                        fill="none"
                                        stroke="#FFFFFF"
                                        strokeOpacity={swirlBoost === 'hyper' ? 0.65 : 0.4}
                                        strokeWidth={swirlBoost === 'hyper' ? 1.9 : 1.2}
                                        strokeDasharray="14 8"
                                        strokeDashoffset={mixVortexPhase * 18}
                                      />
                                    );
                                  })}

                                {(nonZeroReagentItems.length >= 2
                                  ? nonZeroReagentItems
                                  : [
                                      ...nonZeroReagentItems,
                                      {
                                        reagent: {
                                          id: 'sheen',
                                          liquidColor: '#FFFFFF',
                                        } as Reagent,
                                        entry: nonZeroReagentItems[0].entry,
                                      },
                                      {
                                        reagent: {
                                          id: 'sheen2',
                                          liquidColor: '#BAE6FD',
                                        } as Reagent,
                                        entry: nonZeroReagentItems[0].entry,
                                      },
                                    ]
                                ).map((item, idx) => {
                                  const ribbonColor =
                                    item.reagent.id === 'sheen'
                                      ? '#FFFFFF'
                                      : item.reagent.id === 'sheen2'
                                        ? '#BAE6FD'
                                        : getDistinctSwirlColor(item.reagent.liquidColor, idx);
                                  const phase = mixVortexPhase + idx * 1.9;
                                  const midY = Math.min(222, (liquidTopY + 232) / 2);
                                  const rx =
                                    (swirlBoost === 'hyper' ? 50 : 40) * (1 - mixProgress * 0.25) +
                                    Math.sin(phase) * 12;
                                  const cx1 = 140 + Math.cos(phase) * rx;
                                  const cx2 = 140 - Math.cos(phase + 0.8) * rx;
                                  const cy1 = Math.max(liquidTopY + 8, midY - 16 + Math.sin(phase) * 12);
                                  const cy2 = Math.min(228, midY + 16 - Math.sin(phase) * 12);
                                  return (
                                    <g key={`vortex-stream-${item.reagent.id}-${idx}`}>
                                      <path
                                        d={`M ${cx1} ${cy1} Q 140 ${midY + Math.sin(phase * 1.6) * 18} ${cx2} ${cy2}`}
                                        fill="none"
                                        stroke={ribbonColor}
                                        strokeOpacity={item.reagent.id.startsWith('sheen') ? 0.72 : 0.9}
                                        strokeWidth={nonZeroReagentItems.length >= 2 ? 6.2 : 4.2}
                                        strokeLinecap="round"
                                      />
                                      <path
                                        d={`M ${cx2} ${cy1 + 6} Q 140 ${midY - Math.cos(phase * 1.4) * 16} ${cx1} ${cy2 - 4}`}
                                        fill="none"
                                        stroke={ribbonColor}
                                        strokeOpacity={0.55}
                                        strokeWidth={3.2}
                                        strokeLinecap="round"
                                      />
                                      <circle
                                        cx={140 + Math.sin(phase * 1.4) * (rx * 0.9)}
                                        cy={Math.max(liquidTopY + 6, midY + Math.cos(phase * 1.7) * 14)}
                                        r={nonZeroReagentItems.length >= 2 ? 4.6 : 3.4}
                                        fill={ribbonColor}
                                        fillOpacity="0.92"
                                        stroke="#FFFFFF"
                                        strokeOpacity="0.7"
                                        strokeWidth="0.8"
                                      />
                                      <circle
                                        cx={140 - Math.cos(phase * 1.2) * (rx * 0.76)}
                                        cy={Math.min(225, midY - Math.sin(phase * 1.3) * 13)}
                                        r={nonZeroReagentItems.length >= 2 ? 3.8 : 2.8}
                                        fill={ribbonColor}
                                        fillOpacity="0.88"
                                      />
                                    </g>
                                  );
                                })}

                                {/* Whipped splash droplets flying above liquid surface during hyper swirling */}
                                {isSwirlingActive && swirlBoost === 'hyper' && (
                                  <g>
                                    {[0, 1, 2, 3].map((sIdx) => {
                                      const spPhase = mixVortexPhase * 1.5 + sIdx * 1.57;
                                      return (
                                        <circle
                                          key={`hyper-splash-${sIdx}`}
                                          cx={140 + Math.sin(spPhase) * 34}
                                          cy={Math.max(106, liquidTopY - 8 - Math.abs(Math.cos(spPhase)) * 18)}
                                          r="2.6"
                                          fill={displayedLiquidColor}
                                          stroke="#FFFFFF"
                                          strokeWidth="0.8"
                                        />
                                      );
                                    })}
                                  </g>
                                )}
                              </g>
                            )}

                            {isPouringActive && freezeLevel < 0.3 && (
                              <ellipse
                                cx="140"
                                cy={liquidTopY + 2}
                                rx="22"
                                ry="4"
                                fill="none"
                                stroke="#FFFFFF"
                                strokeWidth="1.8"
                                className="animate-splash-ripple"
                              />
                            )}

                          {/* Progressive Ice Solidification Overlay as temperature drops below 0°C */}
                          {freezeLevel > 0.02 && (
                            <g>
                              <rect
                                x="54"
                                y={liquidTopY - 2}
                                width="172"
                                height={(236 - liquidTopY) * freezeLevel}
                                fill="#E0F2FE"
                                fillOpacity={0.45 + freezeLevel * 0.45}
                              />
                              <line
                                x1="60"
                                y1={liquidTopY}
                                x2="220"
                                y2={liquidTopY}
                                stroke="#FFFFFF"
                                strokeWidth="2.2"
                                strokeOpacity={0.85}
                              />
                              {freezeLevel > 0.25 && (
                                <g stroke="#7DD3FC" strokeWidth="1.2" opacity={freezeLevel}>
                                  <line x1="92" y1={liquidTopY + 6} x2="108" y2={liquidTopY + 28} />
                                  <line x1="168" y1={liquidTopY + 8} x2="152" y2={liquidTopY + 34} />
                                  <line x1="126" y1={liquidTopY + 14} x2="144" y2={liquidTopY + 42} />
                                </g>
                              )}
                              {freezeLevel > 0.5 && (
                                <g opacity={0.85}>
                                  <polygon points="102,208 107,215 102,222 97,215" fill="#F0F9FF" stroke="#38BDF8" strokeWidth="1" />
                                  <polygon points="145,194 151,202 145,210 139,202" fill="#F0F9FF" stroke="#38BDF8" strokeWidth="1" />
                                  <polygon points="176,210 181,217 176,224 171,217" fill="#F0F9FF" stroke="#38BDF8" strokeWidth="1" />
                                </g>
                              )}
                            </g>
                          )}
                        </motion.g>
                          </g>
                      )}

                      {/* Shattered Ice Chunks inside the flask when broken at -273°C */}
                      {isShattered && nonZeroCount > 0 && (
                        <g>
                          <polygon points="78,228 96,210 112,232" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.2" />
                          <polygon points="116,232 132,204 152,230" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.2" />
                          <polygon points="154,230 174,212 198,232" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.2" />
                          <polygon points="104,198 118,184 128,202" fill="#F0F9FF" stroke="#38BDF8" strokeWidth="1" />
                          <polygon points="148,194 166,182 172,202" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1" />
                        </g>
                      )}

                      {/* Dry Precipitate / Crystal Residue ("Cho'kma") remaining at the bottom above 200°C */}
                      {isFullyEvaporated && hasResidueOrPrecipitate && !isShattered && (
                        <g>
                          <path
                            d="M 66 221 Q 104 212 140 219 Q 178 225 214 218 L 218 236 L 62 236 Z"
                            fill={residueColor}
                            stroke="#64748B"
                            strokeWidth="1.2"
                          />
                          <circle cx="96" cy="226" r="2.6" fill="#FFFFFF" fillOpacity="0.55" />
                          <circle cx="128" cy="229" r="3" fill="#475569" fillOpacity="0.35" />
                          <circle cx="156" cy="225" r="2.4" fill="#FFFFFF" fillOpacity="0.55" />
                          <circle cx="182" cy="228" r="2.8" fill="#475569" fillOpacity="0.35" />
                          <text
                            x="140"
                            y="210"
                            textAnchor="middle"
                            fill="#334155"
                            fontSize="8.5"
                            fontWeight="700"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            Cho‘kma
                          </text>
                        </g>
                      )}

                      {/* Falling Precipitate Particles + Settled Layer while liquid is present */}
                      {reactionOutcome?.hasPrecipitate && !isFullyEvaporated && !isShattered && (
                        <g>
                          <circle
                            cx="112"
                            cy="204"
                            r="2.8"
                            fill={reactionOutcome.precipitateColor || '#475569'}
                            className="animate-precipitate"
                          />
                          <circle
                            cx="144"
                            cy="196"
                            r="3.2"
                            fill={reactionOutcome.precipitateColor || '#475569'}
                            className="animate-precipitate"
                            style={{ animationDelay: '0.6s' }}
                          />
                          <circle
                            cx="168"
                            cy="206"
                            r="2.5"
                            fill={reactionOutcome.precipitateColor || '#475569'}
                            className="animate-precipitate"
                            style={{ animationDelay: '1.2s' }}
                          />
                          <path
                            d="M 62 220 Q 105 213 140 220 Q 175 227 218 219 L 218 238 L 62 238 Z"
                            fill={reactionOutcome.precipitateColor || '#475569'}
                            opacity="0.92"
                          />
                        </g>
                      )}

                      {/* Vigorous Rolling Boil ("biqirlab qaynash") at >= 100°C */}
                      {isBoiling && (
                        <g>
                          {/* Bottom & mid-column rapid rising boiling bubbles */}
                          {[
                            { cx: 86, cy: 229, r: 4.6, dur: '0.62s', delay: '0s', tall: false },
                            { cx: 100, cy: 227, r: 6.0, dur: '0.74s', delay: '0.14s', tall: true },
                            { cx: 114, cy: 230, r: 4.5, dur: '0.56s', delay: '0.32s', tall: false },
                            { cx: 128, cy: 225, r: 6.6, dur: '0.70s', delay: '0.08s', tall: true },
                            { cx: 142, cy: 229, r: 5.4, dur: '0.60s', delay: '0.42s', tall: false },
                            { cx: 158, cy: 226, r: 6.2, dur: '0.76s', delay: '0.24s', tall: true },
                            { cx: 174, cy: 229, r: 4.8, dur: '0.64s', delay: '0.48s', tall: false },
                            { cx: 190, cy: 228, r: 4.0, dur: '0.58s', delay: '0.12s', tall: false },
                            { cx: 96, cy: Math.round((liquidTopY + 224) / 2), r: 4.8, dur: '0.50s', delay: '0.05s', tall: false },
                            { cx: 120, cy: Math.round((liquidTopY + 220) / 2), r: 5.6, dur: '0.54s', delay: '0.28s', tall: false },
                            { cx: 140, cy: Math.round((liquidTopY + 226) / 2), r: 6.0, dur: '0.48s', delay: '0.17s', tall: false },
                            { cx: 160, cy: Math.round((liquidTopY + 218) / 2), r: 5.2, dur: '0.52s', delay: '0.39s', tall: false },
                            { cx: 180, cy: Math.round((liquidTopY + 222) / 2), r: 4.4, dur: '0.46s', delay: '0.21s', tall: false },
                          ].map((b, idx) => (
                            <circle
                              key={`boil-b-${idx}`}
                              cx={b.cx}
                              cy={Math.max(liquidTopY + 10, b.cy)}
                              r={b.r}
                              fill="#FFFFFF"
                              fillOpacity="0.94"
                              stroke="#0284C7"
                              strokeOpacity="0.72"
                              strokeWidth="1.05"
                              className={b.tall ? 'animate-boil-bubble-tall' : 'animate-boil-bubble'}
                              style={{ animationDuration: b.dur, animationDelay: b.delay }}
                            />
                          ))}

                          {/* Foaming popping boil domes & jumping splash droplets right on the liquid surface */}
                          {[
                            { cx: 88, r: 4.6, delay: '0s' },
                            { cx: 105, r: 5.6, delay: '0.18s' },
                            { cx: 122, r: 6.2, delay: '0.07s' },
                            { cx: 140, r: 6.6, delay: '0.28s' },
                            { cx: 158, r: 5.8, delay: '0.13s' },
                            { cx: 175, r: 5.0, delay: '0.35s' },
                            { cx: 190, r: 4.2, delay: '0.21s' },
                          ].map((drop, idx) => (
                            <g key={`boil-surf-${idx}`}>
                              <circle
                                cx={drop.cx}
                                cy={liquidTopY + 1}
                                r={drop.r}
                                fill="#FFFFFF"
                                fillOpacity="0.82"
                                stroke="#0284C7"
                                strokeOpacity="0.55"
                                strokeWidth="0.9"
                                className="animate-boil-dome"
                                style={{ animationDelay: drop.delay }}
                              />
                              <ellipse
                                cx={drop.cx}
                                cy={liquidTopY + 1}
                                rx={drop.r * 1.65}
                                ry="2.4"
                                fill="none"
                                stroke="#FFFFFF"
                                strokeOpacity="0.92"
                                strokeWidth="1.4"
                                className="animate-splash-ripple"
                                style={{ animationDuration: '0.48s', animationDelay: drop.delay }}
                              />
                              <circle
                                cx={drop.cx}
                                cy={liquidTopY - 2}
                                r={drop.r * 0.52}
                                fill="#93C5FD"
                                stroke="#0284C7"
                                strokeWidth="0.9"
                                className="animate-boil-drop"
                                style={{ animationDelay: drop.delay }}
                              />
                            </g>
                          ))}
                        </g>
                      )}

                      {/* Chemical Reaction Gas Bubbles (below 100°C when reaction produces gas) */}
                      {!isFullyEvaporated &&
                        !isBoiling &&
                        freezeCleared &&
                        reactionOutcome?.hasBubbles && (
                          <g>
                            <circle
                              cx="108"
                              cy={Math.max(liquidTopY + 6, 218)}
                              r="4.5"
                              fill="#FFFFFF"
                              fillOpacity="0.9"
                              stroke="#94A3B8"
                              strokeWidth="0.8"
                              className="animate-bubble"
                            />
                            <circle
                              cx="138"
                              cy={Math.max(liquidTopY + 8, 223)}
                              r="5.5"
                              fill="#FFFFFF"
                              fillOpacity="0.9"
                              stroke="#94A3B8"
                              strokeWidth="0.8"
                              className="animate-bubble"
                              style={{ animationDelay: '0.35s' }}
                            />
                            <circle
                              cx="166"
                              cy={Math.max(liquidTopY + 5, 216)}
                              r="4"
                              fill="#FFFFFF"
                              fillOpacity="0.9"
                              stroke="#94A3B8"
                              strokeWidth="0.8"
                              className="animate-bubble"
                              style={{ animationDelay: '0.8s' }}
                            />
                            <circle
                              cx="124"
                              cy={Math.max(liquidTopY + 7, 221)}
                              r="3.5"
                              fill="#FFFFFF"
                              fillOpacity="0.9"
                              stroke="#94A3B8"
                              strokeWidth="0.8"
                              className="animate-bubble"
                              style={{ animationDelay: '1.2s' }}
                            />
                          </g>
                        )}
                    </g>

                    {/* Main Flask Glass Outline */}
                    <path
                      d="M 112 84 L 116 88 L 116 134 L 66 220 Q 60 234 76 234 L 204 234 Q 220 234 214 220 L 164 134 L 164 88 L 168 84"
                      fill={flaskFillColor}
                      fillOpacity={meltLevel > 0.15 ? Math.max(0.45, meltLevel * 0.72) : 0}
                      stroke={flaskStrokeColor}
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <line
                      x1="110"
                      y1="84"
                      x2="170"
                      y2="84"
                      stroke={flaskStrokeColor}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />

                    {/* Glass Specular Highlight */}
                    <path
                      d="M 82 214 L 118 148"
                      stroke="#FFFFFF"
                      strokeOpacity="0.65"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />

                    {/* Volume Tick Marks */}
                    <line x1="96" y1="205" x2="108" y2="205" stroke="#64748B" strokeWidth="1.2" />
                    <line x1="104" y1="185" x2="114" y2="185" stroke="#64748B" strokeWidth="1.2" />
                    <line x1="112" y1="165" x2="120" y2="165" stroke="#64748B" strokeWidth="1.2" />
                  </g>

                  {/* Melted Glass Flowing Down Through Tripod onto the Laboratory Bench (y = 313) */}
                  {meltLevel > 0.15 && (() => {
                    const moltenMainFill =
                      freezeLevel > 0.15
                        ? '#BAE6FD'
                        : isHotMolten
                          ? '#FB923C'
                          : '#CBD5E1';
                    const moltenMainStroke =
                      freezeLevel > 0.15
                        ? '#0284C7'
                        : isHotMolten
                          ? '#FACC15'
                          : '#475569';
                    const dripStartY = Math.min(308, 236 + flaskPos.y);
                    const dripMidY = (dripStartY + 313) / 2;
                    return (
                      <g transform={`translate(${flaskPos.x}, 0)`}>
                        {/* Small molten glass remnant clinging to tripod ring */}
                        <ellipse
                          cx="140"
                          cy="237"
                          rx={Math.max(14, 34 * (1 - meltLevel * 0.55))}
                          ry="3.5"
                          fill={moltenMainFill}
                          fillOpacity="0.85"
                          stroke={moltenMainStroke}
                          strokeWidth="1.1"
                        />

                        {/* Viscous molten glass strands dripping straight down to the bench */}
                        {dripStartY < 306 && (
                          <g opacity={Math.min(0.95, 0.35 + meltLevel * 0.65)}>
                            <path
                              d={`M 110 ${dripStartY} Q 106 ${dripMidY} 102 313`}
                              fill="none"
                              stroke={moltenMainFill}
                              strokeWidth={3.5 + meltLevel * 2.5}
                              strokeLinecap="round"
                            />
                            <path
                              d={`M 140 ${dripStartY} Q 143 ${dripMidY} 140 313`}
                              fill="none"
                              stroke={moltenMainStroke}
                              strokeWidth={4 + meltLevel * 3}
                              strokeLinecap="round"
                            />
                            <path
                              d={`M 170 ${dripStartY} Q 174 ${dripMidY} 178 313`}
                              fill="none"
                              stroke={moltenMainFill}
                              strokeWidth={3.5 + meltLevel * 2.5}
                              strokeLinecap="round"
                            />
                          </g>
                        )}

                        {/* Wide Melted Glass Puddle spread out down on the bench */}
                        <ellipse
                          cx="140"
                          cy="313"
                          rx={40 + meltLevel * 68}
                          ry={5 + meltLevel * 6.5}
                          fill={moltenMainFill}
                          fillOpacity={Math.min(0.96, 0.45 + meltLevel * 0.5)}
                          stroke={moltenMainStroke}
                          strokeWidth="1.8"
                        />

                        {/* Continuous falling molten glass drops from tripod down onto the bench */}
                        {isHotMolten && freezeLevel <= 0.15 && dripStartY < 304 && (
                          <>
                            <circle
                              cx="104"
                              cy={dripStartY + 2}
                              r="4"
                              fill="#F97316"
                              className="animate-molten-drip"
                            />
                            <circle
                              cx="174"
                              cy={dripStartY + 2}
                              r="3.8"
                              fill="#FACC15"
                              className="animate-molten-drip"
                              style={{ animationDelay: '0.55s' }}
                            />
                            <circle
                              cx="140"
                              cy={dripStartY + 4}
                              r="4.5"
                              fill="#EA580C"
                              className="animate-molten-drip"
                              style={{ animationDelay: '0.95s' }}
                            />
                          </>
                        )}

                        {/* Frozen crystalline ice layer & spikes over the melted glass puddle at <= 0°C */}
                        {freezeLevel > 0.08 && (
                          <g opacity={Math.min(1, 0.35 + freezeLevel * 0.7)}>
                            <ellipse
                              cx="140"
                              cy="311"
                              rx={34 + meltLevel * 58}
                              ry={3 + meltLevel * 4}
                              fill="#E0F2FE"
                              stroke="#FFFFFF"
                              strokeWidth="1.4"
                            />
                            <polygon points="84,311 94,292 104,311" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.1" />
                            <polygon points="124,311 140,285 156,311" fill="#F0F9FF" stroke="#0284C7" strokeWidth="1.2" />
                            <polygon points="168,311 182,293 196,311" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.1" />
                          </g>
                        )}
                      </g>
                    );
                  })()}

                  {/* Cryogenic Shatter Cracks & Flying Ice/Glass Shards at -273 °C */}
                  {isShattered && (
                    <g transform={`translate(${flaskPos.x}, 0)`}>
                      {meltLevel > 0.15 ? (
                        /* Shatter cracks directly on the frozen melted glass puddle down on the bench */
                        <g>
                          <path
                            d="M 82 311 L 104 303 L 122 316 L 144 300 L 168 316 L 198 305"
                            fill="none"
                            stroke="#0F172A"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M 138 290 L 130 315"
                            fill="none"
                            stroke="#0284C7"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                          <polygon
                            points="90,300 100,294 96,306"
                            fill="#BAE6FD"
                            stroke="#0284C7"
                            strokeWidth="1"
                            className="animate-shard-left"
                          />
                          <polygon
                            points="184,300 194,294 190,306"
                            fill="#E0F2FE"
                            stroke="#0284C7"
                            strokeWidth="1"
                            className="animate-shard-right"
                          />
                          <polygon
                            points="134,286 144,276 148,290"
                            fill="#BAE6FD"
                            stroke="#334155"
                            strokeWidth="1"
                            className="animate-shard-up"
                          />
                        </g>
                      ) : (
                        <>
                          {/* Jagged fracture lines across the unmelted frozen flask */}
                          <path
                            d="M 142 146 L 130 168 L 146 184 L 122 206 L 136 226"
                            fill="none"
                            stroke="#0F172A"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M 130 168 L 96 188 L 78 214"
                            fill="none"
                            stroke="#0284C7"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                          <path
                            d="M 146 184 L 182 198 L 204 220"
                            fill="none"
                            stroke="#0284C7"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                          <path
                            d="M 138 158 L 166 150"
                            fill="none"
                            stroke="#334155"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                          />

                          {/* Flying shattered ice & glass shards */}
                          <polygon
                            points="88,186 98,180 94,194"
                            fill="#BAE6FD"
                            stroke="#0284C7"
                            strokeWidth="1"
                            className="animate-shard-left"
                          />
                          <polygon
                            points="186,188 198,182 194,196"
                            fill="#E0F2FE"
                            stroke="#0284C7"
                            strokeWidth="1"
                            className="animate-shard-right"
                          />
                          <polygon
                            points="134,142 144,132 148,146"
                            fill="#BAE6FD"
                            stroke="#334155"
                            strokeWidth="1"
                            className="animate-shard-up"
                          />
                        </>
                      )}
                    </g>
                  )}
                  </g>

                  {/* Interactive Swirl / Shaker Track right under the Flask ("Tagiga chayqaltirgich") */}
                  <g
                    onPointerDown={handleDialPointerDown}
                    style={{
                      cursor: handPos ? 'none' : isDraggingDial ? 'grabbing' : 'ew-resize',
                    }}
                  >
                    <rect x="20" y="324" width="280" height="34" rx="8" fill="transparent" />
                    <rect
                      x="58"
                      y="335"
                      width="204"
                      height="8"
                      rx="4"
                      fill="#E2E8F0"
                      stroke="#CBD5E1"
                      strokeWidth="1"
                    />
                    <line x1="160" y1="331" x2="160" y2="347" stroke="#94A3B8" strokeWidth="1.5" />
                    {Math.abs(flaskSway) > 0.4 && (
                      <rect
                        x={flaskSway >= 0 ? 160 : 160 + (flaskSway / swirlMaxAngle) * 96}
                        y="335"
                        width={Math.min(96, Math.abs((flaskSway / swirlMaxAngle) * 96))}
                        height="8"
                        rx="4"
                        fill="#0284C7"
                        fillOpacity="0.72"
                      />
                    )}
                    <text
                      x="30"
                      y="342"
                      textAnchor="middle"
                      fill="#475569"
                      fontSize="8"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      ◀ Chap
                    </text>
                    <text
                      x="290"
                      y="342"
                      textAnchor="middle"
                      fill="#475569"
                      fontSize="8"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      O‘ng ▶
                    </text>
                    {/* Draggable Shaker Handle */}
                    <g transform={`translate(${160 + Math.max(-96, Math.min(96, (flaskSway / swirlMaxAngle) * 96))}, 339)`}>
                      <circle
                        cx="0"
                        cy="0"
                        r="11"
                        fill={Math.abs(flaskSway) < 0.5 ? '#FFFFFF' : '#0284C7'}
                        stroke={Math.abs(flaskSway) < 0.5 ? '#0284C7' : '#0369A1'}
                        strokeWidth="2"
                      />
                      <line
                        x1="-3"
                        y1="-4"
                        x2="-3"
                        y2="4"
                        stroke={Math.abs(flaskSway) < 0.5 ? '#0284C7' : '#FFFFFF'}
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                      <line
                        x1="0"
                        y1="-4"
                        x2="0"
                        y2="4"
                        stroke={Math.abs(flaskSway) < 0.5 ? '#0284C7' : '#FFFFFF'}
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                      <line
                        x1="3"
                        y1="-4"
                        x2="3"
                        y2="4"
                        stroke={Math.abs(flaskSway) < 0.5 ? '#0284C7' : '#FFFFFF'}
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </g>
                  </g>

                  {/* Interactive Virtual Hand ("Teginganda qo'l paydo bo'ladi, issiqqa olib borganda kuyadi") */}
                  {handPos && (() => {
                    const skinBase =
                      handBurnLevel > 0.55
                        ? blendHexColors('#EF4444', '#7F1D1D', (handBurnLevel - 0.55) / 0.45)
                        : blendHexColors('#FED7AA', '#EF4444', handBurnLevel / 0.55);
                    const skinShade =
                      handBurnLevel > 0.55
                        ? '#450A0A'
                        : blendHexColors('#FDBA74', '#B91C1C', handBurnLevel / 0.55);
                    const skinStroke = handBurnLevel > 0.2 ? '#7F1D1D' : '#9A3412';
                    const isGripping =
                      isHandPressing || isDraggingFlask || isDraggingBeaker || isDraggingDial;
                    return (
                      <g
                        transform={`translate(${handPos.x}, ${handPos.y})`}
                        style={{ pointerEvents: 'none' }}
                      >
                        <g className={handBurnLevel > 0.18 ? 'animate-hand-burn' : ''}>
                          {/* Hot Burn Scorch Aura around hand */}
                          {handBurnLevel > 0.08 && (
                            <circle
                              cx="0"
                              cy="2"
                              r={16 + handBurnLevel * 10}
                              fill="#F97316"
                              fillOpacity={0.18 + handBurnLevel * 0.25}
                            />
                          )}

                          {/* Rising Smoke Plumes when Hand Burns */}
                          {handBurnLevel > 0.15 && (
                            <g opacity={Math.min(1, handBurnLevel * 1.2)}>
                              <path
                                d="M -6 -10 Q -12 -24 -4 -36"
                                fill="none"
                                stroke="#64748B"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                                className="animate-vapor-wisp"
                              />
                              <path
                                d="M 6 -12 Q 12 -26 5 -40"
                                fill="none"
                                stroke="#475569"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                className="animate-vapor-wisp"
                                style={{ animationDelay: '0.35s' }}
                              />
                              <circle
                                cx="-4"
                                cy="-24"
                                r="4.5"
                                fill="#94A3B8"
                                fillOpacity="0.7"
                                className="animate-steam"
                              />
                              <circle
                                cx="6"
                                cy="-30"
                                r="5.2"
                                fill="#CBD5E1"
                                fillOpacity="0.75"
                                className="animate-steam"
                                style={{ animationDelay: '0.4s' }}
                              />
                            </g>
                          )}

                          {/* Illustrated Lab Hand (Open Reaching vs Gripping Fist) */}
                          <g transform={isGripping ? 'scale(0.95) rotate(-10)' : 'rotate(-14)'}>
                            {/* Wrist / Forearm cuff */}
                            <rect
                              x="-6"
                              y="10"
                              width="13"
                              height="11"
                              rx="3"
                              fill="#E2E8F0"
                              stroke="#475569"
                              strokeWidth="1.2"
                            />
                            {isGripping ? (
                              <>
                                {/* Gripping Hand */}
                                <path
                                  d="M -10 -2 C -12 -9 -7 -13 -3 -11 L -3 -13 C 0 -16 4 -15 5 -11 C 8 -14 11 -12 11 -7 C 13 -5 13 3 9 8 L 7 12 L -7 12 L -11 6 C -14 2 -13 -2 -10 -2 Z"
                                  fill={skinBase}
                                  stroke={skinStroke}
                                  strokeWidth="1.5"
                                  strokeLinejoin="round"
                                />
                                <path
                                  d="M -5 -4 Q 0 -1 4 -4 M -4 1 Q 1 4 6 1"
                                  fill="none"
                                  stroke={skinShade}
                                  strokeWidth="1.2"
                                  strokeLinecap="round"
                                />
                              </>
                            ) : (
                              <>
                                {/* Open Hand with Fingers */}
                                <path
                                  d="M -11 2 C -15 -2 -13 -7 -9 -5 L -7 -1 L -8 -13 C -8 -16 -4 -16 -4 -13 L -3 -4 L -2 -16 C -2 -19 2 -19 2 -16 L 2 -4 L 4 -14 C 4 -17 8 -17 8 -14 L 7 -3 L 9 -10 C 10 -13 13 -12 12 -8 L 10 5 C 9 10 7 12 7 12 L -7 12 C -9 10 -10 5 -11 2 Z"
                                  fill={skinBase}
                                  stroke={skinStroke}
                                  strokeWidth="1.5"
                                  strokeLinejoin="round"
                                />
                                <path
                                  d="M -4 3 Q 1 0 5 4"
                                  fill="none"
                                  stroke={skinShade}
                                  strokeWidth="1.1"
                                  strokeLinecap="round"
                                />
                              </>
                            )}
                          </g>

                          {/* Flame licks on the hand at high burn */}
                          {handBurnLevel > 0.35 && (
                            <g transform="translate(0, -8)">
                              <path
                                d="M -5 2 C -8 -7 -4 -14 0 -18 C 4 -14 8 -7 5 2 Z"
                                fill="#F97316"
                                fillOpacity="0.9"
                                className="animate-flame"
                              />
                              <path
                                d="M -2 2 C -4 -4 -2 -9 0 -12 C 2 -9 4 -4 2 2 Z"
                                fill="#FDE047"
                                fillOpacity="0.95"
                                className="animate-flame-inner"
                              />
                            </g>
                          )}

                          {/* Live Burn Badge right beside the hand */}
                          {handBurnLevel > 0.14 && (
                            <g transform="translate(18, -20)">
                              <rect
                                x="0"
                                y="-11"
                                width="66"
                                height="18"
                                rx="5"
                                fill="#DC2626"
                                stroke="#FEF2F2"
                                strokeWidth="1"
                              />
                              <text
                                x="33"
                                y="1"
                                textAnchor="middle"
                                fill="#FFFFFF"
                                fontSize="7.8"
                                fontWeight="800"
                                fontFamily="Plus Jakarta Sans, sans-serif"
                              >
                                🔥 QO‘L KUYDI!
                              </text>
                            </g>
                          )}
                        </g>
                      </g>
                    );
                  })()}
                </svg>

                {/* Flask Position, Swirling Shaker Control ("Chayqaltirgich") & Flame Power Controls */}
                <div className="w-full mt-2 space-y-2">
                  {/* Swirl / Shaker Bar directly beneath the flask */}
                  <div className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                        <RotateCw className="w-3.5 h-3.5 text-sky-700" />
                        Idishni chayqaltirish
                      </span>
                      <div className="flex items-center gap-1.5">
                        {nonZeroCount >= 2 && (
                          <span
                            className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded border ${
                              mixProgress >= 0.98
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : 'border-amber-200 bg-amber-50 text-amber-800'
                            }`}
                          >
                            {mixProgress >= 0.98
                              ? 'Aralashdi · 100%'
                              : `Aralashish · ${Math.round(mixProgress * 100)}%`}
                          </span>
                        )}
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded border border-sky-200 bg-sky-50 text-sky-800">
                          {swirlMode === 'auto'
                            ? swirlBoost === 'hyper'
                              ? '⚡ Giper aylanish'
                              : 'Chayqalmoqda'
                            : Math.abs(flaskSway) < 0.8
                              ? 'Tinch'
                              : flaskSway < 0
                                ? 'Chapga chayqaldi'
                                : 'O‘ngga chayqaldi'}
                        </span>
                        {(swirlMode !== 'off' || Math.abs(flaskSway) >= 0.8) && (
                          <button
                            type="button"
                            onClick={() => {
                              setSwirlMode('off');
                              setFlaskSway(0);
                            }}
                            className="px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                          >
                            To‘xtatish
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => triggerSwirlPulse(-1, swirlMaxAngle)}
                        aria-label="Idishni chapga chayqash"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Chapga
                      </button>
                      <input
                        type="range"
                        aria-label="Idishni chapga va o‘ngga chayqaltirish"
                        min={-swirlMaxAngle}
                        max={swirlMaxAngle}
                        step={0.5}
                        value={flaskSway}
                        onPointerDown={() => {
                          ensureAudioContext();
                          setSwirlMode('off');
                        }}
                        onPointerUp={() => {
                          if (Math.abs(flaskSwayRef.current) > 1.5) {
                            triggerSwirlPulse(
                              flaskSwayRef.current < 0 ? -1 : 1,
                              Math.abs(flaskSwayRef.current),
                            );
                          } else {
                            setFlaskSway(0);
                          }
                        }}
                        onChange={(e) => setFlaskSway(Number(e.target.value))}
                        className="flex-1 accent-sky-700 cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => triggerSwirlPulse(1, swirlMaxAngle)}
                        aria-label="Idishni o‘ngga chayqash"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-sky-200 bg-sky-50 text-xs font-medium text-sky-800 hover:bg-sky-100 transition-colors whitespace-nowrap"
                      >
                        O‘ngga
                        <RotateCw className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => triggerSwirlPulse(-1, swirlMaxAngle)}
                        className="py-1 rounded border border-slate-200 bg-slate-50 hover:border-slate-300 text-[11px] font-medium text-slate-700 transition-colors"
                      >
                        ◀ Chapga chayqash
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          ensureAudioContext();
                          setSwirlMode((prev) => {
                            if (prev === 'auto') {
                              setFlaskSway(0);
                              return 'off';
                            }
                            return 'auto';
                          });
                        }}
                        className={`py-1 rounded border text-[11px] font-medium transition-colors ${
                          swirlMode === 'auto'
                            ? 'bg-sky-700 text-white border-sky-700'
                            : 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100'
                        }`}
                      >
                        {swirlMode === 'auto' ? 'To‘xtatish' : 'Chayqaltirish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerSwirlPulse(1, swirlMaxAngle)}
                        className="py-1 rounded border border-slate-200 bg-slate-50 hover:border-slate-300 text-[11px] font-medium text-slate-700 transition-colors"
                      >
                        O‘ngga chayqash ▶
                      </button>
                    </div>

                    {/* Swirl Power / Boost Tier Selector ("Aylantirish kuchi") */}
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                        <Zap className="w-3 h-3 text-amber-600" />
                        Chayqaltirish kuchi:
                      </span>
                      <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 gap-0.5">
                        {(
                          [
                            { id: 'normal', label: 'Oddiy' },
                            { id: 'strong', label: 'Kuchli' },
                            { id: 'hyper', label: '⚡ Giper (∞%)' },
                          ] as const
                        ).map((tier) => (
                          <button
                            key={tier.id}
                            type="button"
                            onClick={() => {
                              ensureAudioContext();
                              setSwirlBoost(tier.id);
                              if (swirlMode === 'off') {
                                setSwirlMode('auto');
                              }
                            }}
                            className={`px-2 py-0.5 rounded font-medium transition-colors ${
                              swirlBoost === tier.id
                                ? tier.id === 'hyper'
                                  ? 'bg-amber-600 text-white'
                                  : 'bg-sky-700 text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {tier.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 px-1">
                    <span className="inline-flex items-center gap-1">
                      <Move className="w-3.5 h-3.5 text-slate-400" />
                      {flaskPos.x !== 0 || flaskPos.y !== 0
                        ? isFlaskOffFlame && isHeating
                          ? 'Kolba olovdan chetga qo‘yildi (sovumoqda)'
                          : 'Kolba joyidan qo‘zg‘atildi'
                        : 'Kolbani ushlab joyidan qo‘zg‘atishingiz mumkin'}
                    </span>
                    {(flaskPos.x !== 0 || flaskPos.y !== 0) && (
                      <button
                        type="button"
                        onClick={() => setFlaskPos({ x: 0, y: 0 })}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-sky-200 bg-sky-50 text-sky-800 font-medium hover:bg-sky-100 transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Shtativga qaytarish
                      </button>
                    )}
                  </div>

                  {/* Direct Burner Flame Control (Past / O'rta / Baland) */}
                  <div className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                        <Flame
                          className={`w-3.5 h-3.5 ${
                            isHeating ? 'text-orange-600' : 'text-slate-400'
                          }`}
                        />
                        Gorelka olovi
                      </span>
                      <span
                        className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded border ${
                          !isHeating
                            ? 'bg-slate-50 text-slate-600 border-slate-200'
                            : activeFlamePower <= 32
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : activeFlamePower <= 66
                                ? 'bg-orange-50 text-orange-800 border-orange-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                        }`}
                      >
                        {flameTierLabel}
                        {isHeating ? ` · ${activeFlamePower}%` : ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleFlamePowerChange(activeFlamePower - 10, true)}
                        disabled={activeFlamePower <= 0}
                        aria-label="Olovni pasaytirish"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-colors whitespace-nowrap"
                      >
                        <Minus className="w-3 h-3" />
                        Past
                      </button>
                      <input
                        type="range"
                        aria-label="Olov balandligi"
                        min={0}
                        max={100}
                        step={1}
                        value={activeFlamePower}
                        onPointerDown={() => {
                          ensureAudioContext();
                          if (!isDraggingSliderRef.current) {
                            isDraggingSliderRef.current = true;
                            pushSnapshot();
                          }
                        }}
                        onPointerUp={() => {
                          isDraggingSliderRef.current = false;
                        }}
                        onBlur={() => {
                          isDraggingSliderRef.current = false;
                        }}
                        onChange={(e) => handleFlamePowerChange(Number(e.target.value), false)}
                        className="flex-1 accent-orange-600 cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleFlamePowerChange(
                            activeFlamePower === 0 ? 25 : activeFlamePower + 10,
                            true,
                          )
                        }
                        disabled={activeFlamePower >= 100}
                        aria-label="Olovni balandlash"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-orange-200 bg-orange-50 text-xs font-medium text-orange-800 hover:bg-orange-100 disabled:opacity-40 transition-colors whitespace-nowrap"
                      >
                        <Plus className="w-3 h-3" />
                        Baland
                      </button>
                    </div>

                    <div className="grid grid-cols-5 gap-1.5">
                      {[
                        { power: 0, label: 'O‘chiq' },
                        { power: 25, label: 'Past' },
                        { power: 50, label: 'O‘rta' },
                        { power: 80, label: 'Baland' },
                        { power: 100, label: 'Maks' },
                      ].map((tier) => {
                        const isActiveTier =
                          tier.power === 0
                            ? !isHeating
                            : Math.abs(activeFlamePower - tier.power) <= 8;
                        return (
                          <button
                            key={tier.label}
                            type="button"
                            onClick={() => handleFlamePowerChange(tier.power, true)}
                            className={`py-1 rounded border text-[11px] font-medium transition-colors ${
                              isActiveTier
                                ? tier.power === 0
                                  ? 'bg-slate-800 text-white border-slate-800'
                                  : 'bg-orange-600 text-white border-orange-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {tier.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {(nonZeroCount > 0 || (pouring && (pourPhase === 'ready' || pourPhase === 'pouring'))) && (
                  <div className="w-full mt-2 bg-white border border-slate-200 rounded-lg px-3 py-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-slate-500">Kolbaga solingan:</span>
                    {nonZeroCount === 0 ? (
                      <span className="text-slate-400">Hali quyilmagan</span>
                    ) : (
                      selectedReagents
                        .filter((s) => s.entry.grams > 0)
                        .map(({ reagent, entry }) => (
                          <span
                            key={`poured-chip-${reagent.id}`}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-slate-800"
                          >
                            <span
                              className="w-2 h-2 rounded-full border border-slate-300 shrink-0"
                              style={{ backgroundColor: reagent.liquidColor }}
                            />
                            <span className="font-semibold">{reagent.formula}:</span>
                            <span className="text-sky-800 font-semibold">
                              {formatAmount(entry.amount, entry.unit)}
                            </span>
                          </span>
                        ))
                    )}
                    {nonZeroCount > 0 && (
                      <span className="ml-auto font-mono font-semibold text-slate-900">
                        Jami:{' '}
                        {formatGramsSmart(totalGrams)}
                      </span>
                    )}
                    {pouring && pourPhase === 'ready' && (
                      <span className="w-full text-[11px] text-sky-800 bg-sky-50 border border-sky-200 rounded px-2 py-1 font-medium">
                        Qo‘lingizdagi idishda: <span className="font-mono font-semibold">{pouring.formula}</span> — o‘ngdagi idishni ushlab kolba og‘ziga olib boring va ushlab turing
                      </span>
                    )}
                    {nonZeroCount > 0 && reactionOutcome && !isMelted && !isShattered && !isFullyEvaporated && (
                      <div className="w-full pt-2 mt-0.5 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-emerald-800">
                          Hosil bo‘ldi:
                        </span>
                        {getReactionProducts(reactionOutcome).map((prod, idx) => (
                          <span
                            key={`wb-prod-${idx}-${prod.formula}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-950"
                          >
                            <span className="font-mono font-bold text-emerald-800">
                              {prod.formula}
                            </span>
                            <span className="text-slate-700 font-medium">
                              — {prod.name}
                            </span>
                            <span className="text-[10px] text-emerald-700 bg-white/80 border border-emerald-200 rounded px-1">
                              {prod.stateLabel}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Instrument Readouts */}
              <div className="md:col-span-5 space-y-3">
                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Harorat datchigi</span>
                    {isHeating ? (
                      <span className="inline-flex items-center gap-1 text-orange-700 font-medium">
                        <Flame className="w-3.5 h-3.5" />
                        {flameTierLabel} ({activeFlamePower}%)
                      </span>
                    ) : isFreezing ? (
                      <span className="inline-flex items-center gap-1 text-sky-700 font-medium">
                        <Snowflake className="w-3.5 h-3.5" />
                        Sovutilmoqda
                      </span>
                    ) : null}
                  </div>
                  <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                    {effectiveTemp.toFixed(1)} <span className="text-xs text-slate-400">°C</span>
                    <span className="ml-2 text-xs font-normal text-slate-500">
                      ({kelvinTemp} K)
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {isMelted && isShattered
                      ? '−273 °C: Erigan idish shu holatida muzlab sindi!'
                      : isMelted && freezeLevel > 0.05 && isFreezing
                        ? `Erigan shisha muzlamoqda: ${Math.round(freezeLevel * 100)}%`
                        : isMelted
                          ? vesselBaseTemp >= 600
                            ? '2000 °C: Shisha idish erib ketdi!'
                            : 'Idish erigan holatda (muzlatish uchun −273 °C ga tushiring)'
                          : isMelting
                            ? `Idish qizib erimoqda: ${Math.round(meltLevel * 100)}%`
                            : isShattered
                              ? '−273 °C: Muzlab parchalanib sindi'
                              : freezeLevel > 0.05 && isFreezing
                                ? `Muzlash jarayoni: ${Math.round(freezeLevel * 100)}% qotmoqda`
                                : isFullyEvaporated
                                  ? hasResidueOrPrecipitate
                                    ? 'Suyuqlik bug‘landi · tubida cho‘kma qoldi'
                                    : 'Modda bug‘lanib yo‘qoldi (sovutganda qaytadi)'
                                  : isEvaporating
                                    ? `Bug‘lanish jarayoni: ${Math.round(evaporationLevel * 100)}% bug‘ga aylandi`
                                    : isBoiling
                                      ? isLiquidNitrogen
                                        ? `Suyuq azot qaynayapti (${effectiveTemp.toFixed(0)} °C) · N₂↑`
                                        : `Biqirlab qaynamoqda (${Math.max(vesselBaseTemp, effectiveTemp).toFixed(0)} °C) · ${Math.max(0, Math.round((1 - evaporationLevel) * 100))}% qoldi`
                                      : isFlaskOffFlame && isHeating
                                        ? 'Olovdan chetga olingan (sovumoqda)'
                                        : isGasVaporizing
                                          ? `Gaz faol bug‘lanmoqda (${reactionOutcome?.bubbleGas || 'N₂↑'})`
                                          : effectiveTemp <= -273
                                            ? 'Mutlaq nol (-273 °C / 0 K)'
                                            : isFreezing
                                              ? 'Muzlash haroratidan past'
                                              : reactionOutcome
                                                ? reactionOutcome.exothermicLabel
                                                : 'Boshlang‘ich muhit'}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Umumiy massa</span>
                    <span className="font-mono tabular-nums">
                      {nonZeroCount > 0
                        ? isFullyEvaporated && hasResidueOrPrecipitate
                          ? 'Cho‘kma qoldig‘i'
                          : `${Math.max(0, Math.round((1 - evaporationLevel) * 100))}% modda`
                        : 'Bo‘sh kolba'}
                    </span>
                  </div>
                  <div className="text-xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                    {isCompletelyVaporized && !hasResidueOrPrecipitate
                      ? '0.0 g (bug‘landi)'
                      : totalGrams >= 1000
                        ? `${(totalGrams / 1000).toFixed(2)} kg`
                        : totalGrams > 0 && totalGrams < 1
                          ? `${(totalGrams * 1000).toFixed(1)} mg`
                          : `${totalGrams.toFixed(2)} g`}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="text-xs text-slate-500">Eritma muhiti (pH)</div>
                  <div className="text-xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                    {isFullyEvaporated ? '—' : effectivePh.toFixed(1)}{' '}
                    <span className="text-xs font-sans font-normal text-slate-500">
                      {isFullyEvaporated
                        ? hasResidueOrPrecipitate
                          ? 'Quruq cho‘kma qoldi'
                          : 'Suyuqlik bug‘langan'
                        : effectivePh < 6.5
                          ? 'Kislotali'
                          : effectivePh > 7.5
                            ? 'Ishqoriy'
                            : 'Neytral'}
                    </span>
                  </div>
                </div>

                {(reactionOutcome?.bubbleGas ||
                  reactionOutcome?.precipitateName ||
                  (isFullyEvaporated && hasResidueOrPrecipitate)) && (
                  <div className="bg-white border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 space-y-1">
                    {reactionOutcome?.bubbleGas && (
                      <div>
                        Ajralayotgan gaz:{' '}
                        <span className="font-mono font-semibold text-slate-900">
                          {reactionOutcome.bubbleGas}
                        </span>
                      </div>
                    )}
                    {(reactionOutcome?.precipitateName ||
                      (isFullyEvaporated && hasResidueOrPrecipitate)) && (
                      <div>
                        Cho‘kma:{' '}
                        <span className="font-semibold text-slate-900">
                          {residueLabel}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Live Safe Simulation Formula Card */}
            <AnimatePresence mode="wait">
              <motion.div
                key={
                  isMelted
                    ? 'melted'
                    : isShattered
                      ? 'shattered'
                      : isFullyEvaporated
                        ? 'evaporated'
                        : reactionOutcome
                          ? reactionOutcome.id
                          : activeReagentIds.join('-')
                }
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>Xavfsiz simulyatsiya formulasi</span>
                  {reactionOutcome && <span>{reactionOutcome.reactionType}</span>}
                </div>

                {isMelted && freezeLevel > 0.2 ? (
                  <>
                    <div className="font-mono text-base md:text-lg font-semibold text-sky-900 bg-white border border-sky-200 rounded-lg px-4 py-3 overflow-x-auto">
                      SiO₂ (erigan shisha) + sovitish (−273 °C) → SiO₂ (erigan holatida muzlagan shisha)
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      2000 °C da erib yoyilgan shisha idish −273 °C da aynan shu erigan shaklida qotib muzladi{isShattered ? ' va kuchli sovuqdan yorilib sindi.' : '.'} Yangi kolba olish uchun «Yangi idish qo‘yish» tugmasini bosing.
                    </p>
                  </>
                ) : isMelted ? (
                  <>
                    <div className="font-mono text-base md:text-lg font-semibold text-orange-900 bg-white border border-orange-200 rounded-lg px-4 py-3 overflow-x-auto">
                      SiO₂ (shisha kolba) + Q (2000 °C) → SiO₂ (suyuq erigan shisha)
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      2000 °C haroratda kolbadagi modda yo‘qoldi va shisha idish butunlay erib ketdi. Selsiyni −273 °C ga tushirsangiz, idish aynan erigan holatida muzlaydi.
                    </p>
                  </>
                ) : isShattered ? (
                  <>
                    <div className="font-mono text-base md:text-lg font-semibold text-rose-900 bg-white border border-rose-200 rounded-lg px-4 py-3 overflow-x-auto">
                      {hasNitrogen && isGasOnlyFlask
                        ? 'N₂ (qattiq α-kristall, −273 °C) → Kriogen mo‘rtlashib parchalanish!'
                        : 'H₂O (suyuq) → H₂O (muz, −273 °C) → Muzlab parchalanish!'}
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      Harorat −273 °C ga tushganda kolba va modda muzlab parchalanib sindi. Selsiyni ko‘targaningizda (masalan, −196 °C, 22 °C yoki 1000 °C ga) idish va modda o‘z holiga qaytadi.
                    </p>
                  </>
                ) : nonZeroCount === 0 ? (
                  <div className="text-sm text-slate-500 py-2">
                    Yuqoridagi javondan moddani bosing — u idishga tushadi; idishni o‘zingiz kolba og‘ziga olib borib quying, qancha solganingiz va reaksiya tenglamasi shu yerda ko‘rinadi.
                  </div>
                ) : isFullyEvaporated ? (
                  <>
                    <div className="font-mono text-base md:text-lg font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg px-4 py-3 overflow-x-auto">
                      {hasResidueOrPrecipitate
                        ? `Eritma + Q (${effectiveTemp.toFixed(0)} °C) → H₂O↑ (bug‘) + ${residueLabel}↓`
                        : `H₂O (suyuq) + Q (${effectiveTemp.toFixed(0)} °C) → H₂O↑ (bug‘)`}
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {hasResidueOrPrecipitate
                        ? `${effectiveTemp.toFixed(0)} °C haroratda suv va uchuvchan erituvchi molekulalari bug‘ga aylanib (H₂O↑) kolba bo‘g‘zidan yuqoriga ko‘tarildi, erigan yoki qattiq modda esa kolba tubida quruq cho‘kma (${residueLabel}) bo‘lib qoldi.`
                        : 'Yuqori harorat ta’sirida toza suv bug‘lanib (H₂O↑) havoga ko‘tarildi. «Orqaga qaytarish» tugmasi yoki haroratni pasaytirish orqali avvalgi holatga qaytarishingiz mumkin.'}
                    </p>
                  </>
                ) : reactionOutcome ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {reactionOutcome.title}
                      </h3>
                      <span className="text-[11px] font-mono text-sky-800 bg-sky-50 border border-sky-200 rounded px-2 py-0.5">
                        {reactionOutcome.exothermicLabel}
                      </span>
                    </div>
                    <div className="font-mono text-base md:text-lg font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg px-4 py-3 overflow-x-auto">
                      {reactionOutcome.formula}
                    </div>
                    <div className="bg-white border border-emerald-200 rounded-lg p-3 space-y-2">
                      <div className="text-xs font-semibold text-emerald-900">
                        Nima hosil bo‘ldi? (Hosil bo‘lgan moddalar)
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {getReactionProducts(reactionOutcome).map((prod, idx) => (
                          <div
                            key={`card-prod-${idx}-${prod.formula}`}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-emerald-50/70 border border-emerald-200/80"
                          >
                            <div className="min-w-0">
                              <div className="font-mono text-sm font-bold text-emerald-950 truncate">
                                {prod.formula}
                              </div>
                              <div className="text-xs font-medium text-slate-700 truncate">
                                {prod.name}
                              </div>
                            </div>
                            <span className="shrink-0 text-[11px] font-medium text-emerald-800 bg-white border border-emerald-200 rounded px-2 py-0.5">
                              {prod.stateLabel}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {reactionOutcome.observation}
                    </p>
                    <p className={`text-xs font-medium ${safetyMeta.textClass}`}>
                      {reactionOutcome.safetyNote}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="font-mono text-base font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg px-4 py-3">
                      {selectedReagents
                        .filter((s) => s.entry.grams > 0)
                        .map((s) => s.reagent.formula)
                        .join(' + ')}{' '}
                      → Aralashma
                    </div>
                    <p className="text-sm text-slate-600">
                      Tanlangan moddalar o‘rtasida bu sharoitda faol kimyoviy reaksiya kuzatilmadi. Boshqa juftlikni (masalan, kislota + soda yoki yod + kraxmal) sinab ko‘ring.
                    </p>
                  </>
                )}

                {nitrogenProfile && nonZeroCount > 0 && (
                  <div className="bg-white border border-sky-200 rounded-lg p-3.5 space-y-2 mt-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-sky-900">
                        Azot (N₂) · {effectiveTemp.toFixed(1)} °C dagi xususiyatlari
                      </span>
                      <span className="text-[11px] font-mono text-sky-800 bg-sky-50 border border-sky-200 rounded px-2 py-0.5">
                        {nitrogenProfile.phaseLabel}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-700">
                      <div className="bg-slate-50 rounded px-2.5 py-1.5 border border-slate-200">
                        <span className="text-slate-500 block">Qaynash / Erish</span>
                        <span className="font-mono font-medium text-slate-900">
                          {nitrogenProfile.boilingPoint.split(' ')[0]} / {nitrogenProfile.meltingPoint.split(' ')[0]} °C
                        </span>
                      </div>
                      <div className="bg-slate-50 rounded px-2.5 py-1.5 border border-slate-200">
                        <span className="text-slate-500 block">Zichlik</span>
                        <span className="font-mono font-medium text-slate-900">
                          {nitrogenProfile.densityLabel}
                        </span>
                      </div>
                      <div className="bg-slate-50 rounded px-2.5 py-1.5 border border-slate-200">
                        <span className="text-slate-500 block">Bog‘ mustahkamligi</span>
                        <span className="font-mono font-medium text-slate-900">
                          {nitrogenProfile.bondEnergy}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {nitrogenProfile.chemicalActivityNote}
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Real-Time Temperature vs Time Chart (Recharts) */}
            <TemperatureTimeChart
              data={tempHistory}
              currentEffectiveTemp={effectiveTemp}
              currentTargetTemp={temperatureC}
              hasNitrogen={hasNitrogen}
              onClearHistory={handleClearTempHistory}
            />
          </div>
        </div>

        {/* Right Zone (35% -> 4 cols): Controls & Teacher Submission */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Kolbadagi moddalar
              </h2>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Tozalash
              </button>
            </div>

            {selectedReagents.length === 0 ? (
              <div className="text-xs text-slate-500 py-4 text-center bg-slate-50 rounded-lg border border-slate-200">
                Kolba bo‘sh
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/50">
                {selectedReagents.map(({ reagent, entry }) => (
                  <li
                    key={reagent.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectReagentForPour(reagent)}
                      className="min-w-0 text-left hover:underline"
                    >
                      <span className="font-mono font-semibold text-slate-900 mr-1.5">
                        {reagent.formula}
                      </span>
                      <span className="text-slate-600 mr-1.5">{reagent.name}</span>
                      <span className="font-mono text-sky-700 font-medium">
                        · {formatAmount(entry.amount, entry.unit)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveReagent(reagent.id)}
                      aria-label={`${reagent.name}ni olib tashlash`}
                      className="p-1 text-slate-400 hover:text-slate-700 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Temperature Control Slider (-273 °C to 2000 °C) */}
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="temp-slider"
                  className="inline-flex items-center gap-1.5 font-medium text-slate-700"
                >
                  <Thermometer className="w-3.5 h-3.5 text-sky-700" />
                  Harorat (°C)
                </label>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {temperatureC} °C
                </span>
              </div>
              <input
                id="temp-slider"
                type="range"
                min={-273}
                max={2000}
                step={1}
                value={temperatureC}
                onPointerDown={() => {
                  ensureAudioContext();
                  if (!isDraggingSliderRef.current) {
                    isDraggingSliderRef.current = true;
                    pushSnapshot();
                  }
                }}
                onPointerUp={() => {
                  isDraggingSliderRef.current = false;
                }}
                onBlur={() => {
                  isDraggingSliderRef.current = false;
                }}
                onChange={(e) => handleTemperatureChange(Number(e.target.value), false)}
                className="w-full accent-sky-700 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400">
                <span>-273 °C</span>
                <span>0 °C</span>
                <span>1000 °C</span>
                <span>2000 °C</span>
              </div>

              {/* Quick Temperature Presets */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 pt-1">
                {[
                  { val: -273, label: '-273 °C' },
                  { val: -196, label: '-196 °C' },
                  { val: 22, label: '22 °C' },
                  { val: 100, label: '100 °C' },
                  { val: 1000, label: '1000 °C' },
                  { val: 2000, label: '2000 °C' },
                ].map((preset) => (
                  <button
                    key={preset.val}
                    type="button"
                    onClick={() => handleTemperatureChange(preset.val, true)}
                    className={`py-1.5 px-1 rounded-md border text-[11px] font-mono tabular-nums transition-colors ${
                      temperatureC === preset.val
                        ? 'bg-sky-700 text-white border-sky-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Observation Note & Submit to Teacher */}
            <div className="space-y-3 pt-3 border-t border-slate-200">
              <label
                htmlFor="observation-note"
                className="block text-xs font-medium text-slate-700"
              >
                O‘quvchi kuzatuv xulosasi
              </label>
              <textarea
                id="observation-note"
                rows={3}
                maxLength={500}
                value={observationNote}
                onChange={(e) => setObservationNote(e.target.value)}
                placeholder="Tajribada nima kuzatdingiz? (masalan: 1000 °C da suv bug‘landi...)"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />

              <button
                type="button"
                onClick={handleSubmit}
                disabled={nonZeroCount === 0 || submitting || !canSubmit}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800 disabled:opacity-45 transition-colors whitespace-nowrap"
              >
                <Send className="w-4 h-4 shrink-0" />
                {submitting
                  ? 'Yuborilmoqda...'
                  : 'Tajribani o‘qituvchiga yuborish'}
              </button>

              {!canSubmit && (
                <p className="text-xs text-slate-500 text-center">
                  Tajribani yuborish uchun yuqoridan «Kirish» tugmasini bosib o‘quvchi sifatida kiring.
                </p>
              )}

              {submitSuccess && (
                <div className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Tajriba o‘qituvchi jurnaliga yuborildi.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* -273 °C Cryogenic Shatter Overlay: Flash ("porlab") -> Black Screen -> Slow Fade Out ("asta-sekin yo'qolsin") */}
      {cryoStage !== 'none' && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center"
        >
          {/* Black curtain layer: fades in on blackout, slowly fades out on fading */}
          <div
            className={`absolute inset-0 bg-black flex items-center justify-center transition-opacity ${
              cryoStage === 'flash'
                ? 'opacity-0 duration-300'
                : cryoStage === 'blackout'
                  ? 'opacity-100 duration-500 ease-in'
                  : 'opacity-0 duration-[2200ms] ease-out'
            }`}
          >
            <div className="text-center px-6 select-none">
              <div className="font-mono text-sm tracking-widest text-sky-300/80">
                −273 °C · 0 K
              </div>
              <div className="text-base font-medium text-white/90 mt-1">
                Muzlab yorilib sindi
              </div>
            </div>
          </div>

          {/* Bright icy flash burst layer ("porlab") */}
          <div
            className={`absolute inset-0 transition-opacity ${
              cryoStage === 'flash'
                ? 'opacity-100 duration-150 animate-cryo-flash'
                : 'opacity-0 duration-500'
            }`}
            style={{
              background:
                'radial-gradient(circle at center, #ffffff 0%, #e0f2fe 38%, #38bdf8 75%, #0284c7 100%)',
            }}
          />
        </div>
      )}
    </section>
  );
}
