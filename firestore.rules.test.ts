/**
 * Verification suite for the 12 adversarial payloads in security_spec.md.
 * Intended to run against the Firebase Emulator Suite (`@firebase/rules-unit-testing`).
 */
export const DIRTY_DOZEN_CASES = [
  {
    name: '01. Self-Assigned Teacher Role in users/{uid}',
    path: '/users/studentA',
    operation: 'create',
    payload: {
      uid: 'studentA',
      displayName: 'Ali',
      gradeNumber: 5,
      role: 'teacher',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '02. Shadow Ghost Field on experiment create',
    path: '/experiments/exp1',
    operation: 'create',
    payload: {
      studentId: 'studentA',
      studentName: 'Ali',
      gradeNumber: 5,
      reagentIds: ['water', 'salt'],
      reactionTitle: 'Eritma',
      reactionFormula: 'NaCl + H2O',
      temperatureC: 25,
      safetyLevel: 'safe',
      observationNote: 'Tuz eridi',
      status: 'submitted',
      teacherGrade: 0,
      teacherComment: '',
      gradedBy: '',
      isVerified: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '03. Identity Spoofing on experiment create',
    path: '/experiments/exp2',
    operation: 'create',
    payload: {
      studentId: 'studentB',
      studentName: 'Vali',
      gradeNumber: 5,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '04. Pre-graded experiment on create',
    path: '/experiments/exp3',
    operation: 'create',
    payload: {
      studentId: 'studentA',
      status: 'graded',
      teacherGrade: 5,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '05. Student self-grading update',
    path: '/experiments/exp1',
    operation: 'update',
    payload: {
      status: 'graded',
      teacherGrade: 5,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '06. Terminal state tampering after graded',
    path: '/experiments/expGraded',
    operation: 'update',
    payload: {
      observationNote: 'Tampered after grading',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '07. Out-of-bounds teacher grade (99)',
    path: '/experiments/exp1',
    operation: 'update',
    payload: {
      status: 'graded',
      teacherGrade: 99,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '08. Student modifying gradeConfigs/grade-5',
    path: '/gradeConfigs/grade-5',
    operation: 'update',
    payload: {
      allowedReagentIds: ['h2so4_conc'],
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '09. Unverified admin email spoof',
    path: '/teachers/attacker',
    operation: 'create',
    payload: {
      uid: 'attacker',
      grantedBy: 'spoof',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Client-forged createdAt timestamp',
    path: '/experiments/exp4',
    operation: 'create',
    payload: {
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Oversized 300-char document ID poisoning',
    path: `/experiments/${'a'.repeat(300)}`,
    operation: 'create',
    payload: {},
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Unscoped list query on experiments by student',
    path: '/experiments',
    operation: 'list',
    payload: {},
    expected: 'PERMISSION_DENIED',
  },
];
