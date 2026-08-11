import React, { useState, useMemo } from 'react';
import { QuizResult } from '../types/quiz';
import { exportSingleResultToCSV } from '../utils/csvExport';
import {
  Trophy,
  CheckCircle2,
  Calendar,
  Clock,
  Home,
  RotateCcw,
  Sparkles,
  Award,
  BarChart2,
  Users,
  Percent,
  Download,
  TrendingUp,
  History,
} from 'lucide-react';

interface QuizResultScreenProps {
  result: QuizResult;
  allResults?: QuizResult[];
  onHome: () => void;
  onRestart: () => void;
}

export const QuizResultScreen: React.FC<QuizResultScreenProps> = ({
  result,
  allResults = [],
  onHome,
  onRestart,
}) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'analysis' | 'comparison'>('summary');

  // Filter other runs of the same quiz set
  const sameQuizRuns = useMemo(() => {
    return allResults
      .filter((r) => r.quizSetId === result.quizSetId)
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
  }, [allResults, result.quizSetId]);

  const formatDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(
        d.getDate()
      ).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(
        d.getMinutes()
      ).padStart(2, '0')}`;
    } catch {
      return '';
    }
  };

  const calculateDuration = (startIso: string, endIso: string) => {
    try {
      const start = new Date(startIso).getTime();
      const end = new Date(endIso).getTime();
      const diffSec = Math.max(0, Math.floor((end - start) / 1000));
      const m = Math.floor(diffSec / 60);
      const s = diffSec % 60;
      return `${m}분 ${s}초`;
    } catch {
      return '-';
    }
  };

  // Sort teams by score if team mode
  const sortedTeams = result.teamScores
    ? [...result.teamScores].sort((a, b) => b.score - a.score)
    : [];

  const topScore = sortedTeams.length > 0 ? sortedTeams[0].score : 0;

  // Calculate overall manual response stats if recorded
  const recordedQuestionsCount = result.questionResults.filter(
    (qr) => qr.manualResponse && qr.manualResponse.totalRespondents > 0
  ).length;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
      {/* Top Banner Celebration */}
      <div className="bg-indigo-600 rounded-3xl p-8 text-white shadow-lg text-center relative overflow-hidden">
        <div className="relative z-10 space-y-3">
          <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center mx-auto mb-2 border border-white/20">
            <Trophy className="w-8 h-8 text-amber-300" />
          </div>
          <span className="inline-block px-3.5 py-1 rounded-full bg-white/20 text-white text-xs font-bold uppercase tracking-wider backdrop-blur-xs">
            퀴즈 완료
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold font-serif">{result.quizSetTitle}</h2>
          <p className="text-indigo-100 text-sm">
            수업 퀴즈가 성공적으로 종료되었습니다. 수고하셨습니다!
          </p>

          <div className="pt-2 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => exportSingleResultToCSV(result)}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white font-bold text-xs rounded-xl border border-white/30 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>결과 엑셀(CSV) 다운로드</span>
            </button>
          </div>
        </div>
      </div>

      {/* View Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto">
        <button
          onClick={() => setActiveTab('summary')}
          className={`px-5 py-3 font-bold text-sm border-b-2 transition-colors cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'summary'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>기본 요약 & 팀 점수</span>
        </button>

        <button
          onClick={() => setActiveTab('analysis')}
          className={`px-5 py-3 font-bold text-sm border-b-2 transition-colors cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'analysis'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BarChart2 className="w-4 h-4" />
          <span>문항별 분석 ({recordedQuestionsCount}개 기록)</span>
        </button>

        {sameQuizRuns.length > 1 && (
          <button
            onClick={() => setActiveTab('comparison')}
            className={`px-5 py-3 font-bold text-sm border-b-2 transition-colors cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === 'comparison'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>회차별 비교 ({sameQuizRuns.length}회 차 기록)</span>
          </button>
        )}
      </div>

      {activeTab === 'summary' ? (
        <>
          {/* Overview Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">
                <Calendar className="w-4 h-4 text-indigo-600" />
                진행 일시
              </div>
              <p className="text-slate-900 font-bold text-sm sm:text-base">
                {formatDate(result.startedAt)}
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                진행 문제 수
              </div>
              <p className="text-slate-900 font-bold text-lg sm:text-xl">
                {result.completedQuestions} / {result.totalQuestions} 문제
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs col-span-2 sm:col-span-1">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">
                <Clock className="w-4 h-4 text-indigo-600" />
                총 소요 시간
              </div>
              <p className="text-slate-900 font-bold text-lg sm:text-xl font-mono">
                {calculateDuration(result.startedAt, result.endedAt)}
              </p>
            </div>
          </div>

          {/* Team Scores Ranking (If Team Mode) */}
          {result.isTeamMode && sortedTeams.length > 0 && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
              <h3 className="text-lg font-bold font-serif text-slate-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                최종 팀 점수
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {sortedTeams.map((t, idx) => {
                  const isWinner = t.score === topScore && topScore > 0;
                  return (
                    <div
                      key={t.id}
                      className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                        isWinner
                          ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-200 shadow-2xs'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-400 font-mono">#{idx + 1}</span>
                        <span className="font-bold text-slate-800 text-sm truncate max-w-[80px]">
                          {t.name}
                        </span>
                        {isWinner && <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />}
                      </div>

                      <span className="font-mono text-xl font-black text-slate-900">
                        {t.score}점
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Question Results Breakdown */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
            <h3 className="text-lg font-bold font-serif text-slate-900">문제별 정답 및 해설</h3>

            <div className="space-y-3">
              {result.questionResults.map((qr) => (
                <div
                  key={qr.questionId}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0 font-mono">
                      {qr.questionNumber}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                      {qr.type === 'multiple_choice' ? '객관식' : qr.type === 'ox' ? 'OX' : '단답형'}
                    </span>
                    <p className="font-bold text-slate-800 text-sm truncate flex-1">
                      {qr.questionText}
                    </p>
                  </div>

                  <div className="pl-8 text-xs space-y-1">
                    <p className="font-semibold text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      정답: <span className="font-bold">{qr.correctAnswer}</span>
                    </p>

                    {qr.explanation && (
                      <p className="text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200 mt-1 font-serif">
                        해설: {qr.explanation}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : activeTab === 'analysis' ? (
        /* ITEM ANALYSIS TAB (C-4, C-5) */
        <div className="space-y-6">
          <div className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-5 flex items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-indigo-950 text-base font-serif">
                학습 이해도 및 문항 반응 분석
              </h4>
              <p className="text-indigo-800 text-xs mt-0.5">
                수업 중 교사가 기록한 학생 수/응답 현황 데이터를 기반으로 분석합니다.
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-2xl font-black text-indigo-900 font-mono">
                {recordedQuestionsCount} / {result.questionResults.length}
              </span>
              <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">
                기록 완료 문항
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {result.questionResults.map((qr) => {
              const resp = qr.manualResponse;
              const hasData = resp && resp.totalRespondents > 0;

              return (
                <div
                  key={qr.questionId}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0 font-mono">
                        {qr.questionNumber}
                      </span>
                      <h5 className="font-bold text-slate-900 text-base font-serif">
                        {qr.questionText}
                      </h5>
                    </div>

                    {hasData && (
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full flex items-center gap-1 font-mono">
                          <Users className="w-3.5 h-3.5 text-slate-500" />
                          총 {resp.totalRespondents}명 응답
                        </span>
                        {resp.correctCount !== undefined && (
                          <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full flex items-center gap-1 font-mono">
                            <Percent className="w-3.5 h-3.5 text-emerald-600" />
                            정답률 {resp.correctRate}% ({resp.correctCount}명)
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {!hasData ? (
                    <p className="text-xs text-slate-400 font-medium py-2 italic">
                      이 문항에 대한 응답 기록이 없습니다.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {/* Choices counts */}
                      {resp.counts && (
                        <div className="space-y-2">
                          {Object.entries(resp.counts).map(([label, countVal]) => {
                            const count = Number(countVal) || 0;
                            const pct = Math.round((count / resp.totalRespondents) * 100) || 0;
                            return (
                              <div key={label} className="space-y-1">
                                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                                  <span>{label}</span>
                                  <span className="font-mono">
                                    {count}명 ({pct}%)
                                  </span>
                                </div>
                                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Short Answer summary list */}
                      {resp.shortAnswers && resp.shortAnswers.length > 0 && (
                        <div>
                          <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                            주요 학생 작성 단답형 응답 ({resp.shortAnswers.length}건)
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {resp.shortAnswers.map((sa, i) => (
                              <span
                                key={i}
                                className="px-3 py-1 bg-slate-100 text-slate-800 text-xs font-medium rounded-lg border border-slate-200"
                              >
                                {sa}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* RUN COMPARISON TAB (B-3 회차별 비교) */
        <div className="space-y-6 animate-fade-in">
          <div className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-5 flex items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-indigo-950 text-base font-serif">
                동일 문제 세트 회차별 진행 비교
              </h4>
              <p className="text-indigo-800 text-xs mt-0.5">
                이 문제 세트로 진행한 총 {sameQuizRuns.length}회의 실행 기록을 비교합니다.
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-2xl font-black text-indigo-900 font-mono">
                {sameQuizRuns.length}회차
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {sameQuizRuns.map((run, idx) => {
              const runNum = sameQuizRuns.length - idx;
              const isCurrent = run.id === result.id;
              const durationStr = calculateDuration(run.startedAt, run.endedAt);

              return (
                <div
                  key={run.id}
                  className={`bg-white rounded-2xl p-5 border shadow-2xs space-y-3 transition-all ${
                    isCurrent
                      ? 'border-indigo-500 ring-2 ring-indigo-200 bg-indigo-50/20'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-black text-xs font-mono">
                        {runNum}회차
                      </span>
                      {isCurrent && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                          현재 진행 퀴즈
                        </span>
                      )}
                      <span className="text-xs text-slate-500 font-medium">
                        {formatDate(run.startedAt)}
                      </span>
                    </div>

                    <span className="text-xs font-mono font-bold text-slate-600 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {durationStr}
                    </span>
                  </div>

                  {/* Team scores comparison */}
                  {run.isTeamMode && run.teamScores && run.teamScores.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
                      {run.teamScores.map((t) => (
                        <div key={t.id} className="bg-slate-50 p-2 rounded-lg border border-slate-200 text-xs flex justify-between">
                          <span className="font-semibold text-slate-700">{t.name}</span>
                          <span className="font-bold font-mono text-slate-900">{t.score}점</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Question completion summary */}
                  <div className="text-xs text-slate-500 pt-1 flex justify-between items-center">
                    <span>
                      진행 문항: {run.completedQuestions} / {run.totalQuestions}개
                    </span>
                    <button
                      type="button"
                      onClick={() => exportSingleResultToCSV(run)}
                      className="text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>CSV 다운로드</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-center gap-4 pt-4">
        <button
          onClick={onHome}
          className="flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm transition-colors border border-slate-300 cursor-pointer"
        >
          <Home className="w-4 h-4" />
          <span>홈으로 돌아가기</span>
        </button>

        <button
          onClick={onRestart}
          className="flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>다시 진행하기</span>
        </button>
      </div>
    </div>
  );
};

