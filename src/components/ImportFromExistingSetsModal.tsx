import React, { useState } from 'react';
import { QuizSet, Question } from '../types/quiz';
import { generateId } from '../utils/storage';
import { X, FolderDown, Check, CheckSquare, Square, ChevronRight } from 'lucide-react';

interface ImportFromExistingSetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  allQuizSets: QuizSet[];
  currentQuizSetId: string;
  onImportQuestions: (questions: Question[]) => void;
}

export function ImportFromExistingSetsModal({
  isOpen,
  onClose,
  allQuizSets,
  currentQuizSetId,
  onImportQuestions,
}: ImportFromExistingSetsModalProps) {
  const [selectedSetId, setSelectedSetId] = useState<string | null>(null);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<Set<string>>(new Set());

  if (!isOpen) return null;

  const availableSets = allQuizSets.filter((s) => s.id !== currentQuizSetId);
  const activeSet = availableSets.find((s) => s.id === selectedSetId);

  const handleSelectSet = (setId: string) => {
    setSelectedSetId(setId);
    setSelectedQuestionIds(new Set());
  };

  const handleToggleQuestion = (qId: string) => {
    const next = new Set(selectedQuestionIds);
    if (next.has(qId)) {
      next.delete(qId);
    } else {
      next.add(qId);
    }
    setSelectedQuestionIds(next);
  };

  const handleSelectAll = () => {
    if (!activeSet) return;
    if (selectedQuestionIds.size === activeSet.questions.length) {
      setSelectedQuestionIds(new Set());
    } else {
      setSelectedQuestionIds(new Set(activeSet.questions.map((q) => q.id)));
    }
  };

  const handleConfirmImport = () => {
    if (!activeSet || selectedQuestionIds.size === 0) return;

    // Filter questions and assign completely fresh unique IDs to insulate from source set
    const clonedQuestions: Question[] = activeSet.questions
      .filter((q) => selectedQuestionIds.has(q.id))
      .map((q) => {
        const newQId = generateId('q');
        let newOptions = undefined;

        if (q.type === 'multiple_choice' && q.options) {
          const optMap = new Map<string, string>();
          newOptions = q.options.map((opt) => {
            const newOptId = generateId('opt');
            optMap.set(opt.id, newOptId);
            return {
              id: newOptId,
              text: opt.text,
            };
          });

          let newCorrect = q.correctAnswer;
          if (optMap.has(newCorrect)) {
            newCorrect = optMap.get(newCorrect)!;
          } else if (newOptions[0]) {
            newCorrect = newOptions[0].id;
          }

          return {
            ...q,
            id: newQId,
            options: newOptions,
            correctAnswer: newCorrect,
          };
        }

        return {
          ...q,
          id: newQId,
        };
      });

    onImportQuestions(clonedQuestions);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <FolderDown className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-bold font-serif text-slate-900">기존 문제 세트에서 가져오기</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Column: List of Quiz Sets */}
          <div className="w-1/3 border-r border-slate-100 bg-slate-50/50 p-4 overflow-y-auto space-y-2">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              저장된 문제 세트 ({availableSets.length})
            </h4>

            {availableSets.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">다른 문제 세트가 없습니다.</p>
            ) : (
              availableSets.map((qs) => {
                const isSelected = qs.id === selectedSetId;
                return (
                  <button
                    key={qs.id}
                    onClick={() => handleSelectSet(qs.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-indigo-300'
                    }`}
                  >
                    <div className="truncate pr-2">
                      <p className="font-bold text-sm truncate">{qs.title}</p>
                      <p
                        className={`text-xs ${
                          isSelected ? 'text-indigo-100' : 'text-slate-400'
                        }`}
                      >
                        문제 {qs.questions.length}개
                      </p>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-white' : 'text-slate-400'
                      }`}
                    />
                  </button>
                );
              })
            )}
          </div>

          {/* Right Column: Questions List of Selected Set */}
          <div className="flex-1 p-6 overflow-y-auto flex flex-col">
            {activeSet ? (
              <div className="flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
                  <div>
                    <h4 className="font-bold text-slate-900 font-serif">{activeSet.title}</h4>
                    <p className="text-xs text-slate-500">
                      가져올 문제를 선택하세요 ({selectedQuestionIds.size}개 선택됨)
                    </p>
                  </div>

                  <button
                    onClick={handleSelectAll}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {selectedQuestionIds.size === activeSet.questions.length ? (
                      <>
                        <CheckSquare className="w-4 h-4" /> 전체 해제
                      </>
                    ) : (
                      <>
                        <Square className="w-4 h-4" /> 전체 선택
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-2.5 overflow-y-auto flex-1 pr-1">
                  {activeSet.questions.map((q, idx) => {
                    const isChecked = selectedQuestionIds.has(q.id);
                    return (
                      <div
                        key={q.id}
                        onClick={() => handleToggleQuestion(q.id)}
                        className={`p-3.5 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                          isChecked
                            ? 'bg-indigo-50/80 border-indigo-500 shadow-2xs'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded flex items-center justify-center shrink-0 mt-0.5 border transition-colors ${
                            isChecked
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'bg-white border-slate-300'
                          }`}
                        >
                          {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>

                        <div className="flex-1 text-sm">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-bold text-slate-500 font-mono text-xs">
                              #{idx + 1}
                            </span>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                              {q.type === 'multiple_choice'
                                ? '객관식'
                                : q.type === 'ox'
                                ? 'OX'
                                : '단답형'}
                            </span>
                          </div>
                          <p className="font-medium text-slate-800 leading-snug">{q.text}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-center">
                <FolderDown className="w-12 h-12 stroke-1 mb-2 text-slate-300" />
                <p className="text-sm font-medium">왼쪽에서 가져올 문제 세트를 선택하세요.</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-700 transition-colors"
          >
            취소
          </button>
          <button
            onClick={handleConfirmImport}
            disabled={!activeSet || selectedQuestionIds.size === 0}
            className="px-6 py-2 text-sm font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl shadow-xs transition-colors flex items-center gap-2"
          >
            <span>{selectedQuestionIds.size}개 문제 가져오기</span>
          </button>
        </div>
      </div>
    </div>
  );
}
