import React, { useState, useEffect, useRef } from 'react';
import {
  QuizSet,
  Question,
  Team,
  QuizResult,
  QuestionResultRecord,
  ActiveQuizSession,
  QuestionProgressStatus,
  QuestionManualResponse,
  FontSizeOption,
} from '../types/quiz';
import {
  saveActiveQuizSession,
  clearActiveQuizSession,
} from '../utils/storage';
import { ResponseRecorderPanel } from './ResponseRecorderPanel';
import { ShortcutsHelpModal } from './ShortcutsHelpModal';
import { QuestionJumpDrawerModal } from './QuestionJumpDrawerModal';
import { ImageLightboxModal } from './ImageLightboxModal';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  X,
  Plus,
  Minus,
  Sparkles,
  Undo2,
  CheckCircle2,
  Keyboard,
  List,
  ChevronDown,
  ChevronUp,
  BarChart2,
  ZoomIn,
  Type,
  RotateCcw,
} from 'lucide-react';

interface RunQuizScreenProps {
  quizSet: QuizSet;
  questions: Question[]; // Ordered or shuffled
  isTeamMode: boolean;
  initialTeams: Team[];
  restoredSession?: ActiveQuizSession | null;
  onFinishQuiz: (result: QuizResult) => void;
  onExitQuiz: () => void;
  onShowToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export const RunQuizScreen: React.FC<RunQuizScreenProps> = ({
  quizSet,
  questions,
  isTeamMode,
  initialTeams,
  restoredSession,
  onFinishQuiz,
  onExitQuiz,
  onShowToast,
}) => {
  // 1. Initial State Initialization (Support Restored Session if provided)
  const [currentIndex, setCurrentIndex] = useState<number>(
    restoredSession ? restoredSession.currentIndex : 0
  );
  const currentQuestion = questions[currentIndex];

  // Timer states
  const [timeLeft, setTimeLeft] = useState<number>(
    restoredSession?.timeLeft ?? (currentQuestion?.timeLimit || 0)
  );
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(
    restoredSession?.isTimerRunning ?? false
  );
  const [isTimeUp, setIsTimeUp] = useState<boolean>(false);

  // Reveal Answer state
  const [isAnswerRevealed, setIsAnswerRevealed] = useState<boolean>(
    restoredSession?.isAnswerRevealed ?? false
  );

  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Exit confirm modal state
  const [showExitModal, setShowExitModal] = useState<boolean>(false);

  // Team scores & Undo stack
  const [teams, setTeams] = useState<Team[]>(
    restoredSession?.teams || initialTeams
  );
  const [scoreHistory, setScoreHistory] = useState<Team[][]>(
    restoredSession?.scoreHistory || []
  );

  // Collapsible Team Panel
  const [isTeamPanelCollapsed, setIsTeamPanelCollapsed] = useState<boolean>(
    restoredSession?.isTeamPanelCollapsed ?? false
  );

  // Font Size (small, medium, large)
  const [fontSize, setFontSize] = useState<FontSizeOption>(
    restoredSession?.fontSize || 'medium'
  );

  // Question Progress Status map
  const [progressStatuses, setProgressStatuses] = useState<
    Record<string, QuestionProgressStatus>
  >(() => {
    if (restoredSession?.progressStatuses) return restoredSession.progressStatuses;
    const initial: Record<string, QuestionProgressStatus> = {};
    questions.forEach((q, i) => {
      initial[q.id] = i === 0 ? 'in_progress' : 'not_started';
    });
    return initial;
  });

  // Manual Response record map
  const [questionResponses, setQuestionResponses] = useState<
    Record<string, QuestionManualResponse>
  >(restoredSession?.questionResponses || {});

  // Modals & Panels
  const [isShortcutsHelpOpen, setIsShortcutsHelpOpen] = useState(false);
  const [isJumpDrawerOpen, setIsJumpDrawerOpen] = useState(false);
  const [isResponsePanelOpen, setIsResponsePanelOpen] = useState(false);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);

  // Start time record
  const startTimeRef = useRef<string>(
    restoredSession?.startedAt || new Date().toISOString()
  );

  // Reset timer & reveal state whenever current question changes
  useEffect(() => {
    if (!currentQuestion) return;

    // Check if coming from manual jump or prev/next
    const limit = currentQuestion.timeLimit;
    setTimeLeft(limit);
    setIsTimeUp(false);
    setIsAnswerRevealed(false);

    // Auto-start timer if question has timeLimit > 0
    if (limit > 0) {
      setIsTimerRunning(true);
    } else {
      setIsTimerRunning(false);
    }

    // Update status to in_progress if not already completed
    setProgressStatuses((prev) => {
      if (prev[currentQuestion.id] === 'completed') return prev;
      return { ...prev, [currentQuestion.id]: 'in_progress' };
    });
  }, [currentIndex, currentQuestion]);

  // Update status to completed when answer revealed
  useEffect(() => {
    if (isAnswerRevealed && currentQuestion) {
      setProgressStatuses((prev) => ({
        ...prev,
        [currentQuestion.id]: 'completed',
      }));
    }
  }, [isAnswerRevealed, currentQuestion]);

  // Auto-Save Active Session to LocalStorage on State Changes
  useEffect(() => {
    const sessionData: ActiveQuizSession = {
      sessionId: `session_${quizSet.id}`,
      quizSetId: quizSet.id,
      quizSetTitle: quizSet.title,
      startedAt: startTimeRef.current,
      lastSavedAt: new Date().toISOString(),
      lastUpdatedAt: new Date().toISOString(),
      currentIndex,
      questionOrder: questions,
      shuffleQuestions: quizSet.shuffleQuestions,
      isTeamMode,
      teamNames: teams.map((t) => t.name),
      teams,
      isAnswerRevealed,
      isTimerRunning,
      timeLeft,
      totalTimeLimit: currentQuestion?.timeLimit || quizSet.defaultTimeLimit || 30,
      timerStartedAt: isTimerRunning ? Date.now() : null,
      timerBaseTimeLeft: timeLeft,
      isTimeUp: timeLeft === 0,
      questionResponses,
      progressStatuses,
      scoreHistory,
      fontSize,
      isTeamPanelCollapsed,
    };

    saveActiveQuizSession(sessionData);
  }, [
    currentIndex,
    timeLeft,
    isTimerRunning,
    isAnswerRevealed,
    teams,
    scoreHistory,
    questionResponses,
    progressStatuses,
    fontSize,
    isTeamPanelCollapsed,
    quizSet.id,
    quizSet.title,
    questions,
    isTeamMode,
  ]);

  // Timer countdown interval effect
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (isTimerRunning && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            setIsTimeUp(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isTimerRunning, timeLeft]);

  // Fullscreen change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Keyboard Shortcuts Listener (D-1)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts if user is typing inside an input/textarea
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      // Shortcut Keys
      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          if (currentIndex > 0) setCurrentIndex((prev) => prev - 1);
          break;
        case 'ArrowRight':
          e.preventDefault();
          if (currentIndex < questions.length - 1) setCurrentIndex((prev) => prev + 1);
          break;
        case ' ':
          e.preventDefault();
          if (currentQuestion && currentQuestion.timeLimit > 0) {
            setIsTimerRunning((prev) => !prev);
          }
          break;
        case 'r':
        case 'R':
        case 'ㄱ':
          e.preventDefault();
          if (currentQuestion) {
            setTimeLeft(currentQuestion.timeLimit);
            setIsTimerRunning(currentQuestion.timeLimit > 0);
            setIsTimeUp(false);
          }
          break;
        case 'a':
        case 'A':
        case 'ㅁ':
          e.preventDefault();
          setIsAnswerRevealed((prev) => !prev);
          break;
        case 'f':
        case 'F':
        case 'ㄹ':
          e.preventDefault();
          toggleFullscreen();
          break;
        case '?':
          e.preventDefault();
          setIsShortcutsHelpOpen((prev) => !prev);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, questions.length, currentQuestion]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {
        setIsFullscreen(true);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {
          setIsFullscreen(false);
        });
      }
    }
  };

  // Timer Handlers
  const handleStartTimer = () => setIsTimerRunning(true);
  const handlePauseTimer = () => setIsTimerRunning(false);
  const handleResetTimer = () => {
    if (currentQuestion) {
      setTimeLeft(currentQuestion.timeLimit);
      setIsTimerRunning(currentQuestion.timeLimit > 0);
      setIsTimeUp(false);
    }
  };

  // Team Score Handlers with Undo Stack
  const handleUpdateScore = (teamId: string, delta: number) => {
    setScoreHistory((prev) => [...prev, teams]);
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, score: t.score + delta } : t))
    );
  };

  const handleUndoScore = () => {
    if (scoreHistory.length === 0) return;
    const previous = scoreHistory[scoreHistory.length - 1];
    setTeams(previous);
    setScoreHistory((prev) => prev.slice(0, prev.length - 1));
    onShowToast('점수가 이전으로 복구되었습니다.', 'info');
  };

  // Navigation between questions
  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  // Jump to Question
  const handleJumpToQuestion = (targetIndex: number) => {
    if (targetIndex >= 0 && targetIndex < questions.length) {
      setCurrentIndex(targetIndex);
    }
  };

  // Save Manual Response for Current Question
  const handleSaveQuestionResponse = (resp: QuestionManualResponse) => {
    if (!currentQuestion) return;
    setQuestionResponses((prev) => ({
      ...prev,
      [currentQuestion.id]: resp,
    }));
    onShowToast('응답 현황이 기록되었습니다.', 'success');
  };

  // Finish Quiz Handler
  const handleConfirmFinish = () => {
    clearActiveQuizSession();

    const endedAt = new Date().toISOString();

    const questionResultsRecords: QuestionResultRecord[] = questions.map((q, idx) => {
      const rawResp = questionResponses[q.id];
      let safeManualResp = undefined;

      if (rawResp && rawResp.totalResponses > 0) {
        const tot = rawResp.totalResponses;
        const corr = rawResp.correctCount !== undefined ? rawResp.correctCount : 0;
        const rate = tot > 0 ? Math.round((corr / tot) * 100) : undefined;

        let countsMap: Record<string, number> | undefined = undefined;
        if (rawResp.optionCounts) {
          countsMap = {};
          Object.entries(rawResp.optionCounts).forEach(([k, v]) => {
            const numVal = Number(v) || 0;
            if (q.type === 'multiple_choice' && q.options) {
              const optObj = q.options.find((o) => o.id === k);
              const label = optObj ? optObj.text : k;
              countsMap![label] = numVal;
            } else {
              countsMap![k] = numVal;
            }
          });
        }

        safeManualResp = {
          totalRespondents: tot,
          correctCount: corr,
          correctRate: rate,
          counts: countsMap,
          shortAnswers: rawResp.shortAnswers,
        };
      }

      return {
        questionId: q.id,
        questionNumber: idx + 1,
        questionText: q.text,
        type: q.type,
        correctAnswer:
          q.type === 'multiple_choice'
            ? q.options?.find((o) => o.id === q.correctAnswer)?.text || q.correctAnswer
            : q.correctAnswer,
        explanation: q.explanation,
        manualResponse: safeManualResp,
        status: progressStatuses[q.id] || 'completed',
      };
    });

    const result: QuizResult = {
      id: `res_${Date.now()}`,
      quizSetId: quizSet.id,
      quizSetTitle: quizSet.title,
      startedAt: startTimeRef.current,
      endedAt,
      totalQuestions: questions.length,
      completedQuestions: currentIndex + 1,
      questionOrder: questions.map((q) => q.id),
      isTeamMode,
      teamScores: isTeamMode ? teams : undefined,
      questionResults: questionResultsRecords,
      grade: quizSet.grade,
      subject: quizSet.subject,
      unit: quizSet.unit,
    };

    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }

    onFinishQuiz(result);
  };

  const handleConfirmExitWithoutSaving = () => {
    clearActiveQuizSession();
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onExitQuiz();
  };

  const totalTimeLimit = currentQuestion?.timeLimit || 0;

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'multiple_choice':
        return '객관식 문제';
      case 'ox':
        return 'OX 퀴즈';
      case 'short_answer':
        return '단답형 문제';
      default:
        return '형성평가 문제';
    }
  };

  // Font size classes helper
  const getQuestionFontSizeClass = () => {
    switch (fontSize) {
      case 'small':
        return 'text-xl sm:text-2xl md:text-3xl';
      case 'large':
        return 'text-3xl sm:text-4xl md:text-5xl';
      default:
        return 'text-2xl sm:text-3xl md:text-4xl';
    }
  };

  const getOptionFontSizeClass = () => {
    switch (fontSize) {
      case 'small':
        return 'text-base sm:text-lg';
      case 'large':
        return 'text-xl sm:text-2xl';
      default:
        return 'text-lg sm:text-xl';
    }
  };

  if (!currentQuestion) return null;

  // SVG stroke-dashoffset calculation for circular timer ring (radius = 60, circumference = 2 * PI * 60 ≈ 377)
  const strokeDashoffset =
    totalTimeLimit > 0 ? 377 - 377 * (timeLeft / totalTimeLimit) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-white text-slate-900 flex flex-col overflow-hidden font-sans select-none">
      {/* 1. EDITORIAL HEADER */}
      <header className="h-16 border-b border-slate-100 px-4 sm:px-8 flex items-center justify-between bg-white z-10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 text-white font-bold px-3 py-1 rounded-lg text-xs tracking-wider font-mono">
            LIVE
          </div>
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 font-serif">
            형성평가·퀴즈 진행판{' '}
            <span className="text-slate-400 font-normal ml-2 hidden md:inline text-sm">
              | {quizSet.title}
            </span>
          </h1>
        </div>

        {/* Toolbar controls */}
        <div className="flex items-center gap-2">
          {/* Font size control */}
          <div className="hidden sm:flex items-center bg-slate-100 rounded-xl p-1 border border-slate-200/60">
            <button
              onClick={() => setFontSize('small')}
              className={`px-2 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                fontSize === 'small'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="글자 작게"
            >
              A-
            </button>
            <button
              onClick={() => setFontSize('medium')}
              className={`px-2 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                fontSize === 'medium'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="글자 보통"
            >
              A
            </button>
            <button
              onClick={() => setFontSize('large')}
              className={`px-2 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                fontSize === 'large'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="글자 크게"
            >
              A+
            </button>
          </div>

          {/* Response Recorder button */}
          <button
            onClick={() => setIsResponsePanelOpen(true)}
            className="px-3 py-1.5 text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
            title="학생 응답 집계"
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">응답 기록</span>
          </button>

          {/* Shortcuts button */}
          <button
            onClick={() => setIsShortcutsHelpOpen(true)}
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
            title="단축키 안내 (?)"
          >
            <Keyboard className="w-4 h-4" />
          </button>

          {/* Fullscreen toggle */}
          <button
            onClick={toggleFullscreen}
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors hidden sm:flex items-center justify-center cursor-pointer"
            title={isFullscreen ? '화면 축소 (F)' : '전체 화면 (F)'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Exit Quiz button */}
          <button
            onClick={() => setShowExitModal(true)}
            className="px-3.5 py-1.5 text-xs font-bold border border-slate-200 rounded-xl hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors text-slate-700 cursor-pointer"
          >
            나가기
          </button>
        </div>
      </header>

      {/* 2. MAIN SECTION: QUESTION CONTENT + RIGHT SIDEBAR */}
      <main className="flex-1 flex overflow-hidden">
        {/* LEFT QUESTION SECTION */}
        <section className="flex-1 p-6 sm:p-10 flex flex-col overflow-y-auto">
          {/* Question Counter Header & Drawer Trigger */}
          <div className="mb-6 flex items-center justify-between">
            <button
              onClick={() => setIsJumpDrawerOpen(true)}
              className="group flex items-center gap-2 hover:bg-indigo-50 px-3 py-1.5 rounded-xl border border-transparent hover:border-indigo-100 transition-all cursor-pointer"
              title="문제 목록 및 바로이동"
            >
              <span className="text-indigo-600 font-mono font-black text-xl sm:text-2xl tracking-wider">
                {String(currentIndex + 1).padStart(2, '0')}{' '}
                <span className="text-slate-300 font-normal">/</span>{' '}
                {String(questions.length).padStart(2, '0')}
              </span>
              <List className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
            </button>

            {/* Quick response stats pill if recorded */}
            {questionResponses[currentQuestion.id] && (
              <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  응답 기록 완료 (총 {questionResponses[currentQuestion.id].totalRespondents}명)
                </span>
              </div>
            )}
          </div>

          {/* Question Text & Media */}
          <div className="flex-1 flex flex-col justify-center max-w-4xl mx-auto w-full">
            <div className="mb-6 sm:mb-8">
              <span className="inline-block px-3 py-1 bg-slate-100 text-slate-600 rounded-md text-xs font-bold uppercase tracking-widest mb-3 border border-slate-200/60">
                {getTypeLabel(currentQuestion.type)}
              </span>
              <h2
                className={`font-bold leading-tight text-slate-900 font-serif ${getQuestionFontSizeClass()}`}
              >
                {currentQuestion.text}
              </h2>
            </div>

            {/* Image attachments with Click-to-Zoom Lightbox */}
            {currentQuestion.image && (
              <div
                onClick={() => setLightboxImageUrl(currentQuestion.image || null)}
                className="mb-8 max-h-[30vh] overflow-hidden rounded-2xl border-2 border-slate-100 bg-slate-50 p-2 max-w-xl cursor-zoom-in relative group transition-all hover:border-indigo-200"
                title="이미지 크게 보기"
              >
                <img
                  src={currentQuestion.image}
                  alt="문제 이미지"
                  className="max-h-[28vh] max-w-full object-contain mx-auto rounded-xl"
                />
                <div className="absolute inset-0 bg-slate-900/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-2xl">
                  <span className="bg-slate-900/80 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 backdrop-blur-xs">
                    <ZoomIn className="w-3.5 h-3.5" /> 클릭하여 확대
                  </span>
                </div>
              </div>
            )}

            {/* Answer & Options Display */}
            <div className="mt-2">
              {/* Multiple Choice Options */}
              {currentQuestion.type === 'multiple_choice' && currentQuestion.options && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {currentQuestion.options.map((opt, idx) => {
                    const isCorrect =
                      isAnswerRevealed && opt.id === currentQuestion.correctAnswer;
                    return (
                      <div
                        key={opt.id}
                        onClick={() => setIsAnswerRevealed(true)}
                        className={`group p-5 sm:p-6 border-2 rounded-2xl flex items-center gap-5 cursor-pointer transition-all ${
                          isCorrect
                            ? 'border-indigo-600 bg-indigo-50/90 shadow-xs'
                            : 'border-slate-100 hover:border-indigo-600 hover:bg-indigo-50/50'
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-bold font-mono text-base shrink-0 transition-colors ${
                            isCorrect
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-500 group-hover:bg-indigo-600 group-hover:text-white'
                          }`}
                        >
                          {idx + 1}
                        </div>
                        <div
                          className={`flex-1 ${getOptionFontSizeClass()} ${
                            isCorrect
                              ? 'text-indigo-950 font-bold'
                              : 'font-semibold text-slate-800'
                          }`}
                        >
                          {opt.text}
                        </div>
                        {isCorrect && (
                          <div className="ml-auto bg-indigo-600 text-white text-xs font-bold px-2.5 py-1 rounded-full shrink-0">
                            정답
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* OX Options */}
              {currentQuestion.type === 'ox' && (
                <div className="grid grid-cols-2 gap-6 max-w-xl">
                  {['O', 'X'].map((val) => {
                    const isCorrect =
                      isAnswerRevealed && val === currentQuestion.correctAnswer;
                    return (
                      <div
                        key={val}
                        onClick={() => setIsAnswerRevealed(true)}
                        className={`group p-8 sm:p-10 border-2 rounded-2xl flex flex-col items-center justify-center gap-3 cursor-pointer transition-all ${
                          isCorrect
                            ? 'border-indigo-600 bg-indigo-50/90 shadow-xs'
                            : 'border-slate-100 hover:border-indigo-600 hover:bg-indigo-50/50'
                        }`}
                      >
                        <span
                          className={`text-5xl sm:text-6xl font-black ${
                            isCorrect ? 'text-indigo-600' : 'text-slate-800'
                          }`}
                        >
                          {val}
                        </span>
                        {isCorrect && (
                          <span className="text-indigo-700 font-bold text-xs uppercase tracking-widest mt-1 bg-indigo-100 px-3 py-1 rounded-full">
                            정답
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Short Answer */}
              {currentQuestion.type === 'short_answer' && (
                <div className="max-w-xl">
                  {isAnswerRevealed ? (
                    <div className="p-8 border-2 border-indigo-600 bg-indigo-50/80 rounded-2xl text-center animate-fade-in shadow-xs">
                      <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest block mb-2 font-mono">
                        정답
                      </span>
                      <p className="text-3xl sm:text-4xl font-serif font-bold text-indigo-950">
                        {currentQuestion.correctAnswer}
                      </p>
                    </div>
                  ) : (
                    <div
                      onClick={() => setIsAnswerRevealed(true)}
                      className="p-8 border-2 border-dashed border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/30 rounded-2xl text-center text-slate-400 hover:text-slate-600 font-medium cursor-pointer transition-all"
                    >
                      하단의 [정답 보기] 버튼을 누르거나 [A] 키를 누르면 정답이 공개됩니다.
                    </div>
                  )}
                </div>
              )}

              {/* Explanation Card when Revealed */}
              {isAnswerRevealed && currentQuestion.explanation && (
                <div className="mt-8 p-6 bg-indigo-50/40 border border-indigo-100 rounded-2xl animate-fade-in max-w-3xl">
                  <div className="flex items-center gap-2 text-indigo-700 font-bold text-xs uppercase tracking-wider mb-2">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>해설 및 참고 내용</span>
                  </div>
                  <p className="text-slate-800 text-base leading-relaxed font-serif">
                    {currentQuestion.explanation}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* RIGHT SIDEBAR (Timer Ring & Real-time Team Scores) */}
        <aside className="w-80 border-l border-slate-100 bg-slate-50/30 flex flex-col shrink-0 overflow-y-auto">
          {/* Circular Timer Section */}
          <div className="p-6 flex flex-col items-center border-b border-slate-100 shrink-0">
            {totalTimeLimit > 0 ? (
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg className="absolute inset-0 w-full h-full -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="60"
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="8"
                  ></circle>
                  <circle
                    cx="64"
                    cy="64"
                    r="60"
                    fill="none"
                    stroke={timeLeft <= 5 && timeLeft > 0 ? '#E11D48' : '#4F46E5'}
                    strokeWidth="8"
                    strokeDasharray="377"
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-1000"
                  ></circle>
                </svg>
                <span
                  className={`text-4xl font-black font-mono ${
                    timeLeft <= 5 && timeLeft > 0
                      ? 'text-rose-600 animate-pulse'
                      : 'text-slate-800'
                  }`}
                >
                  {timeLeft}
                </span>
              </div>
            ) : (
              <div className="w-28 h-28 rounded-full border-4 border-slate-200 flex flex-col items-center justify-center bg-white text-slate-400 font-bold text-xs">
                <span>제한시간</span>
                <span className="text-base text-slate-700 font-extrabold">없음</span>
              </div>
            )}

            <div className="flex items-center gap-2 mt-4">
              <button
                onClick={handleResetTimer}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer text-xs flex items-center gap-1 font-medium"
                title="타이머 초기화 (R)"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>초기화</span>
              </button>
            </div>
          </div>

          {/* Realtime Team Scoreboard or Quick Jump grid */}
          {isTeamMode && teams.length > 0 ? (
            <div className="flex-1 p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between mb-1 px-1">
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">
                  실시간 팀 점수판
                </h3>
                <button
                  onClick={() => setIsTeamPanelCollapsed(!isTeamPanelCollapsed)}
                  className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer font-medium"
                >
                  {isTeamPanelCollapsed ? (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" /> 펼치기
                    </>
                  ) : (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" /> 접기
                    </>
                  )}
                </button>
              </div>

              {!isTeamPanelCollapsed && (
                <div className="space-y-3 overflow-y-auto max-h-[380px] pr-1">
                  {teams.map((t) => (
                    <div
                      key={t.id}
                      className="bg-white p-4 rounded-2xl shadow-2xs border border-slate-200/80 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs text-slate-400 font-bold uppercase">{t.name}</p>
                        <p className="text-2xl font-black text-indigo-950 font-mono">{t.score}</p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleUpdateScore(t.id, -1)}
                          className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-600 flex items-center justify-center transition-colors font-bold cursor-pointer"
                          title="-1점"
                        >
                          <Minus className="w-4 h-4 stroke-[3]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateScore(t.id, 1)}
                          className="w-8 h-8 rounded-xl bg-indigo-100 hover:bg-indigo-200 text-indigo-700 flex items-center justify-center transition-colors font-bold cursor-pointer"
                          title="+1점"
                        >
                          <Plus className="w-4 h-4 stroke-[3]" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-auto pt-4 flex justify-between items-center px-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleUndoScore}
                  disabled={scoreHistory.length === 0}
                  className="text-xs font-medium text-slate-500 hover:text-indigo-600 flex items-center gap-1 disabled:opacity-30 disabled:hover:text-slate-500 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" /> 점수 실행 취소
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 p-5 flex flex-col gap-2">
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-2 px-1">
                문제 목록
              </h3>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const status = progressStatuses[q.id] || 'not_started';
                  const isCurrent = currentIndex === idx;

                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentIndex(idx)}
                      className={`h-9 rounded-xl font-mono font-bold text-xs transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-400'
                          : status === 'completed'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </main>

      {/* 3. EDITORIAL DARK FOOTER CONTROLS */}
      <footer className="h-24 bg-slate-900 flex items-center justify-between px-6 sm:px-8 shrink-0 text-white border-t border-slate-800">
        {/* Left: Previous Question */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentIndex === 0}
            className="flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 bg-white/10 text-white rounded-full hover:bg-white/20 disabled:opacity-30 disabled:hover:bg-white/10 transition-all cursor-pointer"
            title="이전 문제 (←)"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="text-white/40 font-mono text-xs sm:text-sm px-2 sm:px-4 hidden md:block">
            PREV (←)
          </div>
        </div>

        {/* Center: Timer toggle & Primary Action Button */}
        <div className="flex items-center gap-3 sm:gap-4">
          {totalTimeLimit > 0 && (
            <button
              type="button"
              onClick={isTimerRunning ? handlePauseTimer : handleStartTimer}
              className="px-5 sm:px-8 h-12 sm:h-14 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center gap-2 transition-all font-bold text-sm sm:text-base cursor-pointer"
            >
              {isTimerRunning ? '일시정지' : '타이머 시작 (Space)'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsAnswerRevealed((prev) => !prev)}
            className="px-6 sm:px-10 h-12 sm:h-14 bg-indigo-500 hover:bg-indigo-400 text-white rounded-full flex items-center justify-center gap-2.5 transition-all font-bold text-base sm:text-lg shadow-lg shadow-indigo-500/20 cursor-pointer shrink-0"
          >
            {isAnswerRevealed ? '정답 숨기기 (A)' : '정답 보기 (A)'}
          </button>
        </div>

        {/* Right: Next Question or Complete */}
        <div className="flex items-center gap-4">
          <div className="text-white/40 font-mono text-xs sm:text-sm px-2 sm:px-4 hidden md:block">
            {currentIndex < questions.length - 1 ? 'NEXT (→)' : 'FINISH'}
          </div>
          {currentIndex < questions.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 bg-white/10 text-white rounded-full hover:bg-white/20 transition-all cursor-pointer"
              title="다음 문제 (→)"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowExitModal(true)}
              className="flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 bg-indigo-500 text-white rounded-full hover:bg-indigo-400 transition-all cursor-pointer shadow-lg shadow-indigo-500/30"
              title="퀴즈 완료"
            >
              <CheckCircle2 className="w-6 h-6" />
            </button>
          )}
        </div>
      </footer>

      {/* Exit Confirmation Modal */}
      {showExitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 max-w-md w-full shadow-2xl text-center space-y-4">
            <h3 className="text-xl font-bold text-slate-900 font-serif">
              퀴즈 진행을 종료할까요?
            </h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              [결과 저장 및 종료]를 누르면 현재까지 기록된 점수와 응답이 저장되고 결과 화면으로 이동합니다.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowExitModal(false)}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                계속 진행하기
              </button>
              <button
                type="button"
                onClick={handleConfirmExitWithoutSaving}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-bold transition-colors cursor-pointer"
              >
                저장 안하고 나가기
              </button>
              <button
                type="button"
                onClick={handleConfirmFinish}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md transition-colors cursor-pointer"
              >
                결과 저장 및 종료
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Response Recorder Modal */}
      {currentQuestion && (
        <ResponseRecorderPanel
          isOpen={isResponsePanelOpen}
          onClose={() => setIsResponsePanelOpen(false)}
          question={currentQuestion}
          existingResponse={questionResponses[currentQuestion.id]}
          onSaveResponse={handleSaveQuestionResponse}
        />
      )}

      {/* Shortcuts Help Modal */}
      <ShortcutsHelpModal
        isOpen={isShortcutsHelpOpen}
        onClose={() => setIsShortcutsHelpOpen(false)}
      />

      {/* Question Jump Drawer Modal */}
      <QuestionJumpDrawerModal
        isOpen={isJumpDrawerOpen}
        onClose={() => setIsJumpDrawerOpen(false)}
        questions={questions}
        currentIndex={currentIndex}
        progressStatuses={progressStatuses}
        questionResponses={questionResponses}
        onSelectQuestion={handleJumpToQuestion}
      />

      {/* Image Lightbox Modal */}
      <ImageLightboxModal
        imageUrl={lightboxImageUrl}
        onClose={() => setLightboxImageUrl(null)}
      />
    </div>
  );
};
