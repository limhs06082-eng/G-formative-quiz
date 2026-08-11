export type QuestionType = 'multiple_choice' | 'ox' | 'short_answer';

export type QuestionProgressStatus = 'not_started' | 'in_progress' | 'completed' | 'skipped';

export type FontSizeOption = 'small' | 'medium' | 'large';

export type QuestionDifficulty = '쉬움' | '보통' | '어려움';

export interface Option {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  options?: Option[]; // for multiple choice (2 to 6 options)
  correctAnswer: string; // option id for multiple_choice, 'O'|'X' for ox, text for short_answer
  explanation?: string;
  image?: string; // base64 data URL
  timeLimit: number; // 0 = unlimited, or seconds (e.g., 10, 20, 30, 60, custom)

  // Metadata (Phase 3)
  grade?: string;        // e.g. '1학년', '6학년', '중학교', '고등학교', etc.
  subject?: string;      // e.g. '수학', '국어', '사회', '과학', '영어'
  unit?: string;         // e.g. '1. 분수의 나눗셈'
  difficulty?: QuestionDifficulty; // '쉬움' | '보통' | '어려움'
  tags?: string[];       // e.g. ['분수', '핵심개념']
  isFavorite?: boolean;  // ☆ / ★
}

export interface QuizLaunchSettings {
  shuffleQuestions: boolean;
  isTeamMode: boolean;
  teamCount: number;
  teamNames: string[];
}

export interface QuizSet {
  id: string;
  title: string;
  description?: string;
  shuffleQuestions: boolean;
  defaultTimeLimit: number; // 0 = unlimited, or seconds
  questions: Question[];
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string

  // Metadata (Phase 3)
  grade?: string;
  subject?: string;
  unit?: string;
  tags?: string[];
  isFavorite?: boolean;
  lastRunAt?: string;
  lastRunSettings?: QuizLaunchSettings;
}

export interface Team {
  id: string;
  name: string;
  score: number;
}

export interface QuestionManualResponse {
  questionId: string;
  responseType: QuestionType;
  optionCounts?: Record<string, number>; // optId -> count or 'O'/'X' -> count
  shortAnswers?: string[];
  correctCount?: number;
  incorrectCount?: number;
  noResponseCount?: number;
  totalResponses: number;
  recordedAt: string;
  source: 'manual' | 'studentDevices';
}

export interface ActiveQuizSession {
  sessionId: string;
  quizSetId: string;
  quizSetTitle: string;
  startedAt: string;
  lastSavedAt: string;
  lastUpdatedAt?: string;
  currentIndex: number;
  questionOrder: Question[];
  shuffleQuestions: boolean;
  isTeamMode: boolean;
  teamNames: string[];
  teams: Team[];
  isAnswerRevealed: boolean;
  isTimerRunning: boolean;
  timeLeft: number;
  totalTimeLimit: number;
  timerStartedAt: number | null; // Date.now() timestamp when timer started
  timerBaseTimeLeft: number;
  isTimeUp: boolean;
  questionResponses: Record<string, QuestionManualResponse>;
  progressStatuses: Record<string, QuestionProgressStatus>;
  scoreHistory: { teamId: string; prevScore: number; newScore: number }[];
  fontSize: FontSizeOption;
  isTeamPanelCollapsed?: boolean;
}

export interface QuestionResultRecord {
  questionId: string;
  questionNumber: number;
  questionText: string;
  type: QuestionType;
  correctAnswer: string;
  explanation?: string;
  timeSpentSeconds?: number;
  response?: QuestionManualResponse;
  manualResponse?: {
    totalRespondents: number;
    correctCount?: number;
    correctRate?: number;
    counts?: Record<string, number>;
    shortAnswers?: string[];
  };
  status?: QuestionProgressStatus;
}

export interface QuizResult {
  id: string;
  quizSetId: string;
  quizSetTitle: string;
  startedAt: string;
  endedAt: string;
  totalQuestions: number;
  completedQuestions: number;
  questionOrder: string[]; // question IDs in order played
  isTeamMode: boolean;
  teamScores?: Team[];
  questionResults: QuestionResultRecord[];
  questionResponses?: Record<string, QuestionManualResponse>;
  overallAccuracy?: number;

  // Metadata (Phase 3)
  grade?: string;
  subject?: string;
  unit?: string;
}

export interface AppSettings {
  soundEnabled: boolean;
  defaultTeamCount: number;
  preferredFontSize?: FontSizeOption;
}

export interface FullBackupPayload {
  schemaVersion: number;
  exportedAt: string;
  appName: string;
  quizSets: QuizSet[];
  quizResults: QuizResult[];
  settings: AppSettings;
  favorites?: {
    quizSetIds?: string[];
    questionIds?: string[];
  };
}



