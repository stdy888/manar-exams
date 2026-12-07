export interface ProfileRow {
  id: string; full_name: string | null; role: string;
  created_at: string; updated_at: string;
}

export interface ExamRow {
  id: string; teacher_id: string; title: string;
  description: string | null; instructions: string | null;
  status: string; duration_minutes: number | null;
  total_points: number; shuffle_questions: boolean; shuffle_options: boolean;
  max_attempts: number; access_mode: string; access_code_hash: string | null;
  starts_at: string | null; ends_at: string | null;
  subject: string | null; grade_level: string | null;
  passing_marks: number | null; published_at: string | null;
  created_at: string; updated_at: string;
}

export interface ExamSettingsRow {
  exam_id: string; teacher_id: string;
  show_result: boolean; show_correct_answers: boolean;
  allow_back_navigation: boolean; auto_submit: boolean;
  save_answers_automatically: boolean; randomize_questions: boolean;
  randomize_options: boolean; show_question_points: boolean;
  created_at: string; updated_at: string;
}

export interface ServiceResult<T> { data: T | null; error: string | null; }
