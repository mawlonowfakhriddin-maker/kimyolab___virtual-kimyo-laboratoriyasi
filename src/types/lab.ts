import type { Timestamp } from 'firebase/firestore';
import type { ReactionSafetyLevel } from '../data/chemistryData';

export type ActiveTab = 'chains' | 'lab' | 'results' | 'teacher';

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  gradeNumber: number;
  role: 'student';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ExperimentRecord {
  id: string;
  studentId: string;
  studentName: string;
  gradeNumber: number;
  reagentIds: string[];
  reactionTitle: string;
  reactionFormula: string;
  temperatureC: number;
  safetyLevel: ReactionSafetyLevel;
  observationNote: string;
  status: 'submitted' | 'graded';
  teacherGrade: number;
  teacherComment: string;
  gradedBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ChainProgressRecord {
  id: string;
  studentId: string;
  studentName: string;
  gradeNumber: number;
  chainId: string;
  chainTitle: string;
  completedSteps: number;
  totalSteps: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}
