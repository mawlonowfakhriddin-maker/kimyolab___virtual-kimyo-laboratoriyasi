import { useState } from 'react';
import { GraduationCap, UserRound, X } from 'lucide-react';
import { GRADES } from '../data/chemistryData';

interface EntryRoleModalProps {
  isOpen: boolean;
  initialGrade: number;
  onClose: () => void;
  onEnterAsGuestStudent: (studentName: string, gradeNumber: number) => void;
  onGoogleSignIn: () => Promise<void>;
}

export function EntryRoleModal({
  isOpen,
  initialGrade,
  onClose,
  onEnterAsGuestStudent,
  onGoogleSignIn,
}: EntryRoleModalProps) {
  const [roleChoice, setRoleChoice] = useState<'student' | 'teacher'>('student');
  const [studentName, setStudentName] = useState('');
  const [gradeNumber, setGradeNumber] = useState<number>(initialGrade);
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  if (!isOpen) return null;

  const handleStudentLocalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = studentName.trim();
    if (!clean) return;
    onEnterAsGuestStudent(clean.slice(0, 80), gradeNumber);
    onClose();
  };

  const handleGoogle = async () => {
    setLoadingGoogle(true);
    try {
      await onGoogleSignIn();
      onClose();
    } finally {
      setLoadingGoogle(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-lg">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="entry-modal-title"
            className="text-lg font-bold text-slate-900"
          >
            Laboratoriyaga kirish
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Oynani yopish"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setRoleChoice('student')}
            className={`flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              roleChoice === 'student'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserRound className="w-3.5 h-3.5" />
            O‘quvchi bo‘lib kirish
          </button>
          <button
            type="button"
            onClick={() => setRoleChoice('teacher')}
            className={`flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              roleChoice === 'teacher'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            O‘qituvchi bo‘lib kirish
          </button>
        </div>

        {roleChoice === 'student' ? (
          <div className="space-y-4">
            <form onSubmit={handleStudentLocalSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="student-entry-name"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  O‘quvchi ism-familiyasi
                </label>
                <input
                  id="student-entry-name"
                  type="text"
                  required
                  maxLength={80}
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Masalan: Dilshodbek Karimov"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>

              <div>
                <label
                  htmlFor="student-entry-grade"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Sinfingizni tanlang
                </label>
                <select
                  id="student-entry-grade"
                  value={gradeNumber}
                  onChange={(e) => setGradeNumber(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}-sinf
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800 transition-colors"
              >
                O‘quvchi sifatida davom etish
              </button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200" />
              <span className="shrink mx-3 text-[11px] text-slate-400">
                yoki bulutli sinxronizatsiya bilan
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              disabled={loadingGoogle}
              className="w-full py-2.5 px-4 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 disabled:opacity-50 transition-colors"
            >
              {loadingGoogle
                ? 'Ulanmoqda...'
                : 'Google hisob orqali o‘quvchi sifatida kirish'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 leading-relaxed">
              O‘qituvchi hisobi bilan kirib, har bir sinfga kerakli moddalarni belgilash, o‘quvchilarning tajriba jarayonini kuzatish va baho qo‘yish imkoniyatidan foydalaning.
            </p>
            <button
              type="button"
              onClick={handleGoogle}
              disabled={loadingGoogle}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              {loadingGoogle
                ? 'Ulanmoqda...'
                : 'Google orqali o‘qituvchi sifatida kirish'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
