import React, { useState } from 'react';
import { Question, QuestionType, Option, QuestionDifficulty } from '../types/quiz';
import { compressImage } from '../utils/imageCompressor';
import { generateId } from '../utils/storage';
import {
  X,
  Upload,
  Trash2,
  Check,
  Plus,
  Image as ImageIcon,
  Clock,
  HelpCircle,
  Star,
  Tag,
  ChevronDown,
} from 'lucide-react';

interface QuestionEditorModalProps {
  isOpen: boolean;
  question: Partial<Question> | null;
  defaultTimeLimit: number;
  onSave: (question: Question) => void;
  onClose: () => void;
  onShowToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export const QuestionEditorModal: React.FC<QuestionEditorModalProps> = ({
  isOpen,
  question,
  defaultTimeLimit,
  onSave,
  onClose,
  onShowToast,
}) => {
  if (!isOpen) return null;

  const [type, setType] = useState<QuestionType>(question?.type || 'multiple_choice');
  const [text, setText] = useState(question?.text || '');
  const [explanation, setExplanation] = useState(question?.explanation || '');
  const [image, setImage] = useState<string | undefined>(question?.image);
  const [isCompressingImage, setIsCompressingImage] = useState(false);

  // Time Limit state
  const initialTime = question?.timeLimit !== undefined ? question.timeLimit : defaultTimeLimit;
  const [timeLimit, setTimeLimit] = useState<number>(initialTime);
  const [isCustomTime, setIsCustomTime] = useState(![0, 10, 20, 30, 60].includes(initialTime));

  // Options for multiple choice (min 2, max 6)
  const initialOptions: Option[] = question?.options && question.options.length >= 2
    ? question.options
    : [
        { id: generateId('opt'), text: '보기 1' },
        { id: generateId('opt'), text: '보기 2' },
        { id: generateId('opt'), text: '보기 3' },
        { id: generateId('opt'), text: '보기 4' },
      ];
  const [options, setOptions] = useState<Option[]>(initialOptions);

  // Correct answer state
  const [correctAnswer, setCorrectAnswer] = useState<string>(
    question?.correctAnswer || (type === 'multiple_choice' ? initialOptions[0].id : type === 'ox' ? 'O' : '')
  );

  // Metadata states (Phase 3)
  const [grade, setGrade] = useState<string>(question?.grade || '');
  const [subject, setSubject] = useState<string>(question?.subject || '');
  const [unit, setUnit] = useState<string>(question?.unit || '');
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>(question?.difficulty || '보통');
  const [tagsInput, setTagsInput] = useState<string>(question?.tags ? question.tags.join(', ') : '');
  const [isFavorite, setIsFavorite] = useState<boolean>(Boolean(question?.isFavorite));

  // Switch Question Type handler
  const handleTypeChange = (newType: QuestionType) => {
    setType(newType);
    if (newType === 'multiple_choice') {
      if (!options || options.length < 2) {
        const opts = [
          { id: generateId('opt'), text: '보기 1' },
          { id: generateId('opt'), text: '보기 2' },
          { id: generateId('opt'), text: '보기 3' },
          { id: generateId('opt'), text: '보기 4' },
        ];
        setOptions(opts);
        setCorrectAnswer(opts[0].id);
      } else {
        setCorrectAnswer(options[0].id);
      }
    } else if (newType === 'ox') {
      setCorrectAnswer('O');
    } else if (newType === 'short_answer') {
      setCorrectAnswer('');
    }
  };

  // Image Upload Handler
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.match(/^image\/(png|jpeg|jpg|webp)$/i)) {
      onShowToast('PNG, JPG, JPEG, WEBP 형식의 이미지 파일만 지원됩니다.', 'error');
      return;
    }

    try {
      setIsCompressingImage(true);
      const compressed = await compressImage(file, 1000, 1000, 0.8);
      setImage(compressed);
      onShowToast('이미지가 첨부되었습니다.', 'success');
    } catch (err) {
      console.error(err);
      onShowToast('이미지를 처리하는 중 오류가 발생했습니다.', 'error');
    } finally {
      setIsCompressingImage(false);
    }
  };

  // Option Handlers for Multiple Choice
  const handleOptionTextChange = (id: string, newText: string) => {
    setOptions((prev) => prev.map((opt) => (opt.id === id ? { ...opt, text: newText } : opt)));
  };

  const handleAddOption = () => {
    if (options.length >= 6) {
      onShowToast('보기는 최대 6개까지만 추가할 수 있습니다.', 'info');
      return;
    }
    const newOpt = { id: generateId('opt'), text: `보기 ${options.length + 1}` };
    setOptions((prev) => [...prev, newOpt]);
  };

  const handleRemoveOption = (id: string) => {
    if (options.length <= 2) {
      onShowToast('보기는 최소 2개 이상이어야 합니다.', 'info');
      return;
    }
    const filtered = options.filter((opt) => opt.id !== id);
    setOptions(filtered);
    if (correctAnswer === id) {
      setCorrectAnswer(filtered[0].id);
    }
  };

  // Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!text.trim()) {
      onShowToast('문제 내용을 입력해 주세요.', 'error');
      return;
    }

    if (type === 'multiple_choice') {
      const emptyOpt = options.find((o) => !o.text.trim());
      if (emptyOpt) {
        onShowToast('모든 보기의 내용을 입력해 주세요.', 'error');
        return;
      }
      if (!correctAnswer) {
        onShowToast('정답 보기를 선택해 주세요.', 'error');
        return;
      }
    } else if (type === 'ox') {
      if (correctAnswer !== 'O' && correctAnswer !== 'X') {
        onShowToast('O 또는 X 중 정답을 선택해 주세요.', 'error');
        return;
      }
    } else if (type === 'short_answer') {
      if (!correctAnswer.trim()) {
        onShowToast('단답형 정답 문구를 입력해 주세요.', 'error');
        return;
      }
    }

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const newQuestion: Question = {
      id: question?.id || generateId('q'),
      type,
      text: text.trim(),
      options: type === 'multiple_choice' ? options : undefined,
      correctAnswer: correctAnswer.trim(),
      explanation: explanation.trim() || undefined,
      image,
      timeLimit,
      grade: grade.trim() || undefined,
      subject: subject.trim() || undefined,
      unit: unit.trim() || undefined,
      difficulty,
      tags: parsedTags,
      isFavorite,
    };

    onSave(newQuestion);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full my-8 border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-lg">
              {question?.id ? '문제 수정' : '새 문제 추가'}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsFavorite(!isFavorite)}
              className={`p-1.5 rounded-lg border transition-colors flex items-center gap-1 text-xs font-bold ${
                isFavorite
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-100'
              }`}
            >
              <Star className={`w-4 h-4 ${isFavorite ? 'fill-amber-400 text-amber-500' : ''}`} />
              <span>{isFavorite ? '즐겨찾기됨' : '즐겨찾기'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <form id="question-form" onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* 1. Question Type Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              문제 유형
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'multiple_choice', label: '① 객관식' },
                { id: 'ox', label: '② OX' },
                { id: 'short_answer', label: '③ 단답형' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTypeChange(t.id as QuestionType)}
                  className={`py-3 px-3 text-sm font-bold rounded-xl border text-center transition-all ${
                    type === t.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Question Text */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              문제 내용 <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="문제를 입력하세요... (예: 태양계에서 가장 큰 행성은 무엇인가요?)"
              className="w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              required
            />
          </div>

          {/* 3. Image Attachment */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              문제 이미지 (선택)
            </label>
            {image ? (
              <div className="relative inline-block border border-slate-200 rounded-xl overflow-hidden bg-slate-50 p-2 max-w-sm">
                <img
                  src={image}
                  alt="문제 첨부 이미지"
                  className="max-h-48 rounded-lg object-contain mx-auto"
                />
                <button
                  type="button"
                  onClick={() => setImage(undefined)}
                  className="absolute top-3 right-3 bg-rose-600 text-white p-1.5 rounded-lg shadow-md hover:bg-rose-700 transition-colors"
                  title="이미지 삭제"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer transition-colors border-dashed">
                  <Upload className="w-4 h-4 text-slate-500" />
                  <span>이미지 업로드 (PNG, JPG, WEBP)</span>
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/jpg, image/webp"
                    onChange={handleImageUpload}
                    className="hidden"
                    disabled={isCompressingImage}
                  />
                </label>
                {isCompressingImage && <span className="text-xs text-slate-500">이미지 압축 중...</span>}
              </div>
            )}
          </div>

          {/* 4. Type Specific Answers */}
          {type === 'multiple_choice' && (
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  보기 목록 (정답 클릭) <span className="text-rose-500">*</span>
                </span>
                <span className="text-xs text-slate-500">2개 ~ 6개까지 가능</span>
              </div>

              {options.map((opt, idx) => {
                const isSelected = correctAnswer === opt.id;
                return (
                  <div key={opt.id} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCorrectAnswer(opt.id)}
                      className={`w-8 h-8 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 border transition-all ${
                        isSelected
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                          : 'bg-white text-slate-500 border-slate-300 hover:border-slate-400'
                      }`}
                      title={isSelected ? '정답' : '정답으로 지정'}
                    >
                      {isSelected ? <Check className="w-4 h-4 stroke-[3]" /> : idx + 1}
                    </button>

                    <input
                      type="text"
                      value={opt.text}
                      onChange={(e) => handleOptionTextChange(opt.id, e.target.value)}
                      placeholder={`보기 ${idx + 1}`}
                      className={`flex-1 px-3 py-2 text-sm bg-white border rounded-lg focus:outline-none focus:ring-2 ${
                        isSelected
                          ? 'border-emerald-400 ring-emerald-200 font-semibold text-slate-900'
                          : 'border-slate-200 focus:ring-indigo-500 text-slate-700'
                      }`}
                    />

                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(opt.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 transition-colors"
                        title="보기 삭제"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}

              {options.length < 6 && (
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="w-full mt-2 py-2 rounded-lg border border-dashed border-indigo-200 text-indigo-600 hover:bg-indigo-50/50 text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>보기 추가</span>
                </button>
              )}
            </div>
          )}

          {type === 'ox' && (
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
              <span className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                정답 선택 <span className="text-rose-500">*</span>
              </span>
              <div className="grid grid-cols-2 gap-4">
                {['O', 'X'].map((val) => {
                  const isSelected = correctAnswer === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCorrectAnswer(val)}
                      className={`py-6 rounded-xl font-black text-2xl border flex items-center justify-center gap-2 transition-all ${
                        isSelected
                          ? val === 'O'
                            ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                            : 'bg-rose-600 text-white border-rose-600 shadow-md'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span>{val}</span>
                      {isSelected && <Check className="w-6 h-6 stroke-[3]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {type === 'short_answer' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                정답 문구 (교사 공개용) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={correctAnswer}
                onChange={(e) => setCorrectAnswer(e.target.value)}
                placeholder="예: 세종대왕, 훈민정음"
                className="w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
          )}

          {/* 5. Time Limit */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              제한 시간
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {[
                { label: '제한 없음', val: 0 },
                { label: '10초', val: 10 },
                { label: '20초', val: 20 },
                { label: '30초', val: 30 },
                { label: '60초', val: 60 },
              ].map((p) => (
                <button
                  key={p.val}
                  type="button"
                  onClick={() => {
                    setTimeLimit(p.val);
                    setIsCustomTime(false);
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${
                    !isCustomTime && timeLimit === p.val
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {p.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setIsCustomTime(true)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${
                  isCustomTime
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                직접 입력
              </button>
            </div>

            {isCustomTime && (
              <div className="flex items-center gap-2 mt-2">
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={timeLimit || ''}
                  onChange={(e) => setTimeLimit(Math.max(1, parseInt(e.target.value) || 0))}
                  placeholder="초 단위 입력 (예: 45)"
                  className="w-36 px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800"
                />
                <span className="text-xs text-slate-500 font-medium">초</span>
              </div>
            )}
          </div>

          {/* 6. Classification Metadata (A-1) */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <span className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              문제 분류 정보 (선택)
            </span>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {/* Grade */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">학년</label>
                <input
                  type="text"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  placeholder="예: 6학년"
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-800"
                />
              </div>

              {/* Subject */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">교과</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="예: 수학"
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-800"
                />
              </div>

              {/* Unit */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">단원</label>
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="예: 1. 분수의 나눗셈"
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-800"
                />
              </div>

              {/* Difficulty */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">난이도</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as QuestionDifficulty)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-800 font-medium"
                >
                  <option value="쉬움">쉬움</option>
                  <option value="보통">보통</option>
                  <option value="어려움">어려움</option>
                </select>
              </div>
            </div>

            {/* Tags */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                태그 (쉼표로 구분하여 여러 개 입력)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="예: 분수, 핵심개념, 단원정리"
                className="w-full px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-800 text-xs"
              />
            </div>
          </div>

          {/* 7. Explanation */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              해설 (선택)
            </label>
            <textarea
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="정답 공개 시 표시될 해설이나 설명을 작성하세요."
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </form>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-slate-50 border-t border-slate-100 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200/60 rounded-xl border border-slate-300 transition-colors"
          >
            취소
          </button>
          <button
            type="submit"
            form="question-form"
            className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors"
          >
            저장하기
          </button>
        </div>
      </div>
    </div>
  );
};
