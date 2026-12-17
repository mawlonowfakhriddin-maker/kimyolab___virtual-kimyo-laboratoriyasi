import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  CHEMICAL_CHAINS,
  type ChemicalChain,
  type GradeConfigData,
} from '../data/chemistryData';

interface ChemicalChainExplorerProps {
  activeGrade: number;
  gradeConfig: GradeConfigData;
  onRecordChainProgress: (chain: ChemicalChain, completedSteps: number) => Promise<void>;
  canSaveProgress: boolean;
}

export function ChemicalChainExplorer({
  activeGrade,
  gradeConfig,
  onRecordChainProgress,
  canSaveProgress,
}: ChemicalChainExplorerProps) {
  const [showAllGrades, setShowAllGrades] = useState(false);

  const availableChains = useMemo(() => {
    if (showAllGrades) return CHEMICAL_CHAINS;
    const configured = CHEMICAL_CHAINS.filter((c) =>
      gradeConfig.allowedChainIds.includes(c.id),
    );
    return configured.length > 0
      ? configured
      : CHEMICAL_CHAINS.filter((c) => c.minGrade <= activeGrade);
  }, [activeGrade, gradeConfig.allowedChainIds, showAllGrades]);

  const [selectedChainId, setSelectedChainId] = useState<string>(
    availableChains[0]?.id ?? CHEMICAL_CHAINS[0].id,
  );
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [savedChainId, setSavedChainId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activeChain = useMemo(() => {
    return (
      availableChains.find((c) => c.id === selectedChainId) ??
      availableChains[0] ??
      CHEMICAL_CHAINS[0]
    );
  }, [availableChains, selectedChainId]);

  const safeStepIndex = Math.min(activeStepIndex, activeChain.steps.length - 1);
  const currentStep = activeChain.steps[safeStepIndex];

  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = window.setInterval(() => {
      setActiveStepIndex((prev) => {
        if (prev >= activeChain.steps.length - 1) {
          setIsAutoPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2400);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, activeChain.steps.length]);

  const handleSelectChain = (chainId: string) => {
    setSelectedChainId(chainId);
    setActiveStepIndex(0);
    setIsAutoPlaying(false);
    setSavedChainId(null);
  };

  const handleToggleAutoPlay = () => {
    if (safeStepIndex >= activeChain.steps.length - 1) {
      setActiveStepIndex(0);
      setIsAutoPlaying(true);
      return;
    }
    setIsAutoPlaying((prev) => !prev);
  };

  const handleSaveProgress = async () => {
    setSaving(true);
    try {
      await onRecordChainProgress(activeChain, safeStepIndex + 1);
      setSavedChainId(activeChain.id);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-sky-700 mb-1">
            1-o‘quvchi bo‘limi · Kimyoviy o‘zgarishlar zanjiri
          </p>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight text-balance">
            Kimyoviy zanjirlar va molekulyar tuzilish
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Moddalarning bir holatdan yoki bir sinfdan boshqasiga bosqichma-bosqich o‘tishini, reaksiya shartlari va atom bog‘lanishlarini kuzating.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setShowAllGrades(false)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              !showAllGrades
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {activeGrade}-sinf zanjirlari
          </button>
          <button
            type="button"
            onClick={() => setShowAllGrades(true)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              showAllGrades
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Barcha zanjirlar
          </button>
        </div>
      </div>

      {/* Chain Selector Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {availableChains.map((chain) => {
          const isSelected = chain.id === activeChain.id;
          return (
            <button
              key={chain.id}
              type="button"
              onClick={() => handleSelectChain(chain.id)}
              className={`text-left p-4 rounded-xl border transition-colors ${
                isSelected
                  ? 'bg-white border-sky-600 ring-1 ring-sky-600'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                <span>{chain.minGrade}-sinf</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{chain.category}</span>
                <span className="ml-auto font-mono tabular-nums text-slate-600">
                  {chain.steps.length} bosqich
                </span>
              </div>
              <h2 className="text-sm font-semibold text-slate-900 leading-snug">
                {chain.title}
              </h2>
            </button>
          );
        })}
      </div>

      {/* Interactive Chain Diagram Stage */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <GitBranch className="w-3.5 h-3.5 text-sky-700" />
              <span>{activeChain.category}</span>
              <span aria-hidden="true">·</span>
              <span>
                Qadam {safeStepIndex + 1} / {activeChain.steps.length}
              </span>
            </div>
            <h3 className="text-lg font-semibold text-slate-900">
              {activeChain.title}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleAutoPlay}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                isAutoPlaying
                  ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {isAutoPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  To‘xtatish
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Animatsiyani ko‘rish
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAutoPlaying(false);
                setActiveStepIndex((prev) => Math.max(0, prev - 1));
              }}
              disabled={safeStepIndex === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Oldingi
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAutoPlaying(false);
                setActiveStepIndex((prev) =>
                  Math.min(activeChain.steps.length - 1, prev + 1),
                );
              }}
              disabled={safeStepIndex === activeChain.steps.length - 1}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              Keyingi qadam
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAutoPlaying(false);
                setActiveStepIndex(0);
              }}
              aria-label="Zanjirni boshidan ko‘rish"
              className="p-2 text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Animated Progress Bar along Chain */}
        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-sky-600 rounded-full origin-left"
            initial={false}
            animate={{
              scaleX: (safeStepIndex + 1) / activeChain.steps.length,
            }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>

        {/* Horizontal Node-and-Arrow Chain Visualizer */}
        <div className="overflow-x-auto pb-2">
          <div className="flex items-center gap-2 min-w-max py-2">
            {activeChain.steps.map((step, index) => {
              const isActive = index === safeStepIndex;
              const isReached = index <= safeStepIndex;
              const isActiveArrow = index === safeStepIndex;
              return (
                <div key={step.id} className="flex items-center gap-2">
                  <motion.button
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setIsAutoPlaying(false);
                      setActiveStepIndex(index);
                    }}
                    className={`min-w-[158px] text-left p-4 rounded-xl border transition-colors ${
                      isActive
                        ? 'bg-sky-50 border-sky-600 ring-1 ring-sky-600 shadow-sm'
                        : isReached
                          ? 'bg-slate-50 border-slate-300 hover:border-slate-400'
                          : 'bg-white border-slate-200 hover:border-slate-300 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                      <span className="font-mono tabular-nums">0{index + 1}</span>
                      <span>{step.stateLabel}</span>
                    </div>
                    <div className="text-lg font-mono font-semibold text-slate-900">
                      {step.formula}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5 truncate max-w-[140px]">
                      {step.name}
                    </div>
                  </motion.button>

                  {step.nextTransition && (
                    <div className="flex flex-col items-center px-2 min-w-[138px]">
                      <span className="text-[11px] font-mono font-medium text-sky-700 text-center">
                        {step.nextTransition.reagent}
                      </span>
                      <div className="flex items-center w-full my-1.5">
                        <svg
                          viewBox="0 0 110 12"
                          className="w-full h-3 overflow-visible"
                          aria-hidden="true"
                        >
                          <line
                            x1="0"
                            y1="6"
                            x2="104"
                            y2="6"
                            stroke={isActiveArrow ? '#0284C7' : '#CBD5E1'}
                            strokeWidth="2"
                            className={isActiveArrow ? 'animate-chain-flow' : ''}
                          />
                        </svg>
                        <ArrowRight
                          className={`w-4 h-4 shrink-0 -ml-1.5 transition-colors ${
                            isActiveArrow ? 'text-sky-600' : 'text-slate-400'
                          }`}
                        />
                      </div>
                      <span className="text-[11px] text-slate-500 text-center">
                        {step.nextTransition.condition}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Step Detail + Animated Molecular Structure SVG */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeChain.id}-${currentStep.id}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-slate-200 items-stretch"
          >
            {/* Molecular Ball-and-Stick Diagram */}
            <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Molekulyar bog‘lanish modeli</span>
                <span className="font-mono tabular-nums">{currentStep.molarMass}</span>
              </div>

              <div className="flex items-center justify-center py-2">
                <svg
                  viewBox="0 0 220 156"
                  className="w-full max-w-[260px] h-40"
                  role="img"
                  aria-label={`${currentStep.name} molekulyar modeli`}
                >
                  <defs>
                    <pattern
                      id="lab-grid"
                      width="18"
                      height="18"
                      patternUnits="userSpaceOnUse"
                    >
                      <path
                        d="M 18 0 L 0 0 0 18"
                        fill="none"
                        stroke="#E2E8F0"
                        strokeWidth="0.7"
                      />
                    </pattern>
                  </defs>
                  <rect width="220" height="156" rx="8" fill="url(#lab-grid)" />

                  <g className="animate-atom-float">
                    {/* Bonds */}
                    {currentStep.bonds.map((bond, bIdx) => {
                      const fromAtom = currentStep.atoms.find((a) => a.id === bond.from);
                      const toAtom = currentStep.atoms.find((a) => a.id === bond.to);
                      if (!fromAtom || !toAtom) return null;

                      const dx = toAtom.x - fromAtom.x;
                      const dy = toAtom.y - fromAtom.y;
                      const len = Math.hypot(dx, dy) || 1;
                      const nx = (-dy / len) * 3.5;
                      const ny = (dx / len) * 3.5;

                      if (bond.order === 2) {
                        return (
                          <g key={`${bond.from}-${bond.to}-${bIdx}`}>
                            <line
                              x1={fromAtom.x + nx}
                              y1={fromAtom.y + ny}
                              x2={toAtom.x + nx}
                              y2={toAtom.y + ny}
                              stroke="#64748B"
                              strokeWidth="2.4"
                            />
                            <line
                              x1={fromAtom.x - nx}
                              y1={fromAtom.y - ny}
                              x2={toAtom.x - nx}
                              y2={toAtom.y - ny}
                              stroke="#64748B"
                              strokeWidth="2.4"
                            />
                          </g>
                        );
                      }

                      return (
                        <line
                          key={`${bond.from}-${bond.to}-${bIdx}`}
                          x1={fromAtom.x}
                          y1={fromAtom.y}
                          x2={toAtom.x}
                          y2={toAtom.y}
                          stroke="#64748B"
                          strokeWidth="3"
                        />
                      );
                    })}

                    {/* Atoms */}
                    {currentStep.atoms.map((atom, idx) => (
                      <motion.g
                        key={atom.id}
                        initial={{ scale: 0.65, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{
                          delay: idx * 0.06,
                          duration: 0.25,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      >
                        <circle
                          cx={atom.x}
                          cy={atom.y}
                          r={atom.radius + 3}
                          fill={atom.color}
                          fillOpacity="0.14"
                        />
                        <circle
                          cx={atom.x}
                          cy={atom.y}
                          r={atom.radius}
                          fill={atom.color}
                          stroke="#FFFFFF"
                          strokeWidth="2.5"
                        />
                        <text
                          x={atom.x}
                          y={atom.y + 4}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="11"
                          fontWeight="600"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {atom.symbol}
                        </text>
                      </motion.g>
                    ))}
                  </g>
                </svg>
              </div>

              <div className="text-xs text-slate-600 text-center">
                {currentStep.name} ·{' '}
                <span className="font-mono">{currentStep.formula}</span>
              </div>
            </div>

            {/* Explanation & Transition Equation */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div>
                  <div className="text-xs text-slate-500 mb-1">
                    Tanlangan bo‘g‘in · {currentStep.stateLabel}
                  </div>
                  <h4 className="text-xl font-bold text-slate-900">
                    {currentStep.name} ({currentStep.formula})
                  </h4>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {currentStep.description}
                  </p>
                </div>

                {currentStep.nextTransition ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Keyingi o‘tish reaksiyasi</span>
                      <span>{currentStep.nextTransition.reactionType}</span>
                    </div>
                    <div className="font-mono text-base font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
                      {currentStep.nextTransition.equation}
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {currentStep.nextTransition.explanation}
                    </p>
                  </div>
                ) : (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Zanjirning yakuniy mahsuloti hosil bo‘ldi</span>
                    </div>
                    <p className="text-sm text-emerald-700 mt-1">
                      Siz bu kimyoviy zanjirning barcha bosqichlarini ko‘rib chiqdingiz. Natijani o‘qituvchi kuzatuvi uchun qayd etishingiz mumkin.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
                <div className="text-xs text-slate-500">
                  {canSaveProgress
                    ? 'Zanjir o‘zlashtirilishi jurnalda saqlanadi'
                    : 'Natijani saqlash uchun O‘quvchi sifatida kiring'}
                </div>
                <button
                  type="button"
                  onClick={handleSaveProgress}
                  disabled={saving || !canSaveProgress}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {saving
                    ? 'Saqlanmoqda...'
                    : savedChainId === activeChain.id
                      ? 'Qayd etildi'
                      : 'Zanjirni o‘zlashtirdim deb qayd etish'}
                </button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
