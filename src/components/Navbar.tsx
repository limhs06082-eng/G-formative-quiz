import React, { useRef } from 'react';
import { BookOpen, Plus, Upload, History, Home, Database } from 'lucide-react';

interface NavbarProps {
  currentView: string;
  onNavigateHome: () => void;
  onNavigateHistory: () => void;
  onCreateNewSet: () => void;
  onImportJSON: (jsonString: string) => void;
  onOpenDataManagement: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigateHome,
  onNavigateHistory,
  onCreateNewSet,
  onImportJSON,
  onOpenDataManagement,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        onImportJSON(content);
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  // Do not display full header during RUN_QUIZ or PREPARE_QUIZ if desired, or keep minimal
  if (currentView === 'RUN_QUIZ') {
    return null; // RunQuizScreen manages its own full-screen top bar
  }

  return (
    <header className="bg-white border-b border-slate-100 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo & App Title */}
          <div
            onClick={onNavigateHome}
            className="flex items-center gap-3 cursor-pointer group select-none shrink-0"
          >
            <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold group-hover:bg-indigo-700 transition-colors">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold font-serif text-slate-900 text-lg sm:text-xl tracking-tight flex items-center gap-2">
                형성평가·퀴즈 진행판
              </h1>
              <p className="text-[11px] text-slate-400 font-medium hidden sm:block">
                수업용 형성평가 & 퀴즈 프리젠터
              </p>
            </div>
          </div>

          {/* Navigation & Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={onNavigateHome}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentView === 'HOME'
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">홈</span>
            </button>

            <button
              onClick={onNavigateHistory}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentView === 'HISTORY'
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <History className="w-4 h-4" />
              <span className="hidden sm:inline">결과 기록</span>
            </button>

            {/* Hidden File Input for JSON import */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".json,application/json"
              className="hidden"
            />

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors"
              title="JSON 파일 문제 세트 불러오기"
            >
              <Upload className="w-4 h-4 text-slate-500" />
              <span className="hidden md:inline">JSON 가져오기</span>
            </button>

            <button
              onClick={onOpenDataManagement}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors"
              title="데이터 백업 / 전체 복구 / 초기화"
            >
              <Database className="w-4 h-4 text-slate-500" />
              <span className="hidden lg:inline">백업/데이터 관리</span>
            </button>

            <button
              onClick={onCreateNewSet}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>새 문제 세트 만들기</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
