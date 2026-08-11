import {
  QuizSet,
  Question,
  QuizResult,
  AppSettings,
  ActiveQuizSession,
  FullBackupPayload,
  QuizLaunchSettings,
  QuestionDifficulty,
  QuestionType,
} from '../types/quiz';
import { SAMPLE_QUIZ_SET } from '../data/sampleQuiz';

export const CURRENT_SCHEMA_VERSION = 3;

const QUIZ_SETS_KEY = 'quizSets';
const QUIZ_RESULTS_KEY = 'quizResults';
const SETTINGS_KEY = 'settings';
const ACTIVE_SESSION_KEY = 'activeQuizSession';

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  defaultTeamCount: 4,
};

/**
 * Safe Unique ID Generator
 * Prefers native crypto.randomUUID(), falls back to timestamp + random string.
 */
export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    try {
      return `${prefix}_${crypto.randomUUID()}`;
    } catch {
      // Fallback if randomUUID fails in specific iframe contexts
    }
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * LocalStorage Usage Calculator
 */
export function getStorageUsageInfo(): {
  bytesUsed: number;
  formattedSize: string;
  isHighUsage: boolean;
} {
  let totalBytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        const val = localStorage.getItem(key) || '';
        totalBytes += (key.length + val.length) * 2; // UTF-16 characters = 2 bytes
      }
    }
  } catch (err) {
    console.error('Failed to calculate storage usage', err);
  }

  const kb = totalBytes / 1024;
  const mb = kb / 1024;
  const formattedSize = mb >= 0.1 ? `약 ${mb.toFixed(1)} MB` : `약 ${Math.round(kb)} KB`;
  const isHighUsage = mb > 3.5; // High usage warning if over ~3.5MB

  return { bytesUsed: totalBytes, formattedSize, isHighUsage };
}

/**
 * Defensive localStorage reader
 */
export function getItemSafe<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultValue;
    const parsed = JSON.parse(raw);
    return parsed ?? defaultValue;
  } catch (err) {
    console.error(`Failed to parse localStorage key: ${key}`, err);
    return defaultValue;
  }
}

/**
 * Defensive localStorage writer with quota handling
 */
export function setItemSafe(key: string, value: unknown): { success: boolean; isQuotaExceeded?: boolean; error?: string } {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return { success: true };
  } catch (err: any) {
    console.error(`Failed to write to localStorage key: ${key}`, err);
    const isQuota =
      err &&
      (err.name === 'QuotaExceededError' ||
        err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        err.code === 22 ||
        err.code === 1014);

    return {
      success: false,
      isQuotaExceeded: Boolean(isQuota),
      error: isQuota
        ? '브라우저 저장 공간이 부족합니다. 오래된 결과 기록이나 이미지가 많은 문제를 정리한 후 다시 시도해 주세요.'
        : '데이터 저장 중 오류가 발생했습니다.',
    };
  }
}

/**
 * Clean & Validate Single Question
 */
function validateAndCleanQuestion(q: any, index: number, usedQIds: Set<string>): Question {
  let qId = typeof q.id === 'string' && q.id.trim().length > 0 ? q.id : generateId('q');
  if (usedQIds.has(qId)) {
    qId = generateId('q');
  }
  usedQIds.add(qId);

  const rawType = q.type;
  const type: QuestionType = rawType === 'ox' ? 'ox' : rawType === 'short_answer' ? 'short_answer' : 'multiple_choice';

  let options = undefined;
  let correctAnswer = typeof q.correctAnswer === 'string' ? q.correctAnswer : '';

  if (type === 'multiple_choice') {
    const rawOpts = Array.isArray(q.options) ? q.options : [];
    const usedOptIds = new Set<string>();
    const optIdMap = new Map<string, string>();

    options = rawOpts.map((opt: any, optIdx: number) => {
      let optId = typeof opt?.id === 'string' && opt.id.trim().length > 0 ? opt.id : generateId('opt');
      if (usedOptIds.has(optId)) {
        optId = generateId('opt');
      }
      usedOptIds.add(optId);
      if (opt?.id) optIdMap.set(opt.id, optId);

      return {
        id: optId,
        text: typeof opt?.text === 'string' ? opt.text : `보기 ${optIdx + 1}`,
      };
    });

    if (options.length === 0) {
      options = [
        { id: generateId('opt'), text: '보기 1' },
        { id: generateId('opt'), text: '보기 2' },
      ];
    }

    if (optIdMap.has(correctAnswer)) {
      correctAnswer = optIdMap.get(correctAnswer)!;
    } else if (!options.some((o) => o.id === correctAnswer)) {
      correctAnswer = options[0].id;
    }
  } else if (type === 'ox') {
    correctAnswer = correctAnswer.toUpperCase() === 'X' ? 'X' : 'O';
  } else {
    // short answer
    if (!correctAnswer) correctAnswer = '정답';
  }

  const rawDiff = q.difficulty;
  const difficulty: QuestionDifficulty =
    rawDiff === '쉬움' || rawDiff === '보통' || rawDiff === '어려움' ? rawDiff : '보통';

  return {
    id: qId,
    type,
    text: typeof q.text === 'string' && q.text.trim().length > 0 ? q.text : `문제 ${index + 1}`,
    options,
    correctAnswer,
    explanation: typeof q.explanation === 'string' ? q.explanation : '',
    image: typeof q.image === 'string' && q.image.startsWith('data:image/') ? q.image : undefined,
    timeLimit: typeof q.timeLimit === 'number' && q.timeLimit >= 0 ? q.timeLimit : 30,
    grade: typeof q.grade === 'string' ? q.grade : undefined,
    subject: typeof q.subject === 'string' ? q.subject : undefined,
    unit: typeof q.unit === 'string' ? q.unit : undefined,
    difficulty,
    tags: Array.isArray(q.tags) ? q.tags.filter((t: any) => typeof t === 'string') : [],
    isFavorite: Boolean(q.isFavorite),
  };
}

/**
 * C-5: Data Validation and Cleanup Runner
 * Ensures no corrupt item crashes the app. Repairs missing fields & IDs gracefully.
 */
export function validateAndCleanData(): void {
  try {
    // 1. Validate QuizSets
    const rawSets = getItemSafe<any[]>(QUIZ_SETS_KEY, []);
    let setsList = Array.isArray(rawSets) ? rawSets : [];

    if (setsList.length === 0) {
      setsList = [SAMPLE_QUIZ_SET];
    }

    const usedSetIds = new Set<string>();
    const cleanedSets: QuizSet[] = setsList.map((qs, sIdx) => {
      let setId = typeof qs?.id === 'string' && qs.id.trim().length > 0 ? qs.id : generateId('set');
      if (usedSetIds.has(setId)) {
        setId = generateId('set');
      }
      usedSetIds.add(setId);

      const rawQuestions = Array.isArray(qs?.questions) ? qs.questions : [];
      const usedQIds = new Set<string>();
      const cleanedQuestions = rawQuestions.map((q: any, qIdx: number) =>
        validateAndCleanQuestion(q, qIdx, usedQIds)
      );

      return {
        id: setId,
        title: typeof qs?.title === 'string' && qs.title.trim().length > 0 ? qs.title : `문제 세트 ${sIdx + 1}`,
        description: typeof qs?.description === 'string' ? qs.description : '',
        shuffleQuestions: Boolean(qs?.shuffleQuestions),
        defaultTimeLimit: typeof qs?.defaultTimeLimit === 'number' && qs.defaultTimeLimit >= 0 ? qs.defaultTimeLimit : 30,
        questions: cleanedQuestions,
        createdAt: qs?.createdAt && !isNaN(Date.parse(qs.createdAt)) ? qs.createdAt : new Date().toISOString(),
        updatedAt: qs?.updatedAt && !isNaN(Date.parse(qs.updatedAt)) ? qs.updatedAt : new Date().toISOString(),
        grade: typeof qs?.grade === 'string' ? qs.grade : undefined,
        subject: typeof qs?.subject === 'string' ? qs.subject : undefined,
        unit: typeof qs?.unit === 'string' ? qs.unit : undefined,
        tags: Array.isArray(qs?.tags) ? qs.tags.filter((t: any) => typeof t === 'string') : [],
        isFavorite: Boolean(qs?.isFavorite),
        lastRunAt: qs?.lastRunAt && !isNaN(Date.parse(qs.lastRunAt)) ? qs.lastRunAt : undefined,
        lastRunSettings: qs?.lastRunSettings && typeof qs.lastRunSettings === 'object' ? qs.lastRunSettings : undefined,
      };
    });

    setItemSafe(QUIZ_SETS_KEY, cleanedSets);

    // 2. Validate QuizResults
    const rawResults = getItemSafe<any[]>(QUIZ_RESULTS_KEY, []);
    const resultsList = Array.isArray(rawResults) ? rawResults : [];
    const usedResultIds = new Set<string>();

    const cleanedResults: QuizResult[] = resultsList
      .filter((r) => r && typeof r === 'object')
      .map((r) => {
        let resId = typeof r.id === 'string' && r.id.trim().length > 0 ? r.id : generateId('result');
        if (usedResultIds.has(resId)) {
          resId = generateId('result');
        }
        usedResultIds.add(resId);

        const qResults = Array.isArray(r.questionResults) ? r.questionResults : [];
        const cleanedQResults = qResults.map((qr: any, idx: number) => {
          const resp = qr.manualResponse || qr.response;
          let safeManualResp = undefined;

          if (resp && typeof resp === 'object') {
            const tot = Math.max(0, Number(resp.totalRespondents || resp.totalResponses) || 0);
            const corr = resp.correctCount !== undefined ? Math.max(0, Number(resp.correctCount) || 0) : undefined;
            const rate = tot > 0 && corr !== undefined ? Math.min(100, Math.max(0, Math.round((corr / tot) * 100))) : undefined;

            safeManualResp = {
              totalRespondents: tot,
              correctCount: corr,
              correctRate: rate,
              counts: resp.counts || resp.optionCounts || undefined,
              shortAnswers: Array.isArray(resp.shortAnswers) ? resp.shortAnswers : undefined,
            };
          }

          return {
            questionId: typeof qr.questionId === 'string' ? qr.questionId : generateId('q'),
            questionNumber: typeof qr.questionNumber === 'number' ? qr.questionNumber : idx + 1,
            questionText: typeof qr.questionText === 'string' ? qr.questionText : '문제 내용 없음',
            type: qr.type === 'ox' ? 'ox' : qr.type === 'short_answer' ? 'short_answer' : 'multiple_choice',
            correctAnswer: typeof qr.correctAnswer === 'string' ? qr.correctAnswer : '',
            explanation: typeof qr.explanation === 'string' ? qr.explanation : '',
            manualResponse: safeManualResp,
            status: qr.status || 'completed',
          };
        });

        // Calculate overall accuracy
        let overallAcc: number | undefined = undefined;
        const recordedWithRate = cleanedQResults.filter((qr) => qr.manualResponse && qr.manualResponse.correctRate !== undefined);
        if (recordedWithRate.length > 0) {
          const sumRate = recordedWithRate.reduce((acc, curr) => acc + (curr.manualResponse?.correctRate || 0), 0);
          overallAcc = Math.round(sumRate / recordedWithRate.length);
        }

        return {
          id: resId,
          quizSetId: typeof r.quizSetId === 'string' ? r.quizSetId : '',
          quizSetTitle: typeof r.quizSetTitle === 'string' ? r.quizSetTitle : '제목 없음',
          startedAt: r.startedAt && !isNaN(Date.parse(r.startedAt)) ? r.startedAt : new Date().toISOString(),
          endedAt: r.endedAt && !isNaN(Date.parse(r.endedAt)) ? r.endedAt : new Date().toISOString(),
          totalQuestions: Math.max(0, Number(r.totalQuestions) || cleanedQResults.length),
          completedQuestions: Math.max(0, Number(r.completedQuestions) || cleanedQResults.length),
          questionOrder: Array.isArray(r.questionOrder) ? r.questionOrder : [],
          isTeamMode: Boolean(r.isTeamMode),
          teamScores: Array.isArray(r.teamScores) ? r.teamScores : undefined,
          questionResults: cleanedQResults,
          questionResponses: r.questionResponses || undefined,
          overallAccuracy: overallAcc,
          grade: typeof r.grade === 'string' ? r.grade : undefined,
          subject: typeof r.subject === 'string' ? r.subject : undefined,
          unit: typeof r.unit === 'string' ? r.unit : undefined,
        };
      });

    setItemSafe(QUIZ_RESULTS_KEY, cleanedResults);

    // 3. Validate AppSettings
    const rawSettings = getItemSafe<AppSettings>(SETTINGS_KEY, DEFAULT_SETTINGS);
    const cleanedSettings: AppSettings = {
      soundEnabled: Boolean(rawSettings.soundEnabled),
      defaultTeamCount: typeof rawSettings.defaultTeamCount === 'number' && rawSettings.defaultTeamCount > 0 ? rawSettings.defaultTeamCount : 4,
      preferredFontSize: rawSettings.preferredFontSize || 'medium',
    };
    setItemSafe(SETTINGS_KEY, cleanedSettings);

  } catch (err) {
    console.error('validateAndCleanData encountered an error', err);
  }
}

/**
 * QUIZ SETS API
 */
export function getQuizSets(): QuizSet[] {
  const sets = getItemSafe<QuizSet[]>(QUIZ_SETS_KEY, []);
  if (!Array.isArray(sets) || sets.length === 0) {
    const initial = [SAMPLE_QUIZ_SET];
    setItemSafe(QUIZ_SETS_KEY, initial);
    return initial;
  }
  return sets;
}

export function saveQuizSet(quizSet: QuizSet): { success: boolean; message?: string } {
  const sets = getQuizSets();
  const existingIndex = sets.findIndex((s) => s.id === quizSet.id);
  const now = new Date().toISOString();

  const updatedQuizSet: QuizSet = {
    ...quizSet,
    updatedAt: now,
  };

  let newSets: QuizSet[];
  if (existingIndex >= 0) {
    newSets = [...sets];
    newSets[existingIndex] = updatedQuizSet;
  } else {
    newSets = [updatedQuizSet, ...sets];
  }

  const res = setItemSafe(QUIZ_SETS_KEY, newSets);
  if (!res.success) {
    return { success: false, message: res.error };
  }
  return { success: true };
}

export function deleteQuizSet(id: string): boolean {
  const sets = getQuizSets();
  const filtered = sets.filter((s) => s.id !== id);
  return setItemSafe(QUIZ_SETS_KEY, filtered).success;
}

export function duplicateQuizSet(id: string): QuizSet | null {
  const sets = getQuizSets();
  const target = sets.find((s) => s.id === id);
  if (!target) return null;

  const now = new Date().toISOString();
  const newSet: QuizSet = {
    ...target,
    id: generateId('set'),
    title: `${target.title} (복사본)`,
    createdAt: now,
    updatedAt: now,
    questions: target.questions.map((q) => ({
      ...q,
      id: generateId('q'),
      options: q.options ? q.options.map((opt) => ({ ...opt, id: generateId('opt') })) : undefined,
    })),
  };

  saveQuizSet(newSet);
  return newSet;
}

export function toggleQuizSetFavorite(id: string): QuizSet[] {
  const sets = getQuizSets();
  const updated = sets.map((s) => (s.id === id ? { ...s, isFavorite: !s.isFavorite } : s));
  setItemSafe(QUIZ_SETS_KEY, updated);
  return updated;
}

export function saveQuizSetLaunchSettings(id: string, launchSettings: QuizLaunchSettings): void {
  const sets = getQuizSets();
  const targetIndex = sets.findIndex((s) => s.id === id);
  if (targetIndex >= 0) {
    sets[targetIndex] = {
      ...sets[targetIndex],
      lastRunAt: new Date().toISOString(),
      lastRunSettings: launchSettings,
    };
    setItemSafe(QUIZ_SETS_KEY, sets);
  }
}

/**
 * QUIZ RESULTS API
 */
export function getQuizResults(): QuizResult[] {
  const results = getItemSafe<QuizResult[]>(QUIZ_RESULTS_KEY, []);
  if (!Array.isArray(results)) return [];
  return results.sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
}

export function saveQuizResult(result: QuizResult): boolean {
  const results = getQuizResults();
  const updated = [result, ...results];
  return setItemSafe(QUIZ_RESULTS_KEY, updated).success;
}

export function deleteQuizResult(id: string): boolean {
  const results = getQuizResults();
  const filtered = results.filter((r) => r.id !== id);
  return setItemSafe(QUIZ_RESULTS_KEY, filtered).success;
}

export function deleteMultipleQuizResults(ids: string[]): boolean {
  const set = new Set(ids);
  const results = getQuizResults();
  const filtered = results.filter((r) => !set.has(r.id));
  return setItemSafe(QUIZ_RESULTS_KEY, filtered).success;
}

export function clearAllQuizResults(): boolean {
  return setItemSafe(QUIZ_RESULTS_KEY, []).success;
}

/**
 * SETTINGS API
 */
export function getAppSettings(): AppSettings {
  return getItemSafe<AppSettings>(SETTINGS_KEY, DEFAULT_SETTINGS);
}

export function saveAppSettings(settings: AppSettings): boolean {
  return setItemSafe(SETTINGS_KEY, settings).success;
}

/**
 * ACTIVE QUIZ SESSION API
 */
export function getActiveQuizSession(): ActiveQuizSession | null {
  const session = getItemSafe<ActiveQuizSession | null>(ACTIVE_SESSION_KEY, null);
  if (!session || typeof session !== 'object' || !session.sessionId) {
    return null;
  }

  if (session.isTimerRunning && session.timerStartedAt) {
    const elapsedSeconds = Math.floor((Date.now() - session.timerStartedAt) / 1000);
    const restoredTime = session.timerBaseTimeLeft - elapsedSeconds;

    if (restoredTime <= 0) {
      session.timeLeft = 0;
      session.isTimeUp = true;
      session.isTimerRunning = false;
    } else {
      session.timeLeft = restoredTime;
      session.isTimeUp = false;
      session.isTimerRunning = true;
    }
  }

  return session;
}

export function saveActiveQuizSession(session: ActiveQuizSession): boolean {
  const updatedSession: ActiveQuizSession = {
    ...session,
    lastSavedAt: new Date().toISOString(),
  };
  return setItemSafe(ACTIVE_SESSION_KEY, updatedSession).success;
}

export function clearActiveQuizSession(): boolean {
  try {
    localStorage.removeItem(ACTIVE_SESSION_KEY);
    return true;
  } catch (err) {
    console.error('Failed to clear active session', err);
    return false;
  }
}

/**
 * UNIFIED QUESTION SEARCH ACROSS ALL QUIZ SETS
 */
export interface QuestionSearchQuery {
  searchText?: string;
  grade?: string;
  subject?: string;
  unit?: string;
  difficulty?: string;
  type?: string;
  favoriteOnly?: boolean;
}

export interface SearchedQuestionItem {
  question: Question;
  parentSetId: string;
  parentSetTitle: string;
  parentSetGrade?: string;
  parentSetSubject?: string;
}

export function searchQuestionsAcrossSets(query: QuestionSearchQuery): SearchedQuestionItem[] {
  const sets = getQuizSets();
  const results: SearchedQuestionItem[] = [];

  const textTerm = (query.searchText || '').trim().toLowerCase();

  sets.forEach((set) => {
    set.questions.forEach((q) => {
      // 1. Text Search (question text, subject, unit, tags, explanation)
      if (textTerm) {
        const matchesText = q.text.toLowerCase().includes(textTerm);
        const matchesSubject = (q.subject || set.subject || '').toLowerCase().includes(textTerm);
        const matchesUnit = (q.unit || set.unit || '').toLowerCase().includes(textTerm);
        const matchesTags = (q.tags || set.tags || []).some((t) => t.toLowerCase().includes(textTerm));
        const matchesExplanation = (q.explanation || '').toLowerCase().includes(textTerm);

        if (!matchesText && !matchesSubject && !matchesUnit && !matchesTags && !matchesExplanation) {
          return;
        }
      }

      // 2. Grade Filter
      if (query.grade && query.grade !== '전체') {
        const qGrade = q.grade || set.grade;
        if (qGrade !== query.grade) return;
      }

      // 3. Subject Filter
      if (query.subject && query.subject !== '전체') {
        const qSub = q.subject || set.subject;
        if (qSub !== query.subject) return;
      }

      // 4. Difficulty Filter
      if (query.difficulty && query.difficulty !== '전체') {
        if (q.difficulty !== query.difficulty) return;
      }

      // 5. Question Type Filter
      if (query.type && query.type !== '전체') {
        if (q.type !== query.type) return;
      }

      // 6. Favorite Filter
      if (query.favoriteOnly) {
        if (!q.isFavorite) return;
      }

      results.push({
        question: q,
        parentSetId: set.id,
        parentSetTitle: set.title,
        parentSetGrade: set.grade,
        parentSetSubject: set.subject,
      });
    });
  });

  return results;
}

/**
 * C-2 & C-4: FULL BACKUP & RESTORE UTILITIES
 */
export function exportFullDataBackupJSON(): void {
  const sets = getQuizSets();
  const results = getQuizResults();
  const settings = getAppSettings();

  const payload: FullBackupPayload = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    appName: '형성평가·퀴즈 진행판',
    quizSets: sets,
    quizResults: results,
    settings,
  };

  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(payload, null, 2));
  const link = document.createElement('a');
  link.setAttribute('href', dataStr);
  const dateStr = new Date().toISOString().slice(0, 10);
  link.setAttribute('download', `퀴즈진행판_전체백업_${dateStr}.json`);
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/**
 * C-3 & C-4: Data Migration & Safe Restore
 */
export function migrateData(parsed: any): FullBackupPayload {
  const version = typeof parsed?.schemaVersion === 'number' ? parsed.schemaVersion : 1;

  let rawSets = Array.isArray(parsed?.quizSets) ? parsed.quizSets : Array.isArray(parsed) ? parsed : [];
  let rawResults = Array.isArray(parsed?.quizResults) ? parsed.quizResults : [];
  let settings = parsed?.settings || DEFAULT_SETTINGS;

  if (version < 3) {
    // Perform migrations for older versions if needed
    rawSets = rawSets.map((s: any) => ({
      ...s,
      grade: s.grade || undefined,
      subject: s.subject || undefined,
      unit: s.unit || undefined,
      tags: Array.isArray(s.tags) ? s.tags : [],
    }));
  }

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: parsed?.exportedAt || new Date().toISOString(),
    appName: '형성평가·퀴즈 진행판',
    quizSets: rawSets,
    quizResults: rawResults,
    settings,
  };
}

export function restoreFullDataFromJSON(
  jsonString: string,
  mode: 'merge' | 'replace'
): { success: boolean; message: string; importedSetsCount?: number; importedResultsCount?: number } {
  try {
    const parsed = JSON.parse(jsonString);

    if (!parsed || typeof parsed !== 'object') {
      return { success: false, message: '올바른 JSON 백업 파일이 아닙니다.' };
    }

    const payload = migrateData(parsed);

    if (!Array.isArray(payload.quizSets)) {
      return { success: false, message: '백업 파일 내에 문제 세트 데이터(quizSets)가 존재하지 않습니다.' };
    }

    if (mode === 'replace') {
      // Re-assign IDs defensively to avoid any internal duplicate IDs
      const remappedSets: QuizSet[] = payload.quizSets.map((qs) => ({
        ...qs,
        id: generateId('set'),
        questions: (qs.questions || []).map((q) => {
          const qId = generateId('q');
          let options = undefined;
          if (q.type === 'multiple_choice' && Array.isArray(q.options)) {
            const optMap = new Map<string, string>();
            options = q.options.map((opt) => {
              const newOptId = generateId('opt');
              if (opt.id) optMap.set(opt.id, newOptId);
              return { id: newOptId, text: opt.text || '보기' };
            });
            let corr = q.correctAnswer;
            if (optMap.has(corr)) corr = optMap.get(corr)!;
            else if (options[0]) corr = options[0].id;

            return { ...q, id: qId, options, correctAnswer: corr };
          }
          return { ...q, id: qId };
        }),
      }));

      const setRes = setItemSafe(QUIZ_SETS_KEY, remappedSets);
      const resRes = setItemSafe(QUIZ_RESULTS_KEY, payload.quizResults || []);
      if (payload.settings) setItemSafe(SETTINGS_KEY, payload.settings);

      validateAndCleanData();

      if (!setRes.success || !resRes.success) {
        return { success: false, message: '복원 중 저장 공간(LocalStorage)이 부족합니다.' };
      }

      return {
        success: true,
        message: '전체 데이터 교체 복원이 완료되었습니다.',
        importedSetsCount: remappedSets.length,
        importedResultsCount: (payload.quizResults || []).length,
      };
    } else {
      // MERGE MODE: Keep existing, re-key imported items to prevent collisions
      const existingSets = getQuizSets();
      const existingResults = getQuizResults();

      const newSetsToAppend: QuizSet[] = payload.quizSets.map((qs) => ({
        ...qs,
        id: generateId('imported_set'),
        title: `${qs.title} (복원됨)`,
        questions: (qs.questions || []).map((q) => {
          const qId = generateId('q');
          let options = undefined;
          if (q.type === 'multiple_choice' && Array.isArray(q.options)) {
            const optMap = new Map<string, string>();
            options = q.options.map((opt) => {
              const newOptId = generateId('opt');
              if (opt.id) optMap.set(opt.id, newOptId);
              return { id: newOptId, text: opt.text || '보기' };
            });
            let corr = q.correctAnswer;
            if (optMap.has(corr)) corr = optMap.get(corr)!;
            else if (options[0]) corr = options[0].id;

            return { ...q, id: qId, options, correctAnswer: corr };
          }
          return { ...q, id: qId };
        }),
      }));

      const newResultsToAppend: QuizResult[] = (payload.quizResults || []).map((r) => ({
        ...r,
        id: generateId('imported_res'),
      }));

      const mergedSets = [...newSetsToAppend, ...existingSets];
      const mergedResults = [...newResultsToAppend, ...existingResults];

      const setRes = setItemSafe(QUIZ_SETS_KEY, mergedSets);
      const resRes = setItemSafe(QUIZ_RESULTS_KEY, mergedResults);

      validateAndCleanData();

      if (!setRes.success || !resRes.success) {
        return { success: false, message: '병합 복원 중 저장 공간이 부족하여 실패하였습니다.' };
      }

      return {
        success: true,
        message: '데이터 병합 복원이 완료되었습니다.',
        importedSetsCount: newSetsToAppend.length,
        importedResultsCount: newResultsToAppend.length,
      };
    }
  } catch (err) {
    return { success: false, message: '백업 파일을 읽는 중 오류가 발생했습니다. (JSON 형식 오류)' };
  }
}

/**
 * RESET AND CLEAR FUNCTIONS
 */
export function clearAllData(): boolean {
  try {
    localStorage.removeItem(QUIZ_SETS_KEY);
    localStorage.removeItem(QUIZ_RESULTS_KEY);
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(ACTIVE_SESSION_KEY);
    // Re-seed sample
    validateAndCleanData();
    return true;
  } catch (err) {
    console.error('Failed to clear all data', err);
    return false;
  }
}

/**
 * LEGACY EXPORT / IMPORT (Single QuizSet)
 */
export function exportQuizSetAsJSON(quizSet: QuizSet): void {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(quizSet, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  const safeFilename = quizSet.title.replace(/[^a-zA-Z0-9가-힣]/g, '_') || 'quiz_set';
  downloadAnchor.setAttribute('download', `${safeFilename}_문제세트.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export interface ImportResult {
  success: boolean;
  message: string;
  quizSet?: QuizSet;
}

export function importQuizSetFromJSON(jsonString: string): ImportResult {
  try {
    const parsed = JSON.parse(jsonString);

    if (!parsed || typeof parsed !== 'object') {
      return { success: false, message: '올바른 JSON 객체가 아닙니다.' };
    }

    if (!parsed.title || typeof parsed.title !== 'string') {
      return { success: false, message: '올바른 문제 세트 파일이 아닙니다. (제목 없음)' };
    }

    if (!Array.isArray(parsed.questions)) {
      return { success: false, message: '올바른 문제 세트 파일이 아닙니다. (문제 목록 없음)' };
    }

    const now = new Date().toISOString();
    const newQuizSet: QuizSet = {
      id: generateId('imported'),
      title: `${parsed.title} (가져옴)`,
      description: parsed.description || '',
      shuffleQuestions: Boolean(parsed.shuffleQuestions),
      defaultTimeLimit: typeof parsed.defaultTimeLimit === 'number' ? parsed.defaultTimeLimit : 30,
      createdAt: now,
      updatedAt: now,
      grade: typeof parsed.grade === 'string' ? parsed.grade : undefined,
      subject: typeof parsed.subject === 'string' ? parsed.subject : undefined,
      unit: typeof parsed.unit === 'string' ? parsed.unit : undefined,
      tags: Array.isArray(parsed.tags) ? parsed.tags : [],
      questions: parsed.questions.map((q: any, idx: number) => {
        const qId = generateId('q');
        let options = undefined;

        if (q.type === 'multiple_choice' && Array.isArray(q.options)) {
          const optIdMap = new Map<string, string>();
          options = q.options.map((opt: any, optIdx: number) => {
            const newOptId = generateId('opt');
            if (opt.id) optIdMap.set(opt.id, newOptId);
            return {
              id: newOptId,
              text: opt.text || `보기 ${optIdx + 1}`,
            };
          });

          let corr = q.correctAnswer;
          if (optIdMap.has(corr)) {
            corr = optIdMap.get(corr)!;
          } else if (options[0]) {
            corr = options[0].id;
          }

          return {
            id: qId,
            type: 'multiple_choice' as QuestionType,
            text: q.text || `문제 ${idx + 1}`,
            options,
            correctAnswer: corr,
            explanation: q.explanation || '',
            image: q.image || undefined,
            timeLimit: typeof q.timeLimit === 'number' ? q.timeLimit : 30,
            grade: q.grade,
            subject: q.subject,
            unit: q.unit,
            difficulty: q.difficulty || '보통',
            tags: Array.isArray(q.tags) ? q.tags : [],
          };
        }

        return {
          id: qId,
          type: q.type === 'ox' ? 'ox' : q.type === 'short_answer' ? 'short_answer' : 'multiple_choice',
          text: q.text || `문제 ${idx + 1}`,
          correctAnswer: q.correctAnswer || (q.type === 'ox' ? 'O' : '정답'),
          explanation: q.explanation || '',
          image: q.image || undefined,
          timeLimit: typeof q.timeLimit === 'number' ? q.timeLimit : 30,
          grade: q.grade,
          subject: q.subject,
          unit: q.unit,
          difficulty: q.difficulty || '보통',
          tags: Array.isArray(q.tags) ? q.tags : [],
        };
      }),
    };

    const saved = saveQuizSet(newQuizSet);
    if (!saved.success) {
      return { success: false, message: '저장 공간(LocalStorage)이 부족하여 가져오지 못했습니다.' };
    }

    return { success: true, message: '문제 세트를 성공적으로 가져왔습니다!', quizSet: newQuizSet };
  } catch (err) {
    return { success: false, message: '올바른 문제 세트 파일이 아닙니다. (JSON 형식이 맞지 않음)' };
  }
}
