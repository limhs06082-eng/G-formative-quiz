import React, { useState, useEffect } from 'react';
import { Question, QuestionManualResponse } from '../types/quiz';
import { X, Users, Minus, Plus, BarChart2, CheckCircle2 } from 'lucide-react';

interface ResponseRecorderPanelProps {
  isOpen: boolean;
  onClose: () => void;
  question: Question;
  existingResponse?: QuestionManualResponse;
  onSaveResponse: (response: QuestionManualResponse) => void;
}

export function ResponseRecorderPanel({
  isOpen,
  onClose,
  question,
  existingResponse,
  onSaveResponse,
}: ResponseRecorderPanelProps) {
  // Local state for counts
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [shortAnswerCorrect, setShortAnswerCorrect] = useState<number>(0);
  const [shortAnswerIncorrect, setShortAnswerIncorrect] = useState<number>(0);
  const [shortAnswerNoResponse, setShortAnswerNoResponse] = useState<number>(0);

  useEffect(() => {
    if (existingResponse) {
      if (question.type === 'multiple_choice' || question.type === 'ox') {
        setCounts(existingResponse.optionCounts || {});
      } else {
        setShortAnswerCorrect(existingResponse.correctCount || 0);
        setShortAnswerIncorrect(existingResponse.incorrectCount || 0);
        setShortAnswerNoResponse(existingResponse.noResponseCount || 0);
      }
    } else {
      // Default zero counts
      if (question.type === 'multiple_choice' && question.options) {
        const initial: Record<string, number> = {};
        question.options.forEach((opt) => {
          initial[opt.id] = 0;
        });
        setCounts(initial);
      } else if (question.type === 'ox') {
        setCounts({ O: 0, X: 0 });
      } else {
        setShortAnswerCorrect(0);
        setShortAnswerIncorrect(0);
        setShortAnswerNoResponse(0);
      }
    }
  }, [question, existingResponse, isOpen]);

  if (!isOpen) return null;

  const handleUpdateCount = (key: string, delta: number) => {
    setCounts((prev) => {
      const current = prev[key] || 0;
      const nextVal = Math.max(0, current + delta);
      return { ...prev, [key]: nextVal };
    });
  };

  const handleSetDirectCount = (key: string, valStr: string) => {
    const num = Math.max(0, parseInt(valStr, 10) || 0);
    setCounts((prev) => ({ ...prev, [key]: num }));
  };

  // Calculations
  let totalResponses = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let noResponseCount = 0;

  if (question.type === 'multiple_choice') {
    Object.entries(counts).forEach(([optId, cntVal]) => {
      const cnt = Number(cntVal) || 0;
      totalResponses += cnt;
      if (optId === question.correctAnswer) {
        correctCount += cnt;
      } else {
        incorrectCount += cnt;
      }
    });
  } else if (question.type === 'ox') {
    const oCount = counts['O'] || 0;
    const xCount = counts['X'] || 0;
    totalResponses = oCount + xCount;

    if (question.correctAnswer === 'O') {
      correctCount = oCount;
      incorrectCount = xCount;
    } else {
      correctCount = xCount;
      incorrectCount = oCount;
    }
  } else {
    // Short Answer
    correctCount = shortAnswerCorrect;
    incorrectCount = shortAnswerIncorrect;
    noResponseCount = shortAnswerNoResponse;
    totalResponses = correctCount + incorrectCount + noResponseCount;
  }

  const accuracyRate =
    totalResponses > 0 ? Math.round((correctCount / totalResponses) * 100) : null;

  const handleSave = () => {
    const responseRecord: QuestionManualResponse = {
      questionId: question.id,
      responseType: question.type,
      optionCounts: question.type !== 'short_answer' ? counts : undefined,
      correctCount,
      incorrectCount,
      noResponseCount: question.type === 'short_answer' ? noResponseCount : 0,
      totalResponses,
      recordedAt: new Date().toISOString(),
      source: 'manual',
    };

    onSaveResponse(responseRecord);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-2xl overflow-hidden animate-fade-in flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-bold font-serif text-slate-900">학급 응답 현황 기록</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-6 overflow-y-auto max-h-[70vh]">
          {/* Question Summary */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-sm">
            <p className="text-xs font-bold text-slate-400 uppercase mb-1">문제</p>
            <p className="font-semibold text-slate-800 line-clamp-2">{question.text}</p>
          </div>

          {/* Multiple Choice Inputs */}
          {question.type === 'multiple_choice' && question.options && (
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-500 uppercase">
                보기별 응답 학생 수
              </label>
              {question.options.map((opt, idx) => {
                const isCorrect = opt.id === question.correctAnswer;
                const cnt = counts[opt.id] || 0;
                return (
                  <div
                    key={opt.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                      isCorrect
                        ? 'bg-indigo-50/70 border-indigo-200'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate flex-1">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                          isCorrect ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="font-medium text-slate-800 text-sm truncate">
                        {opt.text}
                      </span>
                      {isCorrect && (
                        <span className="text-[10px] font-bold text-indigo-600 bg-indigo-100 px-1.5 py-0.5 rounded shrink-0">
                          정답
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleUpdateCount(opt.id, -1)}
                        className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min="0"
                        value={cnt}
                        onChange={(e) => handleSetDirectCount(opt.id, e.target.value)}
                        className="w-14 text-center font-bold text-base py-1 border border-slate-200 rounded-lg bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdateCount(opt.id, 1)}
                        className="w-8 h-8 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-700 font-bold flex items-center justify-center"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* OX Inputs */}
          {question.type === 'ox' && (
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-500 uppercase">
                OX 선택 인원
              </label>
              {['O', 'X'].map((val) => {
                const isCorrect = question.correctAnswer === val;
                const cnt = counts[val] || 0;
                return (
                  <div
                    key={val}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                      isCorrect
                        ? 'bg-indigo-50/70 border-indigo-200'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xl font-black ${
                          isCorrect ? 'text-indigo-600' : 'text-slate-700'
                        }`}
                      >
                        {val}
                      </span>
                      {isCorrect && (
                        <span className="text-[10px] font-bold text-indigo-600 bg-indigo-100 px-1.5 py-0.5 rounded">
                          정답
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateCount(val, -1)}
                        className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min="0"
                        value={cnt}
                        onChange={(e) => handleSetDirectCount(val, e.target.value)}
                        className="w-14 text-center font-bold text-base py-1 border border-slate-200 rounded-lg bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdateCount(val, 1)}
                        className="w-8 h-8 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-700 font-bold flex items-center justify-center"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Short Answer Inputs */}
          {question.type === 'short_answer' && (
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-500 uppercase">
                단답형 평가 학생 수
              </label>

              {/* Correct */}
              <div className="p-3 rounded-xl border bg-emerald-50/60 border-emerald-200 flex items-center justify-between">
                <span className="font-bold text-emerald-800 text-sm">정답 (맞힌 학생)</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShortAnswerCorrect((v) => Math.max(0, v - 1))}
                    className="w-8 h-8 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold flex items-center justify-center"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="number"
                    min="0"
                    value={shortAnswerCorrect}
                    onChange={(e) => setShortAnswerCorrect(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-14 text-center font-bold text-base py-1 border border-emerald-200 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShortAnswerCorrect((v) => v + 1)}
                    className="w-8 h-8 rounded-lg bg-emerald-200 hover:bg-emerald-300 text-emerald-900 font-bold flex items-center justify-center"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Incorrect */}
              <div className="p-3 rounded-xl border bg-rose-50/60 border-rose-200 flex items-center justify-between">
                <span className="font-bold text-rose-800 text-sm">오답 (틀린 학생)</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShortAnswerIncorrect((v) => Math.max(0, v - 1))}
                    className="w-8 h-8 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold flex items-center justify-center"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="number"
                    min="0"
                    value={shortAnswerIncorrect}
                    onChange={(e) => setShortAnswerIncorrect(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-14 text-center font-bold text-base py-1 border border-rose-200 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShortAnswerIncorrect((v) => v + 1)}
                    className="w-8 h-8 rounded-lg bg-rose-200 hover:bg-rose-300 text-rose-900 font-bold flex items-center justify-center"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* No Response */}
              <div className="p-3 rounded-xl border bg-slate-50 border-slate-200 flex items-center justify-between">
                <span className="font-bold text-slate-700 text-sm">미응답</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShortAnswerNoResponse((v) => Math.max(0, v - 1))}
                    className="w-8 h-8 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold flex items-center justify-center"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="number"
                    min="0"
                    value={shortAnswerNoResponse}
                    onChange={(e) => setShortAnswerNoResponse(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-14 text-center font-bold text-base py-1 border border-slate-200 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShortAnswerNoResponse((v) => v + 1)}
                    className="w-8 h-8 rounded-lg bg-slate-300 hover:bg-slate-400 text-slate-800 font-bold flex items-center justify-center"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Live Calculated Stats Summary */}
          <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-indigo-600 font-bold uppercase">총 응답 학생 수</p>
              <p className="text-2xl font-black text-indigo-950 font-mono">{totalResponses}명</p>
            </div>

            <div className="text-right">
              <p className="text-xs text-indigo-600 font-bold uppercase">정답률</p>
              <p className="text-2xl font-black text-indigo-600 font-mono">
                {accuracyRate !== null ? `${accuracyRate}%` : '응답 없음'}
              </p>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-700 transition-colors"
          >
            취소
          </button>
          <button
            onClick={handleSave}
            className="px-6 py-2 text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition-colors flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>기록 저장</span>
          </button>
        </div>
      </div>
    </div>
  );
}
