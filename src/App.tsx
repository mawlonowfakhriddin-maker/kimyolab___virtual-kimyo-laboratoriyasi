import { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { ChemicalChainExplorer } from './components/ChemicalChainExplorer';
import { EntryRoleModal } from './components/EntryRoleModal';
import { StudentGradesPanel } from './components/StudentGradesPanel';
import { TeacherDashboard } from './components/TeacherDashboard';
import { VirtualLabSimulator } from './components/VirtualLabSimulator';
import {
  DEFAULT_GRADE_CONFIGS,
  GRADES,
  type ChemicalChain,
  type GradeConfigData,
} from './data/chemistryData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import type {
  ActiveTab,
  ChainProgressRecord,
  ExperimentRecord,
} from './types/lab';

const BOOTSTRAP_TEACHER_EMAIL = 'mawlonowfakhriddin@gmail.com';
const STORAGE_GUEST_KEY = 'kimyolab_guest_student_v1';
const STORAGE_LOCAL_EXPS_KEY = 'kimyolab_local_experiments_v1';
const STORAGE_LOCAL_CHAINS_KEY = 'kimyolab_local_chains_v1';

interface GuestStudentSession {
  id: string;
  name: string;
  gradeNumber: number;
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || 'id';
}

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chains');
  const [activeGrade, setActiveGrade] = useState<number>(5);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isTeacher, setIsTeacher] = useState(false);
  const [teacherViewMode, setTeacherViewMode] = useState<'teacher' | 'student'>(
    'teacher',
  );
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [guestStudent, setGuestStudent] = useState<GuestStudentSession | null>(
    () => loadJsonStorage<GuestStudentSession | null>(STORAGE_GUEST_KEY, null),
  );
  const [localExperiments, setLocalExperiments] = useState<ExperimentRecord[]>(
    () => loadJsonStorage<ExperimentRecord[]>(STORAGE_LOCAL_EXPS_KEY, []),
  );
  const [localChains, setLocalChains] = useState<ChainProgressRecord[]>(
    () => loadJsonStorage<ChainProgressRecord[]>(STORAGE_LOCAL_CHAINS_KEY, []),
  );

  const [gradeConfigs, setGradeConfigs] = useState<Record<number, GradeConfigData>>(
    DEFAULT_GRADE_CONFIGS,
  );
  const [cloudExperiments, setCloudExperiments] = useState<ExperimentRecord[]>([]);
  const [cloudChainProgress, setCloudChainProgress] = useState<ChainProgressRecord[]>(
    [],
  );

  useEffect(() => {
    if (guestStudent && !user) {
      setActiveGrade(guestStudent.gradeNumber);
    }
  }, [guestStudent, user]);

  // 1. Auth readiness gate & role verification
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsTeacher(false);
        setCloudExperiments([]);
        setCloudChainProgress([]);
        setAuthReady(true);
        return;
      }

      try {
        const isBootstrapAdmin =
          Boolean(nextUser.emailVerified) &&
          nextUser.email === BOOTSTRAP_TEACHER_EMAIL;

        let teacherGranted = isBootstrapAdmin;
        if (!teacherGranted) {
          const teacherRef = doc(db, 'teachers', nextUser.uid);
          const teacherSnap = await getDoc(teacherRef);
          teacherGranted = teacherSnap.exists();
        }
        setIsTeacher(teacherGranted);

        if (nextUser.emailVerified) {
          const userPath = `users/${nextUser.uid}`;
          const userRef = doc(db, 'users', nextUser.uid);
          try {
            const userSnap = await getDoc(userRef);
            const cleanName = (nextUser.displayName || 'O‘quvchi')
              .trim()
              .slice(0, 80);

            if (!userSnap.exists()) {
              await setDoc(userRef, {
                uid: nextUser.uid,
                displayName: cleanName || 'O‘quvchi',
                gradeNumber: 5,
                role: 'student',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } else {
              const data = userSnap.data();
              if (
                typeof data.gradeNumber === 'number' &&
                data.gradeNumber >= 5 &&
                data.gradeNumber <= 11
              ) {
                setActiveGrade(data.gradeNumber);
              }
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, userPath);
          }
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // 2. Live Grade Configurations subscription
  useEffect(() => {
    if (!authReady || !user) return;
    const path = 'gradeConfigs';
    const q = query(
      collection(db, path),
      where('gradeNumber', '>=', 5),
      limit(15),
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (snapshot.empty) return;
        setGradeConfigs((prev) => {
          const next = { ...prev };
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            const g = Number(data.gradeNumber);
            if (g >= 5 && g <= 11) {
              next[g] = {
                gradeNumber: g,
                title: String(data.title || `${g}-sinf`),
                focusNote: String(data.focusNote || ''),
                allowedReagentIds: Array.isArray(data.allowedReagentIds)
                  ? data.allowedReagentIds.map(String)
                  : DEFAULT_GRADE_CONFIGS[g].allowedReagentIds,
                allowedChainIds: Array.isArray(data.allowedChainIds)
                  ? data.allowedChainIds.map(String)
                  : DEFAULT_GRADE_CONFIGS[g].allowedChainIds,
              };
            }
          });
          return next;
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );

    return unsubscribe;
  }, [authReady, user]);

  // 3. Live Experiments subscription
  useEffect(() => {
    if (!authReady || !user) return;
    const path = 'experiments';
    const q = isTeacher
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('studentId', '==', user.uid), limit(50));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: ExperimentRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            studentId: String(d.studentId || ''),
            studentName: String(d.studentName || 'O‘quvchi'),
            gradeNumber: Number(d.gradeNumber || 5),
            reagentIds: Array.isArray(d.reagentIds) ? d.reagentIds.map(String) : [],
            reactionTitle: String(d.reactionTitle || ''),
            reactionFormula: String(d.reactionFormula || ''),
            temperatureC: Number(d.temperatureC ?? 22),
            safetyLevel:
              d.safetyLevel === 'caution' || d.safetyLevel === 'hazard_blocked'
                ? d.safetyLevel
                : 'safe',
            observationNote: String(d.observationNote || ''),
            status: d.status === 'graded' ? 'graded' : 'submitted',
            teacherGrade: Number(d.teacherGrade ?? 0),
            teacherComment: String(d.teacherComment || ''),
            gradedBy: String(d.gradedBy || ''),
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          };
        });

        list.sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? 0;
          const tb = b.createdAt?.toMillis?.() ?? 0;
          return tb - ta;
        });
        setCloudExperiments(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );

    return unsubscribe;
  }, [authReady, user, isTeacher]);

  // 4. Live Chain Progress subscription
  useEffect(() => {
    if (!authReady || !user) return;
    const path = 'chainProgress';
    const q = isTeacher
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('studentId', '==', user.uid), limit(50));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: ChainProgressRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            studentId: String(d.studentId || ''),
            studentName: String(d.studentName || 'O‘quvchi'),
            gradeNumber: Number(d.gradeNumber || 5),
            chainId: String(d.chainId || ''),
            chainTitle: String(d.chainTitle || ''),
            completedSteps: Number(d.completedSteps ?? 0),
            totalSteps: Number(d.totalSteps ?? 1),
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          };
        });
        setCloudChainProgress(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );

    return unsubscribe;
  }, [authReady, user, isTeacher]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setGuestStudent(null);
      window.localStorage.removeItem(STORAGE_GUEST_KEY);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google orqali kirishda xatolik.',
      );
    }
  };

  const handleEnterAsGuestStudent = (studentName: string, gradeNumber: number) => {
    const session: GuestStudentSession = {
      id: sanitizeId(`guest_${studentName.toLowerCase()}`),
      name: studentName,
      gradeNumber,
    };
    setGuestStudent(session);
    setActiveGrade(gradeNumber);
    window.localStorage.setItem(STORAGE_GUEST_KEY, JSON.stringify(session));
  };

  const handleSignOut = async () => {
    setAuthError(null);
    if (user) {
      await signOut(auth);
    }
    setGuestStudent(null);
    setTeacherViewMode('teacher');
    window.localStorage.removeItem(STORAGE_GUEST_KEY);
  };

  const handleGradeChange = async (newGrade: number) => {
    setActiveGrade(newGrade);
    if (guestStudent && !user) {
      const updated = { ...guestStudent, gradeNumber: newGrade };
      setGuestStudent(updated);
      window.localStorage.setItem(STORAGE_GUEST_KEY, JSON.stringify(updated));
    }
    if (user && user.emailVerified) {
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          gradeNumber: newGrade,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
  };

  const activeIdentity = useMemo(() => {
    if (user) {
      const baseName = (user.displayName || 'O‘quvchi').trim().slice(0, 80) || 'O‘quvchi';
      return {
        id: user.uid,
        name:
          isTeacher && teacherViewMode === 'student'
            ? `${baseName} (O‘quvchi)`
            : baseName,
        isCloud: true,
      };
    }
    if (guestStudent) {
      return {
        id: guestStudent.id,
        name: guestStudent.name,
        isCloud: false,
      };
    }
    return null;
  }, [user, guestStudent, isTeacher, teacherViewMode]);

  const handleRecordChainProgress = async (
    chain: ChemicalChain,
    completedSteps: number,
  ) => {
    if (!activeIdentity) return;
    const clampedSteps = Math.max(0, Math.min(completedSteps, chain.steps.length));

    if (!activeIdentity.isCloud) {
      const id = sanitizeId(`${activeIdentity.id}_${chain.id}`);
      const nextItem: ChainProgressRecord = {
        id,
        studentId: activeIdentity.id,
        studentName: activeIdentity.name,
        gradeNumber: activeGrade,
        chainId: chain.id,
        chainTitle: chain.title,
        completedSteps: clampedSteps,
        totalSteps: chain.steps.length,
      };
      setLocalChains((prev) => {
        const updated = [nextItem, ...prev.filter((item) => item.id !== id)];
        window.localStorage.setItem(STORAGE_LOCAL_CHAINS_KEY, JSON.stringify(updated));
        return updated;
      });
      return;
    }

    if (!user) return;
    const docId = sanitizeId(`${user.uid}_${chain.id}`);
    const path = `chainProgress/${docId}`;
    const ref = doc(db, 'chainProgress', docId);

    try {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        await updateDoc(ref, {
          studentName: activeIdentity.name,
          gradeNumber: activeGrade,
          completedSteps: clampedSteps,
          totalSteps: chain.steps.length,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          studentId: user.uid,
          studentName: activeIdentity.name,
          gradeNumber: activeGrade,
          chainId: sanitizeId(chain.id).slice(0, 64),
          chainTitle: chain.title.slice(0, 140),
          completedSteps: clampedSteps,
          totalSteps: chain.steps.length,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleSubmitExperiment = async (payload: {
    reagentIds: string[];
    reactionTitle: string;
    reactionFormula: string;
    temperatureC: number;
    safetyLevel: 'safe' | 'caution' | 'hazard_blocked';
    observationNote: string;
  }) => {
    if (!activeIdentity) return;
    const expId = sanitizeId(`exp_${Date.now()}_${activeIdentity.id.slice(0, 12)}`);

    if (!activeIdentity.isCloud) {
      const localRecord: ExperimentRecord = {
        id: expId,
        studentId: activeIdentity.id,
        studentName: activeIdentity.name,
        gradeNumber: activeGrade,
        reagentIds: payload.reagentIds.slice(0, 6),
        reactionTitle: payload.reactionTitle.slice(0, 140),
        reactionFormula: payload.reactionFormula.slice(0, 240),
        temperatureC: Math.max(-273, Math.min(2500, payload.temperatureC)),
        safetyLevel: payload.safetyLevel,
        observationNote: payload.observationNote.slice(0, 500),
        status: 'submitted',
        teacherGrade: 0,
        teacherComment: '',
        gradedBy: '',
      };
      setLocalExperiments((prev) => {
        const updated = [localRecord, ...prev];
        window.localStorage.setItem(STORAGE_LOCAL_EXPS_KEY, JSON.stringify(updated));
        return updated;
      });
      return;
    }

    if (!user) return;
    const path = `experiments/${expId}`;

    try {
      await setDoc(doc(db, 'experiments', expId), {
        studentId: user.uid,
        studentName: activeIdentity.name,
        gradeNumber: activeGrade,
        reagentIds: payload.reagentIds.slice(0, 6).map((id) => id.slice(0, 64)),
        reactionTitle: payload.reactionTitle.slice(0, 140),
        reactionFormula: payload.reactionFormula.slice(0, 240),
        temperatureC: Math.max(-273, Math.min(2500, payload.temperatureC)),
        safetyLevel: payload.safetyLevel,
        observationNote: payload.observationNote.slice(0, 500),
        status: 'submitted',
        teacherGrade: 0,
        teacherComment: '',
        gradedBy: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleSaveGradeConfig = async (
    gradeNumber: number,
    config: GradeConfigData,
  ) => {
    setGradeConfigs((prev) => ({
      ...prev,
      [gradeNumber]: config,
    }));

    if (!user || !isTeacher) return;

    const gradeId = `grade-${gradeNumber}`;
    const path = `gradeConfigs/${gradeId}`;
    const ref = doc(db, 'gradeConfigs', gradeId);

    const payload = {
      gradeNumber,
      title: config.title.slice(0, 40),
      focusNote: config.focusNote.slice(0, 300),
      allowedReagentIds: config.allowedReagentIds
        .slice(0, 40)
        .map((id) => id.slice(0, 64)),
      allowedChainIds: config.allowedChainIds
        .slice(0, 20)
        .map((id) => id.slice(0, 64)),
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    };

    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          title: payload.title,
          focusNote: payload.focusNote,
          allowedReagentIds: payload.allowedReagentIds,
          allowedChainIds: payload.allowedChainIds,
          updatedBy: payload.updatedBy,
          updatedAt: payload.updatedAt,
        });
      } else {
        await setDoc(ref, payload);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleGradeExperiment = async (
    experimentId: string,
    grade: number,
    comment: string,
  ) => {
    if (!user || !isTeacher) {
      setLocalExperiments((prev) => {
        const updated = prev.map((exp) =>
          exp.id === experimentId
            ? {
                ...exp,
                status: 'graded' as const,
                teacherGrade: Math.max(2, Math.min(5, Math.round(grade))),
                teacherComment: comment.slice(0, 500),
              }
            : exp,
        );
        window.localStorage.setItem(STORAGE_LOCAL_EXPS_KEY, JSON.stringify(updated));
        return updated;
      });
      return;
    }

    const path = `experiments/${experimentId}`;
    try {
      await updateDoc(doc(db, 'experiments', experimentId), {
        status: 'graded',
        teacherGrade: Math.max(2, Math.min(5, Math.round(grade))),
        teacherComment: comment.slice(0, 500),
        gradedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const activeExperiments = user ? cloudExperiments : localExperiments;
  const activeChainProgress = user ? cloudChainProgress : localChains;

  const activeGradeConfig = useMemo(
    () => gradeConfigs[activeGrade] ?? DEFAULT_GRADE_CONFIGS[activeGrade],
    [activeGrade, gradeConfigs],
  );

  const isEntered = Boolean(user || guestStudent);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('chains')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            KimyoLab
          </button>

          {/* Zone 2: 4 Single-line Nav Links */}
          <nav
            aria-label="Asosiy bo‘limlar"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setActiveTab('chains')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'chains'
                  ? 'border-sky-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Kimyoviy zanjir
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('lab')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'lab'
                  ? 'border-sky-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Virtual tajriba
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('results')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'results'
                  ? 'border-sky-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Mening natijalarim
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('teacher')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'teacher'
                  ? 'border-sky-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              O‘qituvchi paneli
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            {isEntered ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                Chiqish
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setEntryModalOpen(true)}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                Kirish
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Navigation */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max">
          {(
            [
              { id: 'chains', label: 'Kimyoviy zanjir' },
              { id: 'lab', label: 'Virtual tajriba' },
              { id: 'results', label: 'Natijalarim' },
              { id: 'teacher', label: 'O‘qituvchi' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'bg-sky-700 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Workspace Context Toolbar (Below Header) */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-slate-600">Faol sinf:</span>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
              {GRADES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleGradeChange(g)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    activeGrade === g
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {g}-sinf
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-slate-600">
            {user && isTeacher ? (
              <>
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setTeacherViewMode('teacher');
                      setActiveTab('teacher');
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      teacherViewMode === 'teacher'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    O‘qituvchi rejimi
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTeacherViewMode('student');
                      if (activeTab === 'teacher') setActiveTab('lab');
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      teacherViewMode === 'student'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    O‘quvchi sifatida kirish
                  </button>
                </div>
                <span className="font-medium text-slate-900">
                  {user.displayName || 'O‘qituvchi'}
                </span>
              </>
            ) : activeIdentity ? (
              <>
                <span className="font-medium text-slate-900">
                  {activeIdentity.name}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeGrade}-sinf o‘quvchisi</span>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setEntryModalOpen(true)}
                className="font-medium text-sky-700 hover:text-sky-900 underline underline-offset-2 whitespace-nowrap"
              >
                O‘quvchi yoki o‘qituvchi sifatida kirish
              </button>
            )}
          </div>
        </div>
      </div>

      {authError && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 w-full">
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg px-4 py-2.5">
            {authError}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'chains' && (
          <ChemicalChainExplorer
            activeGrade={activeGrade}
            gradeConfig={activeGradeConfig}
            onRecordChainProgress={handleRecordChainProgress}
            canSaveProgress={Boolean(activeIdentity)}
          />
        )}

        {activeTab === 'lab' && (
          <VirtualLabSimulator
            activeGrade={activeGrade}
            gradeConfig={activeGradeConfig}
            canSubmit={Boolean(activeIdentity)}
            onSubmitExperiment={handleSubmitExperiment}
          />
        )}

        {activeTab === 'results' && (
          <StudentGradesPanel
            experiments={activeExperiments.filter(
              (e) => !activeIdentity || e.studentId === activeIdentity.id,
            )}
            chainProgress={activeChainProgress.filter(
              (c) => !activeIdentity || c.studentId === activeIdentity.id,
            )}
            isSignedIn={Boolean(activeIdentity)}
            onSignIn={() => setEntryModalOpen(true)}
          />
        )}

        {activeTab === 'teacher' && (
          <TeacherDashboard
            gradeConfigs={gradeConfigs}
            experiments={activeExperiments}
            chainProgress={activeChainProgress}
            isTeacher={isTeacher}
            isSignedIn={Boolean(user)}
            onSaveGradeConfig={handleSaveGradeConfig}
            onGradeExperiment={handleGradeExperiment}
            onSignIn={() => setEntryModalOpen(true)}
          />
        )}
      </main>

      <EntryRoleModal
        isOpen={entryModalOpen}
        initialGrade={activeGrade}
        onClose={() => setEntryModalOpen(false)}
        onEnterAsGuestStudent={handleEnterAsGuestStudent}
        onGoogleSignIn={handleGoogleSignIn}
      />

      <footer className="border-t border-slate-200 bg-white py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>KimyoLab · Maktablar uchun xavfsiz virtual kimyo laboratoriyasi</span>
          <span>5–11-sinflar o‘quv dasturi asosida</span>
        </div>
      </footer>
    </div>
  );
}
