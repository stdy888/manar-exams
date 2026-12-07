export type Role = "admin" | "teacher" | "student";

export type AccountStatus = "active" | "suspended" | "pending";

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: Role;
  status: AccountStatus;
  createdAt?: string;
}

export interface Teacher extends User {
  role: "teacher";
  subject?: string;
  phone?: string;
  groupsCount?: number;
  examsCount?: number;
}

export interface Student extends User {
  role: "student";
  studentNumber?: string;
  groupId?: string;
  average?: number;
}

export type ExamStatus = "draft" | "published" | "closed";

export type QuestionType = "mcq" | "truefalse" | "matching";

export interface QuestionOption {
  id: string;
  text: string;
  isCorrect?: boolean;
}

export interface Question {
  id: string;
  text: string;
  type: QuestionType;
  options: QuestionOption[];
  points: number;
  explanation?: string;
}

export interface Exam {
  id: string;
  title: string;
  description?: string;
  teacherId: string;
  groupId?: string;
  status: ExamStatus;
  questions: Question[];
  duration: number;
  totalPoints: number;
  startAt?: string;
  endAt?: string;
  createdAt: string;
}

export type AttemptStatus = "in_progress" | "submitted" | "graded";

export interface Attempt {
  id: string;
  examId: string;
  studentId: string;
  status: AttemptStatus;
  answers: Record<string, string | string[]>;
  score?: number;
  startedAt: string;
  submittedAt?: string;
}

export interface Group {
  id: string;
  name: string;
  teacherId: string;
  studentsCount: number;
  description?: string;
}

export type NotificationKind = "info" | "success" | "warning" | "error";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  kind: NotificationKind;
  read: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details?: string;
  createdAt: string;
}
