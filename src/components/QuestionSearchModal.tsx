import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  Filter,
  Star,
  CheckSquare,
  Square,
  PlusCircle,
  HelpCircle,
  Tag,
  BookOpen,
  GraduationCap,
} from 'lucide-react';
import {
  Question,
  QuestionDifficulty,
  QuestionType,
} from '../types/quiz';
import {
  searchQuestionsAcrossSets,
  SearchedQuestionItem,
  getQuizSets,
  saveQuizSet,
  generateId,
} from '../utils/storage';

interface QuestionSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportQuestions: (importedQuestions: Question[]) => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const GRADE_OPTIONS = ['전체', '1학년', '2학년', '3학년', '4학년', '5학년', '6학년', '중학교', '고등학교', '기타'];
const DIFFICULTY_OPTIONS = ['전체', '쉬움', '보통', '어려움'];
const TYPE_OPTIONS: { label: string; value: string }[] = [
  { label: '전체', value: '전체' },
  { label: '객관식', value: 'multiple_choice' },
  { label: 'OX', value: 'ox' },
  { label: '단답형', value: 'short_answer' },
];

export function QuestionSearchModal({
  isOpen,
  onClose,
  onImportQuestions,
  onShowToast,
}: QuestionSearchModalProps) {
  const [searchText, setSearchText] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('전체');
  const [selectedSubject, setSelectedSubject] = useState('전체');
  const [selectedDifficulty, setSelectedDifficulty] = useState('전체');
  const [selectedType, setSelectedType] = useState('전체');
  const [favoriteOnly, setFavoriteOnly] = useState(false);

  const [selectedQIds, setSelectedQIds] = useState<Set<string>>(new Set());

  // Dynamically extract unique subjects across all sets
  const availableSubjects = useMemo(() => {
    const sets = getQuizSets();
    const subs = new Set<string>();
    subs.add('전체');
    sets.forEach((s) => {
      if (s.subject) subs.add(s.subject);
      s.questions.forEach((q) => {
        if (q.subject) subs.add(q.subject);
      });
    });
    return Array.from(subs);
  }, [isOpen]);

  if (!isOpen) return null;

  // Search results
  const searchResults = searchQuestionsAcrossSets({
    searchText,
    grade: selectedGrade,
    subject: selectedSubject,
    difficulty: selectedDifficulty,
    type: selectedType,
    favoriteOnly,
  });

  const toggleSelectAll = () => {
    if (selectedQIds.size === searchResults.length) {
      setSelectedQIds(new Set());
    } else {
      const allIds = new Set(searchResults.map((r) => `${r.parentSetId}_${r.question.id}`));
      setSelectedQIds(allIds);
    }
  };

  const toggleSelectOne = (key: string) => {
    const next = new Set(selectedQIds);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSelectedQIds(next);
  };

  const handleToggleStar = (parentSetId: string, questionId: string) => {
    const sets = getQuizSets();
    const targetSet = sets.find((s) => s.id === parentSetId);
    if (!targetSet) return;

    const updatedQuestions = targetSet.questions.map((q) =>
      q.id === questionId ? { ...q, isFavorite: !q.isFavorite } : q
    );

    saveQuizSet({ ...targetSet, questions: updatedQuestions });
    onShowToast('문제 즐겨찾기 상태가 변경되었습니다.', 'info');
  };

  const handleExecuteImport = () => {
    if (selectedQIds.size === 0) {
      onShowToast('가져올 문제를 최소 하나 이상 선택해 주세요.', 'error');
      return;
    }

    const itemsToImport: Question[] = [];

    searchResults.forEach((item) => {
      const key = `${item.parentSetId}_${item.question.id}`;
      if (selectedQIds.has(key)) {
        // Clone with brand new ID & options IDs
        const newQId = generateId('q');
        let options = undefined;

        if (item.question.type === 'multiple_choice' && item.question.options) {
          const optMap = new Map<string, string>();
          options = item.question.options.map((opt) => {
            const newOptId = generateId('opt');
            optMap.set(opt.id, newOptId);
            return { id: newOptId, text: opt.text };
          });

          let corr = item.question.correctAnswer;
          if (optMap.has(corr)) corr = optMap.get(corr)!;
          else if (options[0]) corr = options[0].id;

          itemsToImport.push({
            ...item.question,
            id: newQId,
            options,
            correctAnswer: corr,
          });
        } else {
          itemsToImport.push({
            ...item.question,
            id: newQId,
          });
        }
      }
    });

    onImportQuestions(itemsToImport);
    onShowToast(`${itemsToImport.length}개 문제를 현재 퀴즈 세트로 가져왔습니다.`, 'success');
    onClose();
  };

  const isAllSelected = searchResults.length > 0 && selectedQIds.size === searchResults.length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-indigo-600" />
            <h3 className="font-serif font-bold text-lg text-slate-900">
              문제 통합 검색 및 가져오기 (재사용)
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Controls Bar */}
        <div className="p-5 border-b border-slate-100 bg-white space-y-3">
          {/* Search Input Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="문제 내용, 교과, 단원, 태그 검색어 입력..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
          </div>

          {/* Filters Row */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
            {/* Grade */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">학년</label>
              <select
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium"
              >
                {GRADE_OPTIONS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            {/* Subject */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">교과</label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium"
              >
                {availableSubjects.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {/* Difficulty */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">난이도</label>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium"
              >
                {DIFFICULTY_OPTIONS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {/* Question Type */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">문제 유형</label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium"
              >
                {TYPE_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            {/* Favorite Filter Toggle */}
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setFavoriteOnly(!favoriteOnly)}
                className={`w-full py-2 px-3 rounded-lg border font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  favoriteOnly
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${favoriteOnly ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}`} />
                <span>즐겨찾기만</span>
              </button>
            </div>
          </div>
        </div>

        {/* Results Toolbar */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs font-bold text-slate-600">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleSelectAll}
              className="flex items-center gap-1.5 text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
            >
              {isAllSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
              <span>{isAllSelected ? '모두 선택 해제' : '전체 선택'}</span>
            </button>
            <span>검색 결과: <strong className="text-slate-900 font-mono">{searchResults.length}</strong>개</span>
          </div>

          {selectedQIds.size > 0 && (
            <span className="text-indigo-700 font-bold bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200">
              {selectedQIds.size}개 선택됨
            </span>
          )}
        </div>

        {/* Search Results List */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1 bg-slate-50/50">
          {searchResults.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <HelpCircle className="w-10 h-10 mx-auto text-slate-300" />
              <p className="font-bold text-slate-600">검색 조건에 맞는 문제가 없습니다.</p>
              <p className="text-xs">검색어나 필터 조건을 변경하여 다시 시도해 보세요.</p>
            </div>
          ) : (
            searchResults.map((item) => {
              const key = `${item.parentSetId}_${item.question.id}`;
              const isSelected = selectedQIds.has(key);
              const q = item.question;

              return (
                <div
                  key={key}
                  onClick={() => toggleSelectOne(key)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer bg-white space-y-2 ${
                    isSelected
                      ? 'border-indigo-600 ring-2 ring-indigo-100 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSelectOne(key);
                        }}
                        className="mt-0.5 text-indigo-600 cursor-pointer"
                      >
                        {isSelected ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 text-slate-300" />}
                      </button>

                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 font-bold text-slate-600">
                            {q.type === 'multiple_choice' ? '객관식' : q.type === 'ox' ? 'OX' : '단답형'}
                          </span>

                          <span className="text-slate-400">|</span>

                          <span className="text-slate-600 font-medium">
                            출처: <strong>{item.parentSetTitle}</strong>
                          </span>

                          {(q.grade || item.parentSetGrade) && (
                            <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-bold">
                              {q.grade || item.parentSetGrade}
                            </span>
                          )}

                          {(q.subject || item.parentSetSubject) && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold">
                              {q.subject || item.parentSetSubject}
                            </span>
                          )}

                          {q.unit && (
                            <span className="text-slate-500 font-medium">
                              [{q.unit}]
                            </span>
                          )}

                          {q.difficulty && (
                            <span className={`px-2 py-0.5 rounded-md font-bold ${
                              q.difficulty === '어려움' ? 'bg-rose-50 text-rose-700' : q.difficulty === '쉬움' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-700'
                            }`}>
                              난이도: {q.difficulty}
                            </span>
                          )}
                        </div>

                        <p className="font-serif font-bold text-slate-900 text-sm leading-snug">
                          {q.text}
                        </p>

                        {/* Options preview for multiple choice */}
                        {q.type === 'multiple_choice' && q.options && (
                          <div className="grid grid-cols-2 gap-1 text-xs text-slate-600 pt-1">
                            {q.options.map((opt, i) => (
                              <span key={opt.id} className={opt.id === q.correctAnswer ? 'font-bold text-emerald-700' : ''}>
                                {i + 1}. {opt.text} {opt.id === q.correctAnswer && '✓'}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Tags */}
                        {q.tags && q.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {q.tags.map((t, i) => (
                              <span key={i} className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md flex items-center gap-0.5">
                                <Tag className="w-2.5 h-2.5 text-slate-400" />
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Star Favorite Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleStar(item.parentSetId, q.id);
                      }}
                      className="p-1.5 text-slate-400 hover:text-amber-500 transition-colors cursor-pointer shrink-0"
                    >
                      <Star className={`w-5 h-5 ${q.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs text-slate-500 font-medium">
            * 가져온 문제는 완전히 새로운 ID로 현재 세트에 독립적으로 복사됩니다.
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition-colors cursor-pointer"
            >
              취소
            </button>
            <button
              onClick={handleExecuteImport}
              disabled={selectedQIds.size === 0}
              className={`px-5 py-2 rounded-xl font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 ${
                selectedQIds.size > 0
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>선택한 문제 가져오기 ({selectedQIds.size}개)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
