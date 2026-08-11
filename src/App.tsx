import { useState, useEffect, useCallback } from 'react';
import { QuizSet, Question, Team, QuizResult, ActiveQuizSession } from './types/quiz';
import {
  getQuizSets,
  deleteQuizSet,
  duplicateQuizSet,
  getQuizResults,
  saveQuizResult,
  deleteQuizResult,
  clearAllQuizResults,
  importQuizSetFromJSON,
  exportQuizSetAsJSON,
  generateId,
  saveQuizSet,
  getActiveQuizSession,
  clearActiveQuizSession,
} from './utils/storage';

import { Navbar } from './components/Navbar';
import { HomeScreen } from './components/HomeScreen';
import { EditQuizSetScreen } from './components/EditQuizSetScreen';
import { PrepareQuizScreen } from './components/PrepareQuizScreen';
import { RunQuizScreen } from './components/RunQuizScreen';
import { QuizResultScreen } from './components/QuizResultScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { DataManagementModal } from './components/DataManagementModal';
import { Toast, ToastMessage } from './components/Toast';
import { ConfirmModal } from './components/ConfirmModal';

type ViewMode = 'HOME' | 'EDIT_SET' | 'PREPARE_QUIZ' | 'RUN_QUIZ' | 'QUIZ_RESULT' | 'HISTORY';

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('HOME');

  // Quiz Sets & Results state
  const [quizSets, setQuizSets] = useState<QuizSet[]>([]);
  const [quizResults, setQuizResults] = useState<QuizResult[]>([]);

  // Active session for recovery
  const [activeSession, setActiveSession] = useState<ActiveQuizSession | null>(null);
  const [restoredSessionData, setRestoredSessionData] = useState<ActiveQuizSession | null>(null);

  // Active Quiz Set & Session state
  const [activeQuizSet, setActiveQuizSet] = useState<QuizSet | null>(null);
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [activeIsTeamMode, setActiveIsTeamMode] = useState<boolean>(false);
  const [activeTeams, setActiveTeams] = useState<Team[]>([]);
  const [latestResult, setLatestResult] = useState<QuizResult | null>(null);

  // Data Management Modal state
  const [isDataManagementOpen, setIsDataManagementOpen] = useState<boolean>(false);

  // Toast & Modal state
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    variant?: 'danger' | 'primary';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const showToast = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({
      id: String(Date.now()),
      type,
      text,
    });
  }, []);

  // Initial load
  useEffect(() => {
    const loadedSets = getQuizSets();
    setQuizSets(loadedSets);

    const loadedResults = getQuizResults();
    setQuizResults(loadedResults);

    const savedSession = getActiveQuizSession();
    setActiveSession(savedSession);
  }, []);

  const refreshQuizSets = () => {
    setQuizSets(getQuizSets());
  };

  const refreshQuizResults = () => {
    setQuizResults(getQuizResults());
  };

  const refreshActiveSession = () => {
    setActiveSession(getActiveQuizSession());
  };

  // Resume active session
  const handleResumeActiveSession = () => {
    const session = getActiveQuizSession();
    if (!session) {
      showToast('복구할 세션 정보가 없습니다.', 'error');
      setActiveSession(null);
      return;
    }

    const currentSets = getQuizSets();
    const targetSet = currentSets.find((s) => s.id === session.quizSetId);

    if (!targetSet) {
      showToast('해당 문제 세트가 존재하지 않아 복구할 수 없습니다.', 'error');
      clearActiveQuizSession();
      setActiveSession(null);
      return;
    }

    // Reconstruct question order safely (handles both Question objects and legacy ID strings)
    const questionMap = new Map(targetSet.questions.map((q) => [q.id, q]));
    const reconstructedQuestions: Question[] = Array.isArray(session.questionOrder) && session.questionOrder.length > 0
      ? (session.questionOrder
          .map((item: unknown) => (typeof item === 'string' ? questionMap.get(item) : (item as Question)))
          .filter(Boolean) as Question[])
      : targetSet.questions;

    setActiveQuizSet(targetSet);
    setActiveQuestions(reconstructedQuestions);
    setActiveIsTeamMode(session.isTeamMode);
    setActiveTeams(session.teams);
    setRestoredSessionData(session);
    setViewMode('RUN_QUIZ');
    showToast('진행 중이던 퀴즈 세션을 복구했습니다.', 'success');
  };

  const handleDismissActiveSession = () => {
    setConfirmModal({
      isOpen: true,
      title: '진행 중인 퀴즈 세션 종료',
      message: '진행 중인 퀴즈를 종료할까요? 현재 진행 상태는 더 이상 복구할 수 없습니다.',
      confirmLabel: '종료하기',
      variant: 'danger',
      onConfirm: () => {
        clearActiveQuizSession();
        setActiveSession(null);
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        showToast('저장된 퀴즈 세션이 정리되었습니다.', 'info');
      },
    });
  };

  // Actions
  const handleCreateNewSet = () => {
    const now = new Date().toISOString();
    const newSet: QuizSet = {
      id: generateId('set'),
      title: '새 문제 세트',
      description: '',
      shuffleQuestions: false,
      defaultTimeLimit: 30,
      createdAt: now,
      updatedAt: now,
      questions: [],
    };

    saveQuizSet(newSet);
    refreshQuizSets();
    setActiveQuizSet(newSet);
    setViewMode('EDIT_SET');
    showToast('새 문제 세트가 생성되었습니다.', 'success');
  };

  const handleStartQuizPrepare = (qs: QuizSet) => {
    if (!qs.questions || qs.questions.length === 0) {
      showToast('퀴즈에 최소 1개 이상의 문제가 포함되어야 시작할 수 있습니다.', 'error');
      return;
    }
    setActiveQuizSet(qs);
    setViewMode('PREPARE_QUIZ');
  };

  const handleEditQuizSet = (qs: QuizSet) => {
    setActiveQuizSet(qs);
    setViewMode('EDIT_SET');
  };

  const handleDuplicateQuizSet = (id: string) => {
    const dup = duplicateQuizSet(id);
    if (dup) {
      refreshQuizSets();
      showToast('문제 세트가 성공적으로 복제되었습니다.', 'success');
    } else {
      showToast('복제 중 오류가 발생했습니다.', 'error');
    }
  };

  const handleDeleteQuizSet = (id: string) => {
    const target = quizSets.find((s) => s.id === id);
    setConfirmModal({
      isOpen: true,
      title: '문제 세트 삭제',
      message: `'${target?.title || '문제 세트'}'를 삭제하시겠습니까?\n삭제된 데이터는 복구할 수 없습니다.`,
      confirmLabel: '삭제',
      variant: 'danger',
      onConfirm: () => {
        deleteQuizSet(id);
        refreshQuizSets();
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        showToast('문제 세트가 삭제되었습니다.', 'info');
      },
    });
  };

  const handleExportJSON = (qs: QuizSet) => {
    exportQuizSetAsJSON(qs);
    showToast('JSON 파일 다운로드가 시작되었습니다.', 'success');
  };

  const handleImportJSON = (jsonString: string) => {
    const res = importQuizSetFromJSON(jsonString);
    if (res.success) {
      refreshQuizSets();
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'error');
    }
  };

  // Launch Quiz Session from Prepare Quiz screen
  const handleStartQuizSession = (options: {
    isShuffle: boolean;
    isTeamMode: boolean;
    teams: Team[];
  }) => {
    if (!activeQuizSet) return;

    let orderedQuestions = [...activeQuizSet.questions];
    if (options.isShuffle) {
      // Fisher-Yates Shuffle without mutating original set!
      for (let i = orderedQuestions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [orderedQuestions[i], orderedQuestions[j]] = [orderedQuestions[j], orderedQuestions[i]];
      }
    }

    setRestoredSessionData(null);
    setActiveQuestions(orderedQuestions);
    setActiveIsTeamMode(options.isTeamMode);
    setActiveTeams(options.teams);
    setViewMode('RUN_QUIZ');
  };

  // Finish Quiz & Save Result
  const handleFinishQuiz = (result: QuizResult) => {
    saveQuizResult(result);
    refreshQuizResults();
    refreshActiveSession();
    setLatestResult(result);
    setViewMode('QUIZ_RESULT');
    showToast('퀴즈 결과가 저장되었습니다.', 'success');
  };

  // Exit Quiz
  const handleExitQuiz = () => {
    refreshActiveSession();
    setViewMode('HOME');
  };

  // History Actions
  const handleDeleteResult = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: '결과 기록 삭제',
      message: '해당 퀴즈 진행 결과 기록을 삭제하시겠습니까?',
      confirmLabel: '삭제',
      variant: 'danger',
      onConfirm: () => {
        deleteQuizResult(id);
        refreshQuizResults();
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        showToast('기록이 삭제되었습니다.', 'info');
      },
    });
  };

  const handleClearAllHistory = () => {
    setConfirmModal({
      isOpen: true,
      title: '전체 결과 기록 삭제',
      message: '모든 퀴즈 진행 결과 기록을 삭제하시겠습니까?\n이 작업은 취소할 수 없습니다.',
      confirmLabel: '전체 삭제',
      variant: 'danger',
      onConfirm: () => {
        clearAllQuizResults();
        refreshQuizResults();
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        showToast('모든 기록이 삭제되었습니다.', 'info');
      },
    });
  };

  const handleToggleFavoriteSet = (quizSetId: string) => {
    const target = quizSets.find((qs) => qs.id === quizSetId);
    if (!target) return;

    const updated = {
      ...target,
      isFavorite: !target.isFavorite,
      updatedAt: new Date().toISOString(),
    };

    saveQuizSet(updated);
    refreshQuizSets();
    showToast(
      updated.isFavorite ? '즐겨찾기에 추가되었습니다.' : '즐겨찾기에서 해제되었습니다.',
      'info'
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col antialiased">
      {/* Top Header Navigation */}
      <Navbar
        currentView={viewMode}
        onNavigateHome={() => {
          refreshActiveSession();
          setViewMode('HOME');
        }}
        onNavigateHistory={() => {
          refreshActiveSession();
          setViewMode('HISTORY');
        }}
        onCreateNewSet={handleCreateNewSet}
        onImportJSON={handleImportJSON}
        onOpenDataManagement={() => setIsDataManagementOpen(true)}
      />

      {/* Main Content Area */}
      <div className="flex-1">
        {viewMode === 'HOME' && (
          <HomeScreen
            quizSets={quizSets}
            activeSession={activeSession}
            onResumeSession={handleResumeActiveSession}
            onDismissSession={handleDismissActiveSession}
            onCreateNewSet={handleCreateNewSet}
            onStartQuiz={handleStartQuizPrepare}
            onEditQuizSet={handleEditQuizSet}
            onDuplicateQuizSet={handleDuplicateQuizSet}
            onExportJSON={handleExportJSON}
            onDeleteQuizSet={handleDeleteQuizSet}
            onToggleFavoriteSet={handleToggleFavoriteSet}
          />
        )}

        {viewMode === 'EDIT_SET' && activeQuizSet && (
          <EditQuizSetScreen
            quizSet={activeQuizSet}
            onBackToHome={() => {
              refreshQuizSets();
              setViewMode('HOME');
            }}
            onSaveSet={(updatedSet) => {
              setActiveQuizSet(updatedSet);
              refreshQuizSets();
            }}
            onShowToast={showToast}
          />
        )}

        {viewMode === 'PREPARE_QUIZ' && activeQuizSet && (
          <PrepareQuizScreen
            quizSet={activeQuizSet}
            onBackToHome={() => setViewMode('HOME')}
            onStartQuizSession={handleStartQuizSession}
          />
        )}

        {viewMode === 'RUN_QUIZ' && activeQuizSet && (
          <RunQuizScreen
            quizSet={activeQuizSet}
            questions={activeQuestions}
            isTeamMode={activeIsTeamMode}
            initialTeams={activeTeams}
            restoredSession={restoredSessionData}
            onFinishQuiz={handleFinishQuiz}
            onExitQuiz={handleExitQuiz}
            onShowToast={showToast}
          />
        )}

        {viewMode === 'QUIZ_RESULT' && latestResult && (
          <QuizResultScreen
            result={latestResult}
            allResults={quizResults}
            onHome={() => {
              refreshActiveSession();
              setViewMode('HOME');
            }}
            onRestart={() => {
              if (activeQuizSet) setViewMode('PREPARE_QUIZ');
              else setViewMode('HOME');
            }}
          />
        )}

        {viewMode === 'HISTORY' && (
          <HistoryScreen
            results={quizResults}
            onBackToHome={() => {
              refreshActiveSession();
              setViewMode('HOME');
            }}
            onDeleteResult={handleDeleteResult}
            onClearAll={handleClearAllHistory}
          />
        )}
      </div>

      {/* Data Management Modal */}
      {isDataManagementOpen && (
        <DataManagementModal
          isOpen={isDataManagementOpen}
          onClose={() => setIsDataManagementOpen(false)}
          onRefreshAllData={() => {
            refreshQuizSets();
            refreshQuizResults();
            refreshActiveSession();
          }}
          onShowToast={showToast}
        />
      )}

      {/* Toast Notification */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmLabel={confirmModal.confirmLabel}
        variant={confirmModal.variant}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}

