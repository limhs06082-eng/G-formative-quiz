import React from 'react';
import { X, Keyboard } from 'lucide-react';

interface ShortcutsHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ShortcutsHelpModal({ isOpen, onClose }: ShortcutsHelpModalProps) {
  if (!isOpen) return null;

  const shortcuts = [
    { key: '→', label: '다음 문제로 이동' },
    { key: '←', label: '이전 문제로 이동' },
    { key: 'Space', label: '타이머 시작 / 일시정지' },
    { key: 'R', label: '타이머 초기화' },
    { key: 'A', label: '정답 공개 / 숨기기' },
    { key: 'F', label: '발표 모드 (전체 화면) 토글' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md shadow-2xl overflow-hidden animate-fade-in">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-bold font-serif text-slate-900">키보드 단축키 안내</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-3">
          {shortcuts.map((sc) => (
            <div
              key={sc.key}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
            >
              <span className="text-sm font-medium text-slate-700">{sc.label}</span>
              <kbd className="px-3 py-1 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 shadow-2xs">
                {sc.key}
              </kbd>
            </div>
          ))}
          <p className="text-xs text-slate-400 pt-2 text-center">
            * 텍스트 입력창 등에 포커스가 있을 때는 단축키가 작동하지 않습니다.
          </p>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition-colors"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
}
