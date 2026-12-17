import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Filter,
  GitBranch,
  RotateCcw,
  Save,
  ShieldAlert,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import {
  CHEMICAL_CHAINS,
  DEFAULT_GRADE_CONFIGS,
  GRADES,
  REAGENTS,
  type GradeConfigData,
} from '../data/chemistryData';
import type { ChainProgressRecord, ExperimentRecord } from '../types/lab';

type TeacherSubTab = 'assign' | 'monitor' | 'grade';

interface TeacherDashboardProps {
  gradeConfigs: Record<number, GradeConfigData>;
  experiments: ExperimentRecord[];
  chainProgress: ChainProgressRecord[];
  isTeacher: boolean;
  isSignedIn: boolean;
  onSaveGradeConfig: (gradeNumber: number, config: GradeConfigData) => Promise<void>;
  onGradeExperiment: (
    experimentId: string,
    grade: number,
    comment: string,
  ) => Promise<void>;
  onSignIn: () => void;
}

const SAFETY_TEXT: Record<'safe' | 'caution' | 'hazard', string> = {
  safe: 'Xavfsiz',
  caution: 'Ehtiyotkorlik',
  hazard: 'Yuqori xavf',
};

export function TeacherDashboard({
  gradeConfigs,
  experiments,
  chainProgress,
  isTeacher,
  isSignedIn,
  onSaveGradeConfig,
  onGradeExperiment,
  onSignIn,
}: TeacherDashboardProps) {
  const [subTab, setSubTab] = useState<TeacherSubTab>('assign');
  const [editingGrade, setEditingGrade] = useState<number>(5);

  const currentSavedConfig =
    gradeConfigs[editingGrade] ?? DEFAULT_GRADE_CONFIGS[editingGrade];

  const [draftReagentIds, setDraftReagentIds] = useState<string[]>(
    currentSavedConfig.allowedReagentIds,
  );
  const [draftChainIds, setDraftChainIds] = useState<string[]>(
    currentSavedConfig.allowedChainIds,
  );
  const [draftNote, setDraftNote] = useState<string>(currentSavedConfig.focusNote);
  const [isDirty, setIsDirty] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configSavedNotice, setConfigSavedNotice] = useState(false);

  useEffect(() => {
    if (!isDirty) {
      setDraftReagentIds(currentSavedConfig.allowedReagentIds);
      setDraftChainIds(currentSavedConfig.allowedChainIds);
      setDraftNote(currentSavedConfig.focusNote);
    }
  }, [currentSavedConfig, isDirty]);

  // Monitoring & Grading filters
  const [gradeFilter, setGradeFilter] = useState<number | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'submitted' | 'graded'>('all');
  const [selectedExperimentId, setSelectedExperimentId] = useState<string | null>(
    experiments[0]?.id ?? null,
  );
  const [gradeScore, setGradeScore] = useState<number>(5);
  const [gradeComment, setGradeComment] = useState<string>('');
  const [savingGrade, setSavingGrade] = useState(false);
  const [gradeSavedNotice, setGradeSavedNotice] = useState(false);

  const handleSelectGradeToEdit = (grade: number) => {
    setEditingGrade(grade);
    const cfg = gradeConfigs[grade] ?? DEFAULT_GRADE_CONFIGS[grade];
    setDraftReagentIds(cfg.allowedReagentIds);
    setDraftChainIds(cfg.allowedChainIds);
    setDraftNote(cfg.focusNote);
    setIsDirty(false);
    setConfigSavedNotice(false);
  };

  const toggleReagent = (id: string) => {
    setIsDirty(true);
    setConfigSavedNotice(false);
    setDraftReagentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleChain = (id: string) => {
    setIsDirty(true);
    setConfigSavedNotice(false);
    setDraftChainIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleApplyRecommendedPreset = () => {
    const preset = DEFAULT_GRADE_CONFIGS[editingGrade];
    setDraftReagentIds(preset.allowedReagentIds);
    setDraftChainIds(preset.allowedChainIds);
    setDraftNote(preset.focusNote);
    setIsDirty(true);
    setConfigSavedNotice(false);
  };

  const handlePersistGradeConfig = async () => {
    setSavingConfig(true);
    try {
      await onSaveGradeConfig(editingGrade, {
        gradeNumber: editingGrade,
        title: `${editingGrade}-sinf`,
        focusNote: draftNote.trim(),
        allowedReagentIds: draftReagentIds,
        allowedChainIds: draftChainIds,
      });
      setIsDirty(false);
      setConfigSavedNotice(true);
    } finally {
      setSavingConfig(false);
    }
  };

  const filteredExperiments = useMemo(() => {
    return experiments.filter((exp) => {
      if (gradeFilter !== 'all' && exp.gradeNumber !== gradeFilter) return false;
      if (statusFilter !== 'all' && exp.status !== statusFilter) return false;
      return true;
    });
  }, [experiments, gradeFilter, statusFilter]);

  const filteredChains = useMemo(() => {
    return chainProgress.filter((cp) => {
      if (gradeFilter !== 'all' && cp.gradeNumber !== gradeFilter) return false;
      return true;
    });
  }, [chainProgress, gradeFilter]);

  const selectedExperiment = useMemo(() => {
    return (
      experiments.find((e) => e.id === selectedExperimentId) ??
      filteredExperiments[0] ??
      null
    );
  }, [experiments, filteredExperiments, selectedExperimentId]);

  const handleOpenForGrading = (exp: ExperimentRecord) => {
    setSelectedExperimentId(exp.id);
    setGradeScore(exp.teacherGrade >= 2 ? exp.teacherGrade : 5);
    setGradeComment(exp.teacherComment || '');
    setGradeSavedNotice(false);
    setSubTab('grade');
  };

  const handleSubmitGrade = async () => {
    if (!selectedExperiment) return;
    setSavingGrade(true);
    try {
      await onGradeExperiment(selectedExperiment.id, gradeScore, gradeComment.trim());
      setGradeSavedNotice(true);
    } finally {
      setSavingGrade(false);
    }
  };

  const pendingCount = experiments.filter((e) => e.status === 'submitted').length;
  const gradedList = experiments.filter((e) => e.status === 'graded');
  const avgScore =
    gradedList.length > 0
      ? (
          gradedList.reduce((acc, item) => acc + item.teacherGrade, 0) /
          gradedList.length
        ).toFixed(1)
      : '—';

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-sky-700 mb-1">
            3-o‘qituvchi bo‘limi · Nazorat, sinfga ajratish va baholash
          </p>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
            O‘qituvchi boshqaruv paneli
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Har bir sinf (masalan, 5-sinf) uchun zarur moddalarni tanlab bering, o‘quvchilarning tajriba jarayonini kuzating va 5 ballik tizimda baho qo‘ying.
          </p>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('assign')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'assign'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Moddalarni sinfga ajratish
          </button>
          <button
            type="button"
            onClick={() => setSubTab('monitor')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'monitor'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Jarayonni kuzatish
          </button>
          <button
            type="button"
            onClick={() => setSubTab('grade')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'grade'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Baho qo‘yish ({pendingCount})
          </button>
        </div>
      </div>

      {!isTeacher && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-amber-900">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Mahalliy sinov rejimi:</span>{' '}
              {isSignedIn
                ? 'Barcha o‘quvchilar jurnalini ko‘rish va bulutga saqlash uchun o‘qituvchi hisobi talab qilinadi. Hozir sinf moddalarini mahalliy rejimda sinab ko‘rishingiz mumkin.'
                : 'Bulutli baholash va sinf sozlamalarini barcha o‘quvchilarga yuborish uchun o‘qituvchi Google hisobi bilan kiring.'}
            </div>
          </div>
          {!isSignedIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              O‘qituvchi sifatida kirish
            </button>
          )}
        </div>
      )}

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Jami tajribalar</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-1">
            {experiments.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Tekshiruv kutilmoqda</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-amber-700 mt-1">
            {pendingCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Baholangan ishlar</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-emerald-700 mt-1">
            {gradedList.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Sinf o‘rtacha bahosi</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-sky-700 mt-1">
            {avgScore}
          </div>
        </div>
      </div>

      {/* TAB 1: Grade-Based Reagent Assignment */}
      {subTab === 'assign' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {GRADES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleSelectGradeToEdit(g)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    editingGrade === g
                      ? 'bg-sky-700 text-white border-sky-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {g}-sinf
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleApplyRecommendedPreset}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {editingGrade}-sinf tavsiya to‘plami
              </button>
              <button
                type="button"
                onClick={handlePersistGradeConfig}
                disabled={savingConfig}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                {savingConfig ? 'Saqlanmoqda...' : `${editingGrade}-sinf uchun saqlash`}
              </button>
            </div>
          </div>

          {configSavedNotice && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 text-xs font-medium text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {editingGrade}-sinf uchun {draftReagentIds.length} ta modda va {draftChainIds.length} ta kimyoviy zanjir muvaffaqiyatli belgilandi. Endi «Virtual tajriba» bo‘limida {editingGrade}-sinfni tanlab tekshirishingiz mumkin.
              </span>
            </div>
          )}

          <div>
            <label
              htmlFor="grade-focus-note"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              {editingGrade}-sinf o‘quvchilari uchun dars ko‘rsatmasi
            </label>
            <input
              id="grade-focus-note"
              type="text"
              maxLength={300}
              value={draftNote}
              onChange={(e) => {
                setDraftNote(e.target.value);
                setConfigSavedNotice(false);
              }}
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Laboratoriya moddalari ({draftReagentIds.length} / {REAGENTS.length} tanlangan)
              </h2>
              <span className="text-xs text-slate-500">
                Faqat belgilangan moddalar {editingGrade}-sinf javonida ko‘rinadi
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {REAGENTS.map((reagent) => {
                const checked = draftReagentIds.includes(reagent.id);
                const recommendedForGrade = reagent.minGrade <= editingGrade;
                return (
                  <label
                    key={reagent.id}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      checked
                        ? 'bg-sky-50/70 border-sky-600'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleReagent(reagent.id)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-semibold text-slate-900">
                          {reagent.formula}
                        </span>
                        <span
                          className={`text-[11px] font-medium ${
                            reagent.safetyTier === 'hazard'
                              ? 'text-rose-700'
                              : reagent.safetyTier === 'caution'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {SAFETY_TEXT[reagent.safetyTier]}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-slate-800 mt-0.5">
                        {reagent.name}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        Tavsiya: {reagent.minGrade}-sinf+{' '}
                        {!recommendedForGrade && '· Yuqori sinf moddasi'}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              {editingGrade}-sinf uchun ochiq kimyoviy zanjirlar
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CHEMICAL_CHAINS.map((chain) => {
                const checked = draftChainIds.includes(chain.id);
                return (
                  <label
                    key={chain.id}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      checked
                        ? 'bg-sky-50/70 border-sky-600'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleChain(chain.id)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
                    />
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500">
                        {chain.minGrade}-sinf · {chain.category}
                      </div>
                      <div className="text-sm font-medium text-slate-900 mt-0.5">
                        {chain.title}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Monitor Student Progress */}
      {subTab === 'monitor' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <span>Filtrlar:</span>
              <select
                value={gradeFilter}
                onChange={(e) =>
                  setGradeFilter(
                    e.target.value === 'all' ? 'all' : Number(e.target.value),
                  )
                }
                aria-label="Sinf bo‘yicha filtrlash"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                <option value="all">Barcha sinflar</option>
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}-sinf
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'all' | 'submitted' | 'graded')
                }
                aria-label="Holat bo‘yicha filtrlash"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                <option value="all">Barcha holatlar</option>
                <option value="submitted">Tekshiruv kutilmoqda</option>
                <option value="graded">Baholangan</option>
              </select>
            </div>

            <span className="text-xs font-mono tabular-nums text-slate-500">
              {filteredExperiments.length} ta tajriba topildi
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                    <th className="py-3 px-4">O‘quvchi</th>
                    <th className="py-3 px-4">Sinf</th>
                    <th className="py-3 px-4">Tajriba va formula</th>
                    <th className="py-3 px-4">Harorat</th>
                    <th className="py-3 px-4">Holat</th>
                    <th className="py-3 px-4">Baho</th>
                    <th className="py-3 px-4 text-right">Amal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredExperiments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        Hozircha o‘quvchilar tajribasi yo‘q. «Virtual tajriba» bo‘limidan tajriba yuborilganda shu yerda ko‘rinadi.
                      </td>
                    </tr>
                  ) : (
                    filteredExperiments.map((exp) => (
                      <tr key={exp.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                          {exp.studentName}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap font-mono tabular-nums">
                          {exp.gradeNumber}-sinf
                        </td>
                        <td className="py-3.5 px-4 min-w-[240px]">
                          <div className="text-xs font-medium text-slate-900">
                            {exp.reactionTitle}
                          </div>
                          <div className="text-xs font-mono text-slate-500 truncate max-w-xs">
                            {exp.reactionFormula}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                          {exp.temperatureC} °C
                        </td>
                        <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                          {exp.status === 'graded' ? (
                            <span className="text-emerald-700 font-medium">
                              Baholangan
                            </span>
                          ) : (
                            <span className="text-amber-700 font-medium">
                              Kutilmoqda
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-slate-900">
                          {exp.status === 'graded' ? exp.teacherGrade : '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleOpenForGrading(exp)}
                            className="px-3 py-1.5 text-xs font-medium text-sky-700 hover:text-sky-900 hover:bg-sky-50 rounded-md transition-colors"
                          >
                            {exp.status === 'graded' ? 'Tahrirlash' : 'Baho qo‘yish'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Chemical Chain Progress Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-sky-700" />
              <h3 className="text-sm font-semibold text-slate-900">
                O‘quvchilarning kimyoviy zanjirlarni o‘zlashtirish jarayoni
              </h3>
            </div>
            {filteredChains.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Kimyoviy zanjirlar bo‘yicha qaydlar hali mavjud emas.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {filteredChains.map((cp) => (
                  <div
                    key={cp.id}
                    className="px-5 py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <div>
                      <span className="font-medium text-slate-900 mr-2">
                        {cp.studentName}
                      </span>
                      <span className="text-xs text-slate-500">
                        ({cp.gradeNumber}-sinf) · {cp.chainTitle}
                      </span>
                    </div>
                    <span className="text-xs font-mono tabular-nums font-semibold text-emerald-700">
                      {cp.completedSteps} / {cp.totalSteps}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Grading Panel */}
      {subTab === 'grade' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Submission Queue */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Tajribalar ro‘yxati
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {experiments.length} ta
              </span>
            </div>

            {experiments.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Baholash uchun yuborilgan tajribalar hozircha yo‘q.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 max-h-[540px] overflow-y-auto">
                {experiments.map((exp) => {
                  const isActive = selectedExperiment?.id === exp.id;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => handleOpenForGrading(exp)}
                      className={`w-full text-left p-4 transition-colors ${
                        isActive ? 'bg-sky-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span className="font-medium text-slate-800">
                          {exp.studentName} · {exp.gradeNumber}-sinf
                        </span>
                        <span
                          className={`font-mono font-semibold ${
                            exp.status === 'graded'
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {exp.status === 'graded' ? `Baho: ${exp.teacherGrade}` : 'Yangi'}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-slate-900 truncate">
                        {exp.reactionTitle}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 truncate mt-0.5">
                        {exp.reactionFormula}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Grading Inspector */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            {!selectedExperiment ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Baholash uchun chap ro‘yxatdan biror o‘quvchi tajribasini tanlang.
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                  <div>
                    <div className="text-xs text-slate-500 mb-1">
                      {selectedExperiment.studentName} · {selectedExperiment.gradeNumber}-sinf
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {selectedExperiment.reactionTitle}
                    </h3>
                  </div>
                  <div className="text-right font-mono tabular-nums text-xs text-slate-500">
                    {selectedExperiment.temperatureC} °C
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-600">
                    Reaksiya formulasi
                  </div>
                  <div className="font-mono text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                    {selectedExperiment.reactionFormula}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-600">
                    O‘quvchi kuzatuvi
                  </div>
                  <p className="text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                    {selectedExperiment.observationNote || 'Izoh kiritilmagan'}
                  </p>
                </div>

                {/* 5-point Uzbek Grade Selector */}
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <div className="text-xs font-medium text-slate-700">
                    Baho tanlang (2–5 tizimi)
                  </div>
                  <div className="grid grid-cols-4 gap-2.5">
                    {[
                      { score: 5, label: '5 · A’lo' },
                      { score: 4, label: '4 · Yaxshi' },
                      { score: 3, label: '3 · Qoniqarli' },
                      { score: 2, label: '2 · Qoniqarsiz' },
                    ].map((opt) => (
                      <button
                        key={opt.score}
                        type="button"
                        onClick={() => {
                          setGradeScore(opt.score);
                          setGradeSavedNotice(false);
                        }}
                        className={`py-2.5 px-3 rounded-lg border text-xs font-semibold font-mono transition-colors ${
                          gradeScore === opt.score
                            ? 'bg-sky-700 text-white border-sky-700'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="teacher-comment"
                    className="block text-xs font-medium text-slate-700"
                  >
                    O‘qituvchi izohi
                  </label>
                  <textarea
                    id="teacher-comment"
                    rows={3}
                    maxLength={500}
                    value={gradeComment}
                    onChange={(e) => {
                      setGradeComment(e.target.value);
                      setGradeSavedNotice(false);
                    }}
                    placeholder="Masalan: Reaksiya tenglamasi va xavfsizlik qoidasi to‘g‘ri bajarildi."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  {gradeSavedNotice ? (
                    <span className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Baho saqlandi
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">
                      Baho o‘quvchining natijalar bo‘limida darhol ko‘rinadi
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={handleSubmitGrade}
                    disabled={savingGrade}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingGrade ? 'Saqlanmoqda...' : 'Bahoni saqlash'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
