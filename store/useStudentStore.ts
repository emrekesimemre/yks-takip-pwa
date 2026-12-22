import { create } from "zustand";
import type { gradeLevels, StudentProfile } from "@/data/examTemplates";
import type { PlanPreferences } from "@/data/lgsSubjects";

export type TopicProgress = {
  id: string;
  isCompleted: boolean;
};

export type CourseSolvedQuestions = Record<string, number>;
export type TopicSolvedQuestions = Record<string, number>;

export type MockExamCourseResult = {
  courseKey: string;
  courseName?: string;
  correct: number;
  wrong: number;
  empty: number;
};

export type GradeLevel = typeof gradeLevels[number];
export type StudentField =
  | "sayisal"
  | "esit-agirlik"
  | "sozel"
  | "dil"
  | "genel"
  | "";

export type MockExamWrongTopic = {
  courseKey?: string;
  courseName?: string;
  topicName: string;
  questionCount?: number;
  correctCount?: number;
  wrongCount: number;
  emptyCount?: number;
  matchedTopicId?: string;
  matchedTopicTitle?: string;
};

export type MockExamTopicResult = {
  courseKey?: string;
  courseName?: string;
  topicName: string;
  questionCount?: number;
  correctCount?: number;
  wrongCount?: number;
  emptyCount?: number;
  matchedTopicId?: string;
  matchedTopicTitle?: string;
};

export type MockExam = {
  lgs?: import("@/utils/examScoring").LgsExamOptions;
  addedAt?: string;
  id: string;
  name: string;
  type: string;
  date: string;
  courses: MockExamCourseResult[];
  topics?: MockExamTopicResult[];
  wrongTopics?: MockExamWrongTopic[];
};

// Okul yazılı notu
export type SchoolExamEntry = {
  id: string;            // ör. "term1-mat-2"
  subject: string;       // ör. "Matematik"
  term: 1 | 2;           // 1. veya 2. Dönem
  examIndex: 1 | 2 | 3;  // Kaçıncı yazılı
  score?: number;        // 0-100, tarih önceden girilebilir
  date?: string;         // YYYY-MM-DD
};

export type WeeklyRecord = {
  closedAt: string;
  items: { id: string; title: string; course: string; exam: string; target: number; actual: number }[];
  extraTarget: number;
};

export type Meeting = { id: string; date: string; kind: "Öğrenci" | "Veli"; note: string };
export type PastYear = Pick<Student,
  "grade" | "field" | "topics" | "solvedQuestionsByTopic" | "solvedQuestionsByCourse" |
  "schoolGrades" | "mockExams" | "weeklyHistory" | "courseKeys" | "customSubjects" | "deadline"
> & { schoolYear: number };

export type Student = StudentProfile & PlanPreferences & {
  schoolYear?: number;
  pastYears?: PastYear[];
  deadline?: string;
  courseKeys?: string[];
  archivedAt?: string | null;
  reportExpiresAt?: string | null;
  meetings?: Meeting[];
  progressVersion?: number;
  weeklyActualByTopic?: TopicSolvedQuestions;
  weeklyHistory?: WeeklyRecord[];
  _id?: string;
  name: string;
  grade?: GradeLevel;
  field?: StudentField;
  target: string;
  parentEmail?: string;
  parentPhone?: string;
  reportComment?: string;
  reportToken?: string;
  notes?: string;
  updatedAt?: string;
  topics: TopicProgress[];
  weeklySelectedTopics: string[];
  weeklyNote?: string;
  solvedQuestionsByCourse: CourseSolvedQuestions;
  solvedQuestionsByTopic: TopicSolvedQuestions;
  weeklySolvedQuestionsByCourse: CourseSolvedQuestions;
  weeklySolvedQuestionsByTopic: TopicSolvedQuestions;
  mockExams: MockExam[];
  schoolGrades: SchoolExamEntry[];
};

type StudentStore = {
  students: Student[];
  currentStudent: Student | null;
  isAddModalOpen: boolean;
  editingStudent: Student | null;
  setAddModalOpen: (isOpen: boolean) => void;
  setEditingStudent: (student: Student | null) => void;
  addStudent: (student: Student) => void;
  setStudents: (students: Student[]) => void;
  setCurrentStudent: (student: Student | null) => void;
  updateCurrentStudent: (updates: Partial<Student>) => void;
  updateStudent: (student: Student) => void;
  removeStudent: (studentId: string) => void;
};

export const useStudentStore = create<StudentStore>((set) => ({
  students: [],
  currentStudent: null,
  isAddModalOpen: false,
  editingStudent: null,
  setAddModalOpen: (isOpen) => set({ isAddModalOpen: isOpen }),
  setEditingStudent: (student) => set({ editingStudent: student }),
  addStudent: (student) =>
    set((state) => ({
      students: [
        student,
        ...state.students.filter((existing) => existing._id !== student._id),
      ],
    })),
  setStudents: (students) => set({ students }),
  setCurrentStudent: (student) => set({ currentStudent: student }),
  updateCurrentStudent: (updates) =>
    set((state) =>
      state.currentStudent
        ? { currentStudent: { ...state.currentStudent, ...updates } }
        : {},
    ),
  updateStudent: (student) =>
    set((state) => ({
      students: state.students.map((s) =>
        s._id === student._id ? student : s,
      ),
      currentStudent:
        state.currentStudent?._id === student._id
          ? student
          : state.currentStudent,
    })),
  removeStudent: (studentId) =>
    set((state) => ({
      students: state.students.filter((s) => s._id !== studentId),
      currentStudent:
        state.currentStudent?._id === studentId ? null : state.currentStudent,
    })),
}));
