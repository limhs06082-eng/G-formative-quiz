import React from 'react';
import { Question, QuestionProgressStatus, QuestionManualResponse } from '../types/quiz';
import { X, ListOrdered, CheckCircle2, Circle, FastForward, PlayCircle, BarChart2 } from 'lucide-react';

interface QuestionJumpDrawerModalProps {
  isOpen: boolean;
  onClose: () => void;
  questions: Question[];
  currentIndex: number;
  progressStatuses: Record<string, QuestionProgressStatus>;
  questionResponses?: Record<string, QuestionManualResponse>;
  onSelectQuestion: (index: number) => void;
  onToggleSkipStatus?: (questionId: string) => void;
}

export function QuestionJumpDrawerModal({
  isOpen,
  onClose,
  questions,
  currentIndex,
  progressStatuses,
  questionResponses,
  onSelectQuestion,
  onToggleSkipStatus,
}: QuestionJumpDrawerModalProps) {
  if (!isOpen) return null;

  const getStatusBadge = (status: QuestionProgressStatus, isCurrent: boolean) => {
    if (isCurrent) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-600 text-white font-bold text-xs">
          <PlayCircle className="w-3 h-3" /> 현재
        </span>
      );
    }

    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
            <CheckCircle2 className="w-3 h-3" /> 완료
          </span>
        );
      case 'skipped':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-xs">
            <FastForward className="w-3 h-3" /> 건너뜀
          </span>
        );
      case 'not_started':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium text-xs">
            <Circle className="w-3 h-3 text-slate-400" /> 미진행
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg max-h-[85vh] shadow-2xl overflow-hidden animate-fade-in flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-2">
            <ListOrdered className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-bold font-serif text-slate-900">문제 목록 및 바로 이동</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {questions.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const status = progressStatuses[q.id] || (isCurrent ? 'in_progress' : 'not_started');

            return (
              <div
                key={q.id}
                className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                  isCurrent
                    ? 'bg-indigo-50/90 border-indigo-500 shadow-2xs ring-1 ring-indigo-500/30'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <button
                  onClick={() => {
                    onSelectQuestion(idx);
                    onClose();
                  }}
                  className="flex-1 text-left flex items-start gap-3 cursor-pointer group"
                >
                  <span
                    className={`font-mono font-bold text-sm w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      isCurrent
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700 group-hover:bg-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </span>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      {getStatusBadge(status, isCurrent)}
                      {questionResponses?.[q.id] && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[10px] border border-indigo-200">
                          <BarChart2 className="w-2.5 h-2.5" /> 응답 {questionResponses[q.id].totalResponses}명
                        </span>
                      )}
                      <span className="text-[11px] font-bold text-slate-400">
                        {q.type === 'multiple_choice'
                          ? '객관식'
                          : q.type === 'ox'
                          ? 'OX'
                          : '단답형'}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 truncate">{q.text}</p>
                  </div>
                </button>

                {!isCurrent && onToggleSkipStatus && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSkipStatus(q.id);
                    }}
                    title={status === 'skipped' ? '건너뜀 해제' : '건너뜀 표시'}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-colors cursor-pointer shrink-0 ${
                      status === 'skipped'
                        ? 'bg-amber-100 text-amber-800 border-amber-300'
                        : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {status === 'skipped' ? '건너뜀 해제' : '건너뛰기'}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 text-sm font-bold bg-slate-800 hover:bg-slate-900 text-white rounded-xl shadow-xs transition-colors"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
