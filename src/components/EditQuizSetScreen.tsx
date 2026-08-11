import React, { useState } from 'react';
import { QuizSet, Question } from '../types/quiz';
import { QuestionEditorModal } from './QuestionEditorModal';
import { BulkQuestionImportModal } from './BulkQuestionImportModal';
import { QuestionSearchModal } from './QuestionSearchModal';
import { saveQuizSet, generateId, getQuizSets } from '../utils/storage';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Copy,
  Edit3,
  ArrowUp,
  ArrowDown,
  Clock,
  HelpCircle,
  Save,
  Check,
  Shuffle,
  GripVertical,
  FolderDown,
  FileText,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp,
  Search,
  Tag,
  Star,
} from 'lucide-react';

interface EditQuizSetScreenProps {
  quizSet: QuizSet;
  onBackToHome: () => void;
  onSaveSet: (updatedSet: QuizSet) => void;
  onShowToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export const EditQuizSetScreen: React.FC<EditQuizSetScreenProps> = ({
  quizSet,
  onBackToHome,
  onSaveSet,
  onShowToast,
}) => {
  const [title, setTitle] = useState(quizSet.title);
  const [description, setDescription] = useState(quizSet.description || '');
  const [shuffleQuestions, setShuffleQuestions] = useState(quizSet.shuffleQuestions);
  const [defaultTimeLimit, setDefaultTimeLimit] = useState(quizSet.defaultTimeLimit || 30);
  const [questions, setQuestions] = useState<Question[]>(quizSet.questions || []);

  // Metadata states (Phase 3 A-5)
  const [grade, setGrade] = useState(quizSet.grade || '');
  const [subject, setSubject] = useState(quizSet.subject || '');
  const [unit, setUnit] = useState(quizSet.unit || '');
  const [tagsInput, setTagsInput] = useState(quizSet.tags ? quizSet.tags.join(', ') : '');
  const [isFavorite, setIsFavorite] = useState(Boolean(quizSet.isFavorite));
  const [isClassificationOpen, setIsClassificationOpen] = useState(
    Boolean(quizSet.grade || quizSet.subject || quizSet.unit || (quizSet.tags && quizSet.tags.length > 0))
  );

  const [activeModalQuestion, setActiveModalQuestion] = useState<Partial<Question> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isSaved, setIsSaved] = useState(true);

  // Selection mode state
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Drag-and-drop state
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const handleFieldChange = () => {
    setIsSaved(false);
  };

  const handleSaveAll = () => {
    if (!title.trim()) {
      onShowToast('문제 세트 제목을 입력해 주세요.', 'error');
      return;
    }

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const updatedSet: QuizSet = {
      ...quizSet,
      title: title.trim(),
      description: description.trim(),
      shuffleQuestions,
      defaultTimeLimit,
      questions,
      grade: grade.trim() || undefined,
      subject: subject.trim() || undefined,
      unit: unit.trim() || undefined,
      tags: parsedTags,
      isFavorite,
      updatedAt: new Date().toISOString(),
    };

    const res = saveQuizSet(updatedSet);
    if (res.success) {
      setIsSaved(true);
      onSaveSet(updatedSet);
      onShowToast('문제 세트가 저장되었습니다.', 'success');
    } else {
      onShowToast(res.message || '저장 공간이 부족하여 저장하지 못했습니다.', 'error');
    }
  };

  // Question modal handlers
  const handleOpenAddModal = () => {
    setActiveModalQuestion(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (q: Question) => {
    setActiveModalQuestion(q);
    setIsModalOpen(true);
  };

  const handleSaveQuestionModal = (savedQ: Question) => {
    let updatedList: Question[];
    const existingIndex = questions.findIndex((q) => q.id === savedQ.id);

    if (existingIndex >= 0) {
      updatedList = [...questions];
      updatedList[existingIndex] = savedQ;
    } else {
      updatedList = [...questions, savedQ];
    }

    setQuestions(updatedList);
    setIsModalOpen(false);
    setIsSaved(false);

    // Auto save
    const updatedSet: QuizSet = {
      ...quizSet,
      title: title.trim() || '제목 없음',
      description: description.trim(),
      shuffleQuestions,
      defaultTimeLimit,
      questions: updatedList,
      updatedAt: new Date().toISOString(),
    };
    saveQuizSet(updatedSet);
    onSaveSet(updatedSet);
    setIsSaved(true);
    onShowToast('문제가 저장되었습니다.', 'success');
  };

  const handleDeleteQuestion = (id: string) => {
    const updated = questions.filter((q) => q.id !== id);
    setQuestions(updated);
    setIsSaved(false);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    onShowToast('문제가 삭제되었습니다.', 'info');
  };

  const handleDuplicateQuestion = (q: Question) => {
    const dup: Question = {
      ...q,
      id: generateId('q'),
      text: `${q.text} (복사본)`,
      options: q.options ? q.options.map((opt) => ({ ...opt, id: generateId('opt') })) : undefined,
    };

    // Insert right after original
    const idx = questions.findIndex((item) => item.id === q.id);
    const updated = [...questions];
    if (idx >= 0) {
      updated.splice(idx + 1, 0, dup);
    } else {
      updated.push(dup);
    }

    setQuestions(updated);
    setIsSaved(false);
    onShowToast('문제가 복제되었습니다.', 'success');
  };

  // Batch actions
  const handleToggleSelect = (qId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedIds.size === questions.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(questions.map((q) => q.id)));
    }
  };

  const handleBatchDelete = () => {
    if (selectedIds.size === 0) return;
    if (window.confirm(`선택한 ${selectedIds.size}개 문제를 삭제하시겠습니까?`)) {
      const updated = questions.filter((q) => !selectedIds.has(q.id));
      setQuestions(updated);
      setSelectedIds(new Set());
      setIsSaved(false);
      onShowToast(`${selectedIds.size}개 문제가 삭제되었습니다.`, 'info');
    }
  };

  const handleBatchDuplicate = () => {
    if (selectedIds.size === 0) return;
    const duplicatedItems: Question[] = [];
    questions.forEach((q) => {
      duplicatedItems.push(q);
      if (selectedIds.has(q.id)) {
        duplicatedItems.push({
          ...q,
          id: generateId('q'),
          text: `${q.text} (복사본)`,
          options: q.options ? q.options.map((opt) => ({ ...opt, id: generateId('opt') })) : undefined,
        });
      }
    });

    setQuestions(duplicatedItems);
    setSelectedIds(new Set());
    setIsSaved(false);
    onShowToast(`${selectedIds.size}개 문제가 복제되었습니다.`, 'success');
  };

  // Import from other sets / Bulk text handlers
  const handleAddImportedQuestions = (imported: Question[]) => {
    const updated = [...questions, ...imported];
    setQuestions(updated);
    setIsSaved(false);
    onShowToast(`${imported.length}개 문제가 성공적으로 추가되었습니다.`, 'success');
  };

  const handleMoveQuestion = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= questions.length) return;

    const updated = [...questions];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);

    setQuestions(updated);
    setIsSaved(false);
  };

  // Drag & drop ordering
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const updated = [...questions];
    const [draggedItem] = updated.splice(draggedIndex, 1);
    updated.splice(index, 0, draggedItem);

    setDraggedIndex(index);
    setQuestions(updated);
    setIsSaved(false);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'multiple_choice':
        return { label: '객관식', class: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'ox':
        return { label: 'OX', class: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'short_answer':
        return { label: '단답형', class: 'bg-purple-50 text-purple-700 border-purple-200' };
      default:
        return { label: '기타', class: 'bg-slate-50 text-slate-700 border-slate-200' };
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Header Controls */}
      <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-200">
        <button
          onClick={onBackToHome}
          className="flex items-center gap-2 text-slate-600 hover:text-slate-900 font-medium text-sm px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>홈으로 돌아가기</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 font-medium">
            {isSaved ? (
              <span className="inline-flex items-center gap-1 text-emerald-600 font-bold">
                <Check className="w-3.5 h-3.5" /> 저장됨
              </span>
            ) : (
              <span className="text-amber-600 font-bold">수정 내용 있음</span>
            )}
          </span>

          <button
            onClick={handleSaveAll}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-xs transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>세트 저장</span>
          </button>
        </div>
      </div>

      {/* Quiz Set Settings Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs mb-8 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold font-serif text-slate-900 flex items-center gap-2">
            문제 세트 기본 설정
          </h3>

          <button
            type="button"
            onClick={() => {
              setIsFavorite(!isFavorite);
              handleFieldChange();
            }}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
              isFavorite
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Star className={`w-4 h-4 ${isFavorite ? 'fill-amber-400 text-amber-500' : ''}`} />
            <span>{isFavorite ? '즐겨찾기 문제 세트' : '즐겨찾기 추가'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              문제 세트 제목 <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                handleFieldChange();
              }}
              placeholder="예: 5학년 과학 3단원 형성평가"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-900 font-bold text-base focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              간단한 설명 (선택)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                handleFieldChange();
              }}
              placeholder="퀴즈에 대한 간단한 설명을 입력하세요..."
              className="w-full px-4 py-2 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              기본 제한 시간
            </label>
            <select
              value={defaultTimeLimit}
              onChange={(e) => {
                setDefaultTimeLimit(Number(e.target.value));
                handleFieldChange();
              }}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            >
              <option value={0}>제한 없음</option>
              <option value={10}>10초</option>
              <option value={20}>20초</option>
              <option value={30}>30초 (기본값)</option>
              <option value={60}>60초</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Shuffle className="w-3.5 h-3.5 text-slate-500" />
              기본 문제 순서 섞기
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer mt-1">
              <input
                type="checkbox"
                checked={shuffleQuestions}
                onChange={(e) => {
                  setShuffleQuestions(e.target.checked);
                  handleFieldChange();
                }}
                className="w-4 h-4 text-indigo-600 rounded-md focus:ring-indigo-500 border-slate-300"
              />
              <span className="text-sm text-slate-700 font-medium">
                퀴즈 시작 시 기본으로 무작위 섞기 활성화
              </span>
            </label>
          </div>
        </div>

        {/* Collapsible Classification Info Area (A-5) */}
        <div className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setIsClassificationOpen(!isClassificationOpen)}
            className="w-full flex items-center justify-between text-xs font-bold text-slate-700 hover:text-indigo-600 py-1 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-indigo-600" />
              분류 정보 (학년, 교과, 단원, 태그 설정)
            </span>
            {isClassificationOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {isClassificationOpen && (
            <div className="mt-3 p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-3 animate-fade-in text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">학년</label>
                  <input
                    type="text"
                    value={grade}
                    onChange={(e) => {
                      setGrade(e.target.value);
                      handleFieldChange();
                    }}
                    placeholder="예: 6학년, 중학교 1학년"
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">교과</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => {
                      setSubject(e.target.value);
                      handleFieldChange();
                    }}
                    placeholder="예: 수학, 과학, 사회"
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">단원</label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => {
                      setUnit(e.target.value);
                      handleFieldChange();
                    }}
                    placeholder="예: 1. 분수의 나눗셈"
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  태그 (쉼표로 구분하여 여러 개 입력)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => {
                    setTagsInput(e.target.value);
                    handleFieldChange();
                  }}
                  placeholder="예: 단원정리, 핵심개념, 형성평가"
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Question List Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-lg font-bold font-serif text-slate-900 flex items-center gap-2">
            문제 목록
            <span className="text-xs font-mono font-bold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full border border-indigo-100">
              총 {questions.length}개
            </span>
          </h3>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => {
                setIsSelectionMode(!isSelectionMode);
                setSelectedIds(new Set());
              }}
              className={`px-3 py-2 text-xs font-bold rounded-xl border transition-colors flex items-center gap-1.5 cursor-pointer ${
                isSelectionMode
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>{isSelectionMode ? '선택 취소' : '선택 모드'}</span>
            </button>

            <button
              onClick={() => setIsSearchModalOpen(true)}
              className="px-3 py-2 text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>문제 찾아오기</span>
            </button>

            <button
              onClick={() => setIsBulkModalOpen(true)}
              className="px-3 py-2 text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-600" />
              <span>여러 문제 한 번에 입력</span>
            </button>

            <button
              onClick={handleOpenAddModal}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>문제 추가</span>
            </button>
          </div>
        </div>

        {/* Selection Mode Batch Toolbar */}
        {isSelectionMode && questions.length > 0 && (
          <div className="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-3 flex items-center justify-between gap-4 animate-fade-in">
            <div className="flex items-center gap-3">
              <button
                onClick={handleSelectAll}
                className="text-xs font-bold text-indigo-700 hover:text-indigo-900 flex items-center gap-1 cursor-pointer"
              >
                {selectedIds.size === questions.length ? (
                  <>
                    <CheckSquare className="w-4 h-4" /> 전체 해제
                  </>
                ) : (
                  <>
                    <Square className="w-4 h-4" /> 전체 선택
                  </>
                )}
              </button>
              <span className="text-xs font-bold text-indigo-900 font-mono">
                {selectedIds.size}개 선택됨
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleBatchDuplicate}
                disabled={selectedIds.size === 0}
                className="px-3 py-1.5 bg-white border border-indigo-200 hover:bg-indigo-100 disabled:opacity-40 text-indigo-800 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>선택 복제</span>
              </button>
              <button
                onClick={handleBatchDelete}
                disabled={selectedIds.size === 0}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>선택 삭제</span>
              </button>
            </div>
          </div>
        )}

        {questions.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-dashed border-slate-300">
            <HelpCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-600 font-medium text-sm mb-4">
              아직 추가된 문제가 없습니다.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold transition-colors shadow-2xs"
              >
                <Plus className="w-4 h-4" />
                <span>첫 번째 문제 추가하기</span>
              </button>
              <button
                onClick={() => setIsBulkModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-xl text-sm font-bold transition-colors border border-indigo-100"
              >
                <FileText className="w-4 h-4" />
                <span>텍스트 일괄 입력</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {questions.map((q, idx) => {
              const typeInfo = getTypeLabel(q.type);
              const isSelected = selectedIds.has(q.id);

              return (
                <div
                  key={q.id}
                  draggable={!isSelectionMode}
                  onDragStart={(e) => handleDragStart(e, idx)}
                  onDragOver={(e) => handleDragOver(e, idx)}
                  onDragEnd={handleDragEnd}
                  className={`bg-white rounded-xl border hover:border-slate-300 shadow-2xs transition-all p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50/30'
                      : 'border-slate-200'
                  } ${
                    draggedIndex === idx ? 'opacity-40 border-indigo-400 bg-indigo-50/20' : ''
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                    {/* Checkbox in selection mode */}
                    {isSelectionMode ? (
                      <button
                        onClick={() => handleToggleSelect(q.id)}
                        className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-5 h-5 text-indigo-600 fill-indigo-50" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-300" />
                        )}
                      </button>
                    ) : (
                      <div
                        className="cursor-grab active:cursor-grabbing p-1 text-slate-300 group-hover:text-slate-400 shrink-0 self-center hidden sm:block"
                        title="드래그하여 순서 변경"
                      >
                        <GripVertical className="w-5 h-5" />
                      </div>
                    )}

                    <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 font-bold text-sm flex items-center justify-center shrink-0 font-mono">
                      {idx + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${typeInfo.class}`}
                        >
                          {typeInfo.label}
                        </span>

                        <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3" />
                          {q.timeLimit > 0 ? `${q.timeLimit}초` : '제한 없음'}
                        </span>

                        {q.image && (
                          <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded-md border border-emerald-200">
                            이미지 첨부
                          </span>
                        )}
                      </div>

                      <p className="font-semibold text-slate-800 text-sm sm:text-base truncate">
                        {q.text}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  {!isSelectionMode && (
                    <div className="flex items-center justify-end gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                      <button
                        type="button"
                        onClick={() => handleMoveQuestion(idx, 'up')}
                        disabled={idx === 0}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer"
                        title="위로 이동"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveQuestion(idx, 'down')}
                        disabled={idx === questions.length - 1}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer"
                        title="아래로 이동"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <div className="w-px h-4 bg-slate-200 mx-1" />
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(q)}
                        className="px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 rounded-lg border border-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                        <span>수정</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateQuestion(q)}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        title="복제"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="삭제"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Question Editor Modal */}
      <QuestionEditorModal
        isOpen={isModalOpen}
        question={activeModalQuestion}
        defaultTimeLimit={defaultTimeLimit}
        onSave={handleSaveQuestionModal}
        onClose={() => setIsModalOpen(false)}
        onShowToast={onShowToast}
      />

      {/* Bulk Text Import Modal */}
      <BulkQuestionImportModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        defaultTimeLimit={defaultTimeLimit}
        onImportQuestions={handleAddImportedQuestions}
      />

      {/* Unified Question Search & Import Modal */}
      <QuestionSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onImportQuestions={handleAddImportedQuestions}
        onShowToast={onShowToast}
      />
    </div>
  );
};

