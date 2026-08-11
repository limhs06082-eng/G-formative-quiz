import React, { useState } from 'react';
import { QuizResult } from '../types/quiz';
import { exportSingleResultToCSV, exportMultipleResultsToCSV } from '../utils/csvExport';
import {
  History,
  Calendar,
  Trash2,
  Eye,
  X,
  Users,
  CheckCircle2,
  Clock,
  ArrowLeft,
  Award,
  Download,
} from 'lucide-react';

interface HistoryScreenProps {
  results: QuizResult[];
  onBackToHome: () => void;
  onDeleteResult: (id: string) => void;
  onClearAll: () => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  results,
  onBackToHome,
  onDeleteResult,
  onClearAll,
}) => {
  const [selectedResult, setSelectedResult] = useState<QuizResult | null>(null);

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

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToHome}
            className="p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-2xl font-bold font-serif text-slate-900 flex items-center gap-2">
              <History className="w-6 h-6 text-indigo-600" />
              퀴즈 진행 결과 기록
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
              과거에 완료한 퀴즈 진행 기록과 팀별 최종 점수를 확인할 수 있습니다.
            </p>
          </div>
        </div>

        {results.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportMultipleResultsToCSV(results, '형성평가_전체_결과_기록')}
              className="px-3 py-1.5 border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>전체 엑셀(CSV) 내보내기</span>
            </button>
            <button
              onClick={onClearAll}
              className="px-3 py-1.5 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>전체 삭제</span>
            </button>
          </div>
        )}
      </div>

      {/* Results List or Empty State */}
      {results.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-slate-300">
          <History className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h4 className="text-lg font-bold text-slate-800 mb-1">
            저장된 퀴즈 진행 기록이 없습니다.
          </h4>
          <p className="text-slate-500 text-sm">
            수업 중 퀴즈를 완료하면 이곳에 결과 기록이 자동으로 저장됩니다.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {results.map((res) => (
            <div
              key={res.id}
              className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 shadow-2xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all"
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h4 className="font-bold text-slate-900 text-base sm:text-lg truncate">
                    {res.quizSetTitle}
                  </h4>
                  {res.isTeamMode && (
                    <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-amber-200">
                      <Users className="w-3 h-3" /> 팀전 진행
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-medium">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {formatDate(res.startedAt)}
                  </span>
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    {res.completedQuestions} / {res.totalQuestions} 문제 진행
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {calculateDuration(res.startedAt, res.endedAt)}
                  </span>
                </div>

                {/* Team scores snippet if available */}
                {res.isTeamMode && res.teamScores && res.teamScores.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {res.teamScores.map((t) => (
                      <span
                        key={t.id}
                        className="bg-slate-100 text-slate-700 text-[11px] font-semibold px-2 py-0.5 rounded-md"
                      >
                        {t.name}: <span className="font-mono text-indigo-600">{t.score}점</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                <button
                  type="button"
                  onClick={() => exportSingleResultToCSV(res)}
                  className="px-2.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                  title="CSV 엑셀 다운로드"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span className="hidden md:inline">CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedResult(res)}
                  className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Eye className="w-4 h-4" />
                  <span>상세 보기</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteResult(res.id)}
                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  title="기록 삭제"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detailed Modal View */}
      {selectedResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full my-8 border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50 shrink-0">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-600" />
                퀴즈 결과 상세 기록
              </h3>
              <button
                onClick={() => setSelectedResult(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              <div>
                <h4 className="text-xl font-extrabold text-slate-900 mb-1">
                  {selectedResult.quizSetTitle}
                </h4>
                <p className="text-xs text-slate-500 font-medium">
                  진행 일시: {formatDate(selectedResult.startedAt)}
                </p>
              </div>

              {/* Team Scores if present */}
              {selectedResult.isTeamMode && selectedResult.teamScores && (
                <div className="bg-amber-50/60 rounded-xl p-4 border border-amber-200/80 space-y-2">
                  <span className="text-xs font-bold text-amber-900 flex items-center gap-1">
                    <Award className="w-4 h-4 text-amber-600" />
                    팀 점수 결과
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {selectedResult.teamScores.map((t) => (
                      <div key={t.id} className="bg-white p-2 rounded-lg border border-amber-200 text-center">
                        <span className="text-xs text-slate-600 font-semibold block">{t.name}</span>
                        <span className="font-mono text-base font-black text-indigo-600">{t.score}점</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Questions List */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  문제별 진행 기록 및 정답
                </span>

                {selectedResult.questionResults.map((qr) => (
                  <div
                    key={qr.questionId}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-indigo-600">#{qr.questionNumber}</span>
                      <p className="font-bold text-slate-800 text-sm flex-1 truncate">{qr.questionText}</p>
                    </div>

                    <p className="text-emerald-700 font-semibold pl-5">
                      정답: <span className="font-bold">{qr.correctAnswer}</span>
                    </p>

                    {qr.explanation && (
                      <p className="text-slate-600 bg-white p-2 rounded-lg border border-slate-200 pl-5">
                        해설: {qr.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end px-6 py-4 bg-slate-50 border-t border-slate-100 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedResult(null)}
                className="px-5 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl transition-colors"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
