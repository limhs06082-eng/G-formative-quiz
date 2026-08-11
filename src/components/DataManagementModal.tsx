import React, { useState, useRef } from 'react';
import {
  X,
  Database,
  Download,
  Upload,
  Trash2,
  RefreshCw,
  HardDrive,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import {
  exportFullDataBackupJSON,
  restoreFullDataFromJSON,
  getStorageUsageInfo,
  clearAllQuizResults,
  clearAllData,
} from '../utils/storage';

interface DataManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRefreshAllData: () => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function DataManagementModal({
  isOpen,
  onClose,
  onRefreshAllData,
  onShowToast,
}: DataManagementModalProps) {
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [showReplaceConfirm, setShowReplaceConfirm] = useState(false);
  const [showClearResultsConfirm, setShowClearResultsConfirm] = useState(false);
  const [showResetAllConfirm, setShowResetAllConfirm] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const storageInfo = getStorageUsageInfo();

  const handleExportBackup = () => {
    try {
      exportFullDataBackupJSON();
      onShowToast('전체 데이터 백업 파일(JSON)을 다운로드했습니다.', 'success');
    } catch {
      onShowToast('백업 파일 생성 중 오류가 발생했습니다.', 'error');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (restoreMode === 'replace') {
      setShowReplaceConfirm(true);
    } else {
      processRestore(file, 'merge');
    }
  };

  const processRestore = (file: File, mode: 'merge' | 'replace') => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) {
        onShowToast('파일을 읽지 못했습니다.', 'error');
        return;
      }

      const res = restoreFullDataFromJSON(content, mode);
      if (res.success) {
        onShowToast(res.message, 'success');
        onRefreshAllData();
        setShowReplaceConfirm(false);
      } else {
        onShowToast(res.message, 'error');
      }

      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const handleConfirmReplaceRestore = () => {
    const file = fileInputRef.current?.files?.[0];
    if (file) {
      processRestore(file, 'replace');
    } else {
      onShowToast('선택된 백업 파일이 없습니다.', 'error');
      setShowReplaceConfirm(false);
    }
  };

  const handleClearResults = () => {
    const ok = clearAllQuizResults();
    if (ok) {
      onShowToast('모든 퀴즈 결과 기록이 삭제되었습니다.', 'success');
      onRefreshAllData();
      setShowClearResultsConfirm(false);
    } else {
      onShowToast('결과 삭제에 실패했습니다.', 'error');
    }
  };

  const handleResetAll = () => {
    const ok = clearAllData();
    if (ok) {
      onShowToast('모든 데이터가 초기화되고 샘플 데이터가 복원되었습니다.', 'success');
      onRefreshAllData();
      setShowResetAllConfirm(false);
    } else {
      onShowToast('데이터 초기화에 실패했습니다.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-600" />
            <h3 className="font-serif font-bold text-lg text-slate-900">
              통합 데이터 관리 (백업·복원·초기화)
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Storage Usage Info */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  현재 LocalStorage 데이터 용량
                </p>
                <p className="text-lg font-black text-slate-900 font-mono">
                  {storageInfo.formattedSize}
                </p>
              </div>
            </div>

            {storageInfo.isHighUsage && (
              <div className="text-right">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  저장 공간 주의
                </span>
              </div>
            )}
          </div>

          {storageInfo.isHighUsage && (
            <p className="text-xs text-amber-700 bg-amber-50/80 border border-amber-200 p-3 rounded-lg leading-relaxed">
              이미지 문제와 결과 기록이 많아 저장 공간이 부족해질 수 있습니다. 오래된 결과 기록을 정리하시거나 백업 후 삭제를 권장합니다.
            </p>
          )}

          {/* Backup Section */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h4 className="font-serif font-bold text-slate-900 text-sm flex items-center gap-2">
              <Download className="w-4 h-4 text-indigo-600" />
              1. 전체 데이터 백업 (다운로드)
            </h4>
            <p className="text-xs text-slate-600">
              문제 세트, 결과 기록, 앱 설정 등 모든 데이터를 단일 JSON 파일로 안전하게 백업합니다.
            </p>
            <button
              onClick={handleExportBackup}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>전체 데이터 백업 파일(JSON) 다운로드</span>
            </button>
          </div>

          {/* Restore Section */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h4 className="font-serif font-bold text-slate-900 text-sm flex items-center gap-2">
              <Upload className="w-4 h-4 text-emerald-600" />
              2. 전체 데이터 복원 (가져오기)
            </h4>
            <p className="text-xs text-slate-600">
              백업된 JSON 파일의 데이터를 복원합니다. 방식을 먼저 선택한 후 파일 선택을 진행하세요.
            </p>

            <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl space-y-2">
              <label className="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
                <input
                  type="radio"
                  name="restoreMode"
                  checked={restoreMode === 'merge'}
                  onChange={() => setRestoreMode('merge')}
                  className="text-indigo-600 focus:ring-indigo-500"
                />
                <span>현재 데이터에 병합 (기존 데이터 유지 + 새 ID 부여)</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
                <input
                  type="radio"
                  name="restoreMode"
                  checked={restoreMode === 'replace'}
                  onChange={() => setRestoreMode('replace')}
                  className="text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-rose-700">현재 데이터를 백업 파일 내용으로 완전히 교체</span>
              </label>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="hidden"
              id="restore-file-input"
            />

            <label
              htmlFor="restore-file-input"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>백업 파일 선택 및 복원 실행</span>
            </label>
          </div>

          {/* Danger Zone */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h4 className="font-serif font-bold text-rose-700 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              3. 데이터 초기화 및 삭제 관리
            </h4>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setShowClearResultsConfirm(true)}
                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>결과 기록만 전체 삭제</span>
              </button>

              <button
                onClick={() => setShowResetAllConfirm(true)}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>전체 데이터 공장초기화</span>
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition-colors cursor-pointer"
          >
            닫기
          </button>
        </div>
      </div>

      {/* Confirmation Overlays */}
      {showReplaceConfirm && (
        <div className="fixed inset-0 z-60 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-rose-200 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h4 className="font-serif font-bold text-lg text-slate-900">
                전체 데이터 교체 복원 확인
              </h4>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed font-semibold bg-rose-50 p-3 rounded-xl border border-rose-100">
              현재 브라우저에 저장된 문제 세트와 결과 기록이 모두 삭제되고, 백업 파일 내용으로 완전히 교체됩니다. 계속 진행할까요?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowReplaceConfirm(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200 transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                onClick={handleConfirmReplaceRestore}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 transition-colors shadow-xs cursor-pointer"
              >
                교체 복원 실행
              </button>
            </div>
          </div>
        </div>
      )}

      {showClearResultsConfirm && (
        <div className="fixed inset-0 z-60 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 shadow-2xl">
            <h4 className="font-serif font-bold text-lg text-slate-900">
              결과 기록 전체 삭제
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              모든 퀴즈 결과 히스토리가 삭제됩니다. 문제 세트는 삭제되지 않습니다. 정말 삭제하시겠습니까?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowClearResultsConfirm(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200 transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                onClick={handleClearResults}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 transition-colors shadow-xs cursor-pointer"
              >
                전체 결과 삭제
              </button>
            </div>
          </div>
        </div>
      )}

      {showResetAllConfirm && (
        <div className="fixed inset-0 z-60 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-rose-300 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h4 className="font-serif font-bold text-lg text-slate-900">
                전체 데이터 공장초기화
              </h4>
            </div>
            <p className="text-xs text-rose-800 bg-rose-50 p-3 rounded-xl border border-rose-200 leading-relaxed font-medium">
              모든 문제 세트, 결과 기록, 진행 중인 세션이 완벽하게 삭제되고 최초 샘플 데이터로 리셋됩니다. 이 작업은 되돌릴 수 없습니다.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowResetAllConfirm(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200 transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                onClick={handleResetAll}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 transition-colors shadow-xs cursor-pointer"
              >
                초기화 진행
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
