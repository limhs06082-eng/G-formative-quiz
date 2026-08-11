import React, { useState } from 'react';
import { Question, QuestionType, Option } from '../types/quiz';
import { generateId } from '../utils/storage';
import { X, FileText, CheckCircle2, AlertCircle, Eye } from 'lucide-react';

interface BulkQuestionImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportQuestions: (questions: Question[]) => void;
  defaultTimeLimit?: number;
}

const SAMPLE_TEXT = `1. 대한민국의 수도는 어디인가요?
① 서울
② 부산
③ 대전
④ 광주
정답: 1
해설: 대한민국의 수도는 서울입니다.

2. 지구는 태양 주위를 돈다.
정답: O
해설: 지구는 태양 주위를 약 1년에 한 번 공전합니다.

3. 물이 어는 온도는 몇 도인가요?
정답: 0도
해설: 일반적인 대기압에서 물의 어는점은 0℃입니다.`;

export function parseBulkTextToQuestions(text: string, defaultTimeLimit = 30): {
  success: boolean;
  questions: Question[];
  errorMsgs: string[];
} {
  const questions: Question[] = [];
  const errorMsgs: string[] = [];

  if (!text.trim()) {
    return { success: false, questions: [], errorMsgs: ['입력된 텍스트가 없습니다.'] };
  }

  // Split blocks by double empty lines or numbered lines starting a new block
  const rawBlocks = text
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  for (let idx = 0; idx < rawBlocks.length; idx++) {
    const block = rawBlocks[idx];
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;

    try {
      let qText = '';
      let correctAnswer = '';
      let explanation = '';
      let options: Option[] = [];
      let type: QuestionType = 'short_answer';

      const optionLines: { text: string; num: number; symbol?: string }[] = [];

      for (const line of lines) {
        // Explanation
        if (line.startsWith('해설:')) {
          explanation = line.replace(/^해설:\s*/, '').trim();
          continue;
        }

        // Correct answer line
        if (line.startsWith('정답:')) {
          correctAnswer = line.replace(/^정답:\s*/, '').trim();
          continue;
        }

        // Option line detection: ①..⑩ or 1...9. or 1) 2) or (1) (2)
        const circleMatch = line.match(/^([①-⑩])\s*(.+)/);
        const numMatch = line.match(/^([1-9])[\.\)\)]\s*(.+)/);
        const parenMatch = line.match(/^\(([1-9])\)\s*(.+)/);

        if (circleMatch) {
          const circles = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];
          const num = circles.indexOf(circleMatch[1]) + 1;
          optionLines.push({ text: circleMatch[2], num, symbol: circleMatch[1] });
        } else if (numMatch) {
          optionLines.push({ text: numMatch[2], num: parseInt(numMatch[1], 10) });
        } else if (parenMatch) {
          optionLines.push({ text: parenMatch[2], num: parseInt(parenMatch[1], 10) });
        } else {
          // Question body text (first non-option, non-meta line or concatenated)
          if (!qText) {
            // Strip leading question number if present e.g. "1. " or "Q1. "
            qText = line.replace(/^(Q?\d+[\.\)\:]\s*)/i, '').trim();
          } else {
            qText += ' ' + line;
          }
        }
      }

      if (!qText) {
        errorMsgs.push(`${idx + 1}번째 블록에서 문제 내용을 찾을 수 없습니다.`);
        continue;
      }

      // Determine type based on features
      if (optionLines.length >= 2) {
        type = 'multiple_choice';
        options = optionLines.map((opt) => ({
          id: generateId('opt'),
          text: opt.text,
        }));

        // Convert answer symbol or number to option id
        let selectedIndex = -1;
        const cleanAns = correctAnswer.toUpperCase().replace(/\s+/g, '');
        const circles = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];

        if (circles.includes(cleanAns)) {
          selectedIndex = circles.indexOf(cleanAns);
        } else if (/^[1-9]$/.test(cleanAns)) {
          selectedIndex = parseInt(cleanAns, 10) - 1;
        }

        if (selectedIndex >= 0 && selectedIndex < options.length) {
          correctAnswer = options[selectedIndex].id;
        } else if (options.length > 0) {
          // Default to first option if unmatched
          correctAnswer = options[0].id;
        }
      } else if (
        correctAnswer.toUpperCase() === 'O' ||
        correctAnswer.toUpperCase() === 'X' ||
        qText.includes('(O/X)') ||
        qText.includes('O/X')
      ) {
        type = 'ox';
        correctAnswer = correctAnswer.toUpperCase() === 'X' ? 'X' : 'O';
      } else {
        type = 'short_answer';
        if (!correctAnswer) {
          correctAnswer = '정답';
        }
      }

      questions.push({
        id: generateId('q'),
        type,
        text: qText,
        options: type === 'multiple_choice' ? options : undefined,
        correctAnswer,
        explanation,
        timeLimit: defaultTimeLimit,
      });
    } catch (err) {
      errorMsgs.push(`${idx + 1}번째 문제 처리 중 오류가 발생했습니다.`);
    }
  }

  return {
    success: questions.length > 0,
    questions,
    errorMsgs,
  };
}

export function BulkQuestionImportModal({
  isOpen,
  onClose,
  onImportQuestions,
  defaultTimeLimit = 30,
}: BulkQuestionImportModalProps) {
  const [inputText, setInputText] = useState(SAMPLE_TEXT);
  const [previewQuestions, setPreviewQuestions] = useState<Question[] | null>(null);
  const [errorMessages, setErrorMessages] = useState<string[]>([]);

  if (!isOpen) return null;

  const handlePreview = () => {
    const res = parseBulkTextToQuestions(inputText, defaultTimeLimit);
    setPreviewQuestions(res.questions);
    setErrorMessages(res.errorMsgs);
  };

  const handleConfirm = () => {
    if (previewQuestions && previewQuestions.length > 0) {
      onImportQuestions(previewQuestions);
      onClose();
    }
  };

  const getTypeBadge = (type: QuestionType) => {
    switch (type) {
      case 'multiple_choice':
        return 'bg-indigo-100 text-indigo-700';
      case 'ox':
        return 'bg-emerald-100 text-emerald-700';
      case 'short_answer':
        return 'bg-amber-100 text-amber-700';
    }
  };

  const getTypeName = (type: QuestionType) => {
    switch (type) {
      case 'multiple_choice':
        return '객관식';
      case 'ox':
        return 'OX 퀴즈';
      case 'short_answer':
        return '단답형';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-fade-in">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-bold font-serif text-slate-900">여러 문제 한 번에 입력</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {previewQuestions === null ? (
            /* Step 1: Input text */
            <div className="space-y-4">
              <div className="bg-indigo-50/60 border border-indigo-100 rounded-xl p-4 text-xs sm:text-sm text-indigo-900 leading-relaxed">
                <p className="font-bold mb-1">💡 문제 입력 규칙 안내</p>
                <p>• 각 문제 사이에는 빈 줄을 넣어 구분해 주세요.</p>
                <p>• ①, ②, ③, ④ 보기가 있으면 <strong>객관식</strong>으로 자동 인식됩니다.</p>
                <p>• 정답이 O 또는 X이면 <strong>OX 퀴즈</strong>로 자동 인식됩니다.</p>
                <p>• '해설:' 은 선택 사항입니다.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                  문제 텍스트 입력
                </label>
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  rows={12}
                  className="w-full p-4 font-mono text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden bg-slate-50/30"
                  placeholder="텍스트를 복사해서 붙여넣으세요..."
                />
              </div>
            </div>
          ) : (
            /* Step 2: Preview parsed result */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  파싱 완료 ({previewQuestions.length}개 문제 감지됨)
                </h4>
                <button
                  onClick={() => setPreviewQuestions(null)}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-bold underline"
                >
                  ← 텍스트 다시 수정
                </button>
              </div>

              {errorMessages.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>일부 블록 주의사항</span>
                  </div>
                  {errorMessages.map((msg, i) => (
                    <p key={i}>• {msg}</p>
                  ))}
                </div>
              )}

              {previewQuestions.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-500 space-y-2">
                  <AlertCircle className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="font-bold">파싱 가능한 문제를 찾지 못했습니다.</p>
                  <p className="text-xs">상단의 형식을 참고하여 텍스트를 수정해 주세요.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
                  {previewQuestions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-800 font-mono">
                          #{idx + 1}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${getTypeBadge(
                            q.type
                          )}`}
                        >
                          {getTypeName(q.type)}
                        </span>
                      </div>

                      <p className="font-semibold text-slate-900">{q.text}</p>

                      {q.options && (
                        <div className="grid grid-cols-2 gap-1.5 pl-2 text-xs text-slate-600">
                          {q.options.map((opt, oIdx) => (
                            <div
                              key={opt.id}
                              className={`p-1.5 rounded ${
                                opt.id === q.correctAnswer
                                  ? 'bg-emerald-100 text-emerald-800 font-bold'
                                  : 'bg-white'
                              }`}
                            >
                              {oIdx + 1}. {opt.text}
                            </div>
                          ))}
                        </div>
                      )}

                      {q.explanation && (
                        <p className="text-xs text-slate-500 bg-white p-2 rounded border border-slate-100">
                          해설: {q.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-700 transition-colors"
          >
            취소
          </button>

          {previewQuestions === null ? (
            <button
              onClick={handlePreview}
              className="px-5 py-2 text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition-colors flex items-center gap-2"
            >
              <Eye className="w-4 h-4" />
              <span>미리보기</span>
            </button>
          ) : (
            <button
              onClick={handleConfirm}
              disabled={previewQuestions.length === 0}
              className="px-6 py-2 text-sm font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl shadow-xs transition-colors flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{previewQuestions.length}개 문제 추가하기</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
