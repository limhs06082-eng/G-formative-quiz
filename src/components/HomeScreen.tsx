import React, { useState, useMemo } from 'react';
import { QuizSet, ActiveQuizSession } from '../types/quiz';
import {
  Play,
  Edit3,
  Copy,
  Download,
  Trash2,
  Plus,
  Search,
  MoreVertical,
  HelpCircle,
  Clock,
  Sparkles,
  RotateCcw,
  Star,
  Tag,
  Filter,
  ArrowUpDown,
  Zap,
} from 'lucide-react';

interface HomeScreenProps {
  quizSets: QuizSet[];
  activeSession: ActiveQuizSession | null;
  onResumeSession: () => void;
  onDismissSession: () => void;
  onCreateNewSet: () => void;
  onStartQuiz: (quizSet: QuizSet) => void;
  onEditQuizSet: (quizSet: QuizSet) => void;
  onDuplicateQuizSet: (quizSetId: string) => void;
  onExportJSON: (quizSet: QuizSet) => void;
  onDeleteQuizSet: (quizSetId: string) => void;
  onToggleFavoriteSet?: (quizSetId: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  quizSets,
  activeSession,
  onResumeSession,
  onDismissSession,
  onCreateNewSet,
  onStartQuiz,
  onEditQuizSet,
  onDuplicateQuizSet,
  onExportJSON,
  onDeleteQuizSet,
  onToggleFavoriteSet,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('ALL');
  const [selectedSubject, setSelectedSubject] = useState('ALL');
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'latest' | 'oldest' | 'count' | 'title'>('latest');
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Collect available options
  const availableGrades = useMemo(() => {
    const set = new Set<string>();
    quizSets.forEach((qs) => {
      if (qs.grade) set.add(qs.grade);
      qs.questions?.forEach((q) => {
        if (q.grade) set.add(q.grade);
      });
    });
    return Array.from(set);
  }, [quizSets]);

  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    quizSets.forEach((qs) => {
      if (qs.subject) set.add(qs.subject);
      qs.questions?.forEach((q) => {
        if (q.subject) set.add(q.subject);
      });
    });
    return Array.from(set);
  }, [quizSets]);

  // Filtered and Sorted Sets
  const processedSets = useMemo(() => {
    return quizSets
      .filter((qs) => {
        // Favorite
        if (favoriteOnly && !qs.isFavorite) return false;

        // Grade
        if (selectedGrade !== 'ALL') {
          const matchesSet = qs.grade === selectedGrade;
          const matchesQuestion = qs.questions?.some((q) => q.grade === selectedGrade);
          if (!matchesSet && !matchesQuestion) return false;
        }

        // Subject
        if (selectedSubject !== 'ALL') {
          const matchesSet = qs.subject === selectedSubject;
          const matchesQuestion = qs.questions?.some((q) => q.subject === selectedSubject);
          if (!matchesSet && !matchesQuestion) return false;
        }

        // Text Search
        if (searchTerm.trim()) {
          const term = searchTerm.toLowerCase();
          const matchTitle = qs.title.toLowerCase().includes(term);
          const matchDesc = qs.description ? qs.description.toLowerCase().includes(term) : false;
          const matchUnit = qs.unit ? qs.unit.toLowerCase().includes(term) : false;
          const matchTags = qs.tags ? qs.tags.some((t) => t.toLowerCase().includes(term)) : false;
          const matchQuestionText = qs.questions?.some((q) => q.text.toLowerCase().includes(term));

          if (!matchTitle && !matchDesc && !matchUnit && !matchTags && !matchQuestionText) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'latest') {
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        }
        if (sortBy === 'oldest') {
          return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
        }
        if (sortBy === 'count') {
          return (b.questions?.length || 0) - (a.questions?.length || 0);
        }
        if (sortBy === 'title') {
          return a.title.localeCompare(b.title, 'ko');
        }
        return 0;
      });
  }, [quizSets, searchTerm, selectedGrade, selectedSubject, favoriteOnly, sortBy]);

  const formatDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    } catch {
      return '';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Active Session Recovery Banner */}
      {activeSession && (
        <div className="bg-gradient-to-r from-indigo-900 to-indigo-800 text-white rounded-2xl p-6 shadow-lg mb-8 border border-indigo-700 animate-fade-in flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/30 text-indigo-200 text-xs font-bold border border-indigo-400/30">
              <RotateCcw className="w-3.5 h-3.5 animate-spin-slow" />
              자동 저장된 진행 세션 발견
            </div>
            <h3 className="text-xl font-bold font-serif">진행 중이던 퀴즈가 있습니다.</h3>
            <p className="text-indigo-200 text-sm flex items-center gap-3">
              <span>
                문제 세트: <strong className="text-white">{activeSession.quizSetTitle}</strong>
              </span>
              <span className="text-indigo-400">•</span>
              <span>
                진행 위치:{' '}
                <strong className="text-amber-300 font-mono">
                  {activeSession.currentIndex + 1} / {activeSession.questionOrder.length}
                </strong>
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={onDismissSession}
              className="px-4 py-2.5 rounded-xl border border-indigo-400/40 text-indigo-100 hover:bg-indigo-700/50 hover:text-white font-medium text-sm transition-colors cursor-pointer"
            >
              종료하고 새로 시작
            </button>
            <button
              onClick={onResumeSession}
              className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-indigo-950 font-bold text-sm shadow-md transition-all transform active:scale-98 flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>이어서 진행</span>
            </button>
          </div>
        </div>
      )}

      {/* Top Welcome / Action Banner */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-100 shadow-xs mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">

        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold mb-3 border border-indigo-100 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            선생님을 위한 수업용 형성평가
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold font-serif text-slate-900 tracking-tight">
            형성평가·퀴즈 진행판
          </h2>
          <p className="mt-2 text-slate-600 text-sm sm:text-base leading-relaxed">
            문제를 만들고, 수업에서 바로 퀴즈를 진행해 보세요.
          </p>
        </div>

        <button
          onClick={onCreateNewSet}
          className="flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-sm transition-all transform active:scale-98 shrink-0 cursor-pointer"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
          <span>새 문제 세트 만들기</span>
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs mb-6 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold font-serif text-slate-900 flex items-center gap-2">
              내 문제 세트
              <span className="text-xs font-mono font-bold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full border border-indigo-100">
                {processedSets.length} / {quizSets.length}개
              </span>
            </h3>
          </div>

          {/* Quick Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="제목, 단원, 태그, 문제 내용 검색..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 rounded-xl border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
            />
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs font-medium">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Grade Filter */}
            {availableGrades.length > 0 && (
              <select
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">전체 학년</option>
                {availableGrades.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            )}

            {/* Subject Filter */}
            {availableSubjects.length > 0 && (
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">전체 교과</option>
                {availableSubjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            )}

            {/* Favorite Only Toggle */}
            <button
              type="button"
              onClick={() => setFavoriteOnly(!favoriteOnly)}
              className={`px-3 py-1.5 rounded-lg border font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                favoriteOnly
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${favoriteOnly ? 'fill-amber-400 text-amber-500' : ''}`} />
              <span>즐겨찾기만 보기</span>
            </button>

            {/* Reset Filters */}
            {(selectedGrade !== 'ALL' || selectedSubject !== 'ALL' || favoriteOnly || searchTerm) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedGrade('ALL');
                  setSelectedSubject('ALL');
                  setFavoriteOnly(false);
                  setSearchTerm('');
                }}
                className="text-indigo-600 hover:text-indigo-800 font-bold px-2 py-1 cursor-pointer"
              >
                필터 초기화
              </button>
            )}
          </div>

          {/* Sort By */}
          <div className="flex items-center gap-2">
            <span className="text-slate-500 flex items-center gap-1">
              <ArrowUpDown className="w-3.5 h-3.5" /> 정렬:
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
            >
              <option value="latest">최신 수정순</option>
              <option value="oldest">오래된순</option>
              <option value="count">문제 수 많은순</option>
              <option value="title">제목순</option>
            </select>
          </div>
        </div>
      </div>

      {/* Quiz Sets Grid or Empty State */}
      {quizSets.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-slate-300 my-4 shadow-2xs max-w-xl mx-auto">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <HelpCircle className="w-8 h-8" />
          </div>
          <h4 className="text-lg font-bold text-slate-900 mb-2">
            아직 만든 문제 세트가 없습니다.
          </h4>
          <p className="text-slate-500 text-sm mb-6 leading-relaxed">
            첫 번째 퀴즈를 만들어 학생들과 흥미진진한 형성평가를 진행해 보세요.
          </p>
          <button
            onClick={onCreateNewSet}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>첫 번째 문제 세트 만들기</span>
          </button>
        </div>
      ) : processedSets.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center border border-slate-200 my-4">
          <p className="text-slate-500 text-sm font-medium">
            검색 및 필터 조건에 해당하는 문제 세트가 없습니다.
          </p>
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedGrade('ALL');
              setSelectedSubject('ALL');
              setFavoriteOnly(false);
            }}
            className="mt-3 text-xs font-bold text-indigo-600 hover:underline"
          >
            필터 조건 전체 해제
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {processedSets.map((qs) => (
            <div
              key={qs.id}
              className={`bg-white rounded-2xl border-2 transition-all flex flex-col justify-between overflow-hidden group shadow-2xs ${
                qs.isFavorite
                  ? 'border-amber-200 bg-amber-50/10 hover:border-amber-400'
                  : 'border-slate-100 hover:border-indigo-600 hover:bg-indigo-50/20'
              }`}
            >
              {/* Card Header & Content */}
              <div className="p-6">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                      {qs.grade && (
                        <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md border border-indigo-100">
                          {qs.grade}
                        </span>
                      )}
                      {qs.subject && (
                        <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md border border-emerald-100">
                          {qs.subject}
                        </span>
                      )}
                      {qs.unit && (
                        <span className="text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md truncate max-w-[150px]">
                          {qs.unit}
                        </span>
                      )}
                    </div>

                    <h4 className="font-bold font-serif text-slate-900 text-lg sm:text-xl line-clamp-2 group-hover:text-indigo-600 transition-colors">
                      {qs.title}
                    </h4>
                  </div>

                  {/* Favorite toggle & More dropdown */}
                  <div className="flex items-center gap-1 shrink-0">
                    {onToggleFavoriteSet && (
                      <button
                        type="button"
                        onClick={() => onToggleFavoriteSet(qs.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-50 transition-colors"
                        title={qs.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                      >
                        <Star
                          className={`w-4 h-4 ${
                            qs.isFavorite ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                          }`}
                        />
                      </button>
                    )}

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setActiveMenuId(activeMenuId === qs.id ? null : qs.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                        aria-label="더보기"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {activeMenuId === qs.id && (
                        <>
                          <div
                            className="fixed inset-0 z-10"
                            onClick={() => setActiveMenuId(null)}
                          />
                          <div className="absolute right-0 mt-1 w-44 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-20 animate-fade-in">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuId(null);
                                onExportJSON(qs);
                              }}
                              className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                            >
                              <Download className="w-3.5 h-3.5 text-slate-500" />
                              JSON 내보내기
                            </button>
                            <div className="my-1 border-t border-slate-100" />
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuId(null);
                                onDeleteQuizSet(qs.id);
                              }}
                              className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                              삭제하기
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {qs.description && (
                  <p className="text-slate-500 text-xs line-clamp-2 mb-3 leading-relaxed">
                    {qs.description}
                  </p>
                )}

                {/* Tags */}
                {qs.tags && qs.tags.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap mb-3">
                    {qs.tags.slice(0, 3).map((tag, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md flex items-center gap-0.5"
                      >
                        <Tag className="w-2.5 h-2.5 text-slate-400" />
                        {tag}
                      </span>
                    ))}
                    {qs.tags.length > 3 && (
                      <span className="text-[10px] text-slate-400 font-mono">
                        +{qs.tags.length - 3}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-4 text-xs font-medium text-slate-500 pt-2 border-t border-slate-100">
                  <span className="flex items-center gap-1.5 bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md">
                    <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
                    {qs.questions.length} 문제
                  </span>
                  <span className="flex items-center gap-1 text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    {formatDate(qs.updatedAt)}
                  </span>
                </div>
              </div>

              {/* Card Action Footer */}
              <div className="bg-slate-50/80 px-5 py-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onStartQuiz(qs)}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold text-xs transition-colors shadow-2xs"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>퀴즈 시작</span>
                </button>

                <button
                  type="button"
                  onClick={() => onEditQuizSet(qs)}
                  className="px-3 py-2 text-slate-700 hover:bg-white border border-slate-200 hover:border-slate-300 rounded-lg font-medium text-xs transition-colors flex items-center gap-1"
                  title="편집"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>편집</span>
                </button>

                <button
                  type="button"
                  onClick={() => onDuplicateQuizSet(qs.id)}
                  className="p-2 text-slate-500 hover:text-slate-700 hover:bg-white border border-slate-200 rounded-lg transition-colors"
                  title="복제"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
