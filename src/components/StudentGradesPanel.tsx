import { Award, CheckCircle2, Clock, FlaskConical, GitBranch } from 'lucide-react';
import type { ChainProgressRecord, ExperimentRecord } from '../types/lab';

interface StudentGradesPanelProps {
  experiments: ExperimentRecord[];
  chainProgress: ChainProgressRecord[];
  isSignedIn: boolean;
  onSignIn: () => void;
}

const GRADE_MEANINGS: Record<number, string> = {
  5: '5 — A’lo',
  4: '4 — Yaxshi',
  3: '3 — Qoniqarli',
  2: '2 — Qoniqarsiz',
};

export function StudentGradesPanel({
  experiments,
  chainProgress,
  isSignedIn,
  onSignIn,
}: StudentGradesPanelProps) {
  const gradedCount = experiments.filter((e) => e.status === 'graded').length;
  const averageGrade =
    gradedCount > 0
      ? (
          experiments
            .filter((e) => e.status === 'graded')
            .reduce((sum, e) => sum + e.teacherGrade, 0) / gradedCount
        ).toFixed(1)
      : '—';

  if (!isSignedIn) {
    return (
      <section className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto my-8 space-y-4">
        <Award className="w-8 h-8 text-sky-700 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">
          O‘quvchi natijalari va baholar jurnali
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Yuborilgan tajribalaringiz, o‘qituvchi qo‘ygan baholar va kimyoviy zanjirlar bo‘yicha natijalaringizni ko‘rish uchun o‘quvchi sifatida kiring.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
        >
          O‘quvchi sifatida kirish
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-medium text-sky-700 mb-1">
          O‘quvchi portfeli · Baholar va zanjir natijalari
        </p>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
          Mening laboratoriya natijalarim
        </h1>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Yuborilgan tajribalar</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-1">
            {experiments.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Baholangan</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-1">
            {gradedCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">O‘rtacha baho</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-sky-700 mt-1">
            {averageGrade}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">O‘zlashtirilgan zanjirlar</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-1">
            {chainProgress.length}
          </div>
        </div>
      </div>

      {/* Experiments List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-sky-700" />
          <h2 className="text-sm font-semibold text-slate-900">
            Tajribalar va o‘qituvchi baholari
          </h2>
        </div>

        {experiments.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Hali birorta tajriba yuborilmagan. «Virtual tajriba» bo‘limida tajriba o‘tkazib yuboring.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {experiments.map((exp) => (
              <div
                key={exp.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{exp.gradeNumber}-sinf</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{exp.temperatureC} °C</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {exp.status === 'graded' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Baholangan
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                          <Clock className="w-3.5 h-3.5" />
                          Tekshiruv kutilmoqda
                        </span>
                      )}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {exp.reactionTitle}
                  </h3>
                  <div className="font-mono text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 inline-block max-w-full overflow-x-auto">
                    {exp.reactionFormula}
                  </div>
                  {exp.observationNote && (
                    <p className="text-xs text-slate-600">
                      Kuzatuvingiz: {exp.observationNote}
                    </p>
                  )}
                  {exp.teacherComment && (
                    <p className="text-xs text-slate-800 bg-sky-50 border border-sky-200 rounded-md px-3 py-2 mt-2">
                      O‘qituvchi izohi: {exp.teacherComment}
                    </p>
                  )}
                </div>

                <div className="shrink-0 text-left md:text-right">
                  {exp.status === 'graded' ? (
                    <div>
                      <div className="text-xs text-slate-500">Qo‘yilgan baho</div>
                      <div className="text-lg font-mono font-bold tabular-nums text-sky-700 mt-0.5">
                        {GRADE_MEANINGS[exp.teacherGrade] ?? exp.teacherGrade}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400 font-mono">Baho: —</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Chain Progress */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-sky-700" />
          <h2 className="text-sm font-semibold text-slate-900">
            Kimyoviy zanjirlar bo‘yicha o‘zlashtirish
          </h2>
        </div>

        {chainProgress.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Hali birorta zanjir qayd etilmagan.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {chainProgress.map((cp) => (
              <div
                key={cp.id}
                className="px-5 py-3.5 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    {cp.chainTitle}
                  </div>
                  <div className="text-xs text-slate-500">{cp.gradeNumber}-sinf</div>
                </div>
                <div className="text-xs font-mono tabular-nums font-semibold text-emerald-700">
                  {cp.completedSteps} / {cp.totalSteps} bosqich
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
