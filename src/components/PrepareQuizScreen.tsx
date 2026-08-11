import React, { useState } from 'react';
import { QuizSet, Team } from '../types/quiz';
import { generateId } from '../utils/storage';
import { ArrowLeft, Play, Shuffle, Users, Check } from 'lucide-react';

interface PrepareQuizScreenProps {
  quizSet: QuizSet;
  onBackToHome: () => void;
  onStartQuizSession: (options: {
    isShuffle: boolean;
    isTeamMode: boolean;
    teams: Team[];
  }) => void;
}

export const PrepareQuizScreen: React.FC<PrepareQuizScreenProps> = ({
  quizSet,
  onBackToHome,
  onStartQuizSession,
}) => {
  const [isShuffle, setIsShuffle] = useState(quizSet.shuffleQuestions);
  const [isTeamMode, setIsTeamMode] = useState(false);
  const [teamCount, setTeamCount] = useState(4);
  const [teams, setTeams] = useState<Team[]>([
    { id: generateId('team'), name: '1팀', score: 0 },
    { id: generateId('team'), name: '2팀', score: 0 },
    { id: generateId('team'), name: '3팀', score: 0 },
    { id: generateId('team'), name: '4팀', score: 0 },
  ]);

  const handleTeamCountChange = (count: number) => {
    setTeamCount(count);
    const newTeams: Team[] = [];
    for (let i = 0; i < count; i++) {
      if (teams[i]) {
        newTeams.push(teams[i]);
      } else {
        newTeams.push({
          id: generateId('team'),
          name: `${i + 1}팀`,
          score: 0,
        });
      }
    }
    setTeams(newTeams);
  };

  const handleTeamNameChange = (index: number, newName: string) => {
    setTeams((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], name: newName };
      return copy;
    });
  };

  const handleStart = () => {
    onStartQuizSession({
      isShuffle,
      isTeamMode,
      teams: isTeamMode ? teams : [],
    });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header */}
      <button
        onClick={onBackToHome}
        className="flex items-center gap-2 text-slate-600 hover:text-slate-900 font-medium text-sm mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>돌아가기</span>
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-8">
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold mb-2 uppercase tracking-wider">
            퀴즈 준비
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold font-serif text-slate-900">{quizSet.title}</h2>
          <p className="text-slate-500 text-sm mt-1">
            총 <span className="font-mono font-bold text-slate-800">{quizSet.questions.length}</span>개의 문제가 준비되어 있습니다. 진행 옵션을 선택하세요.
          </p>
        </div>

        {/* 1. Question Order */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <label className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Shuffle className="w-4 h-4 text-indigo-600" />
            문제 출제 순서
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setIsShuffle(false)}
              className={`py-3.5 px-4 rounded-xl border font-semibold text-sm text-left flex items-center justify-between transition-all ${
                !isShuffle
                  ? 'bg-indigo-50 border-indigo-600 text-indigo-900 ring-2 ring-indigo-200'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>○ 원래 순서대로</span>
              {!isShuffle && <Check className="w-5 h-5 text-indigo-600 stroke-[3]" />}
            </button>

            <button
              type="button"
              onClick={() => setIsShuffle(true)}
              className={`py-3.5 px-4 rounded-xl border font-semibold text-sm text-left flex items-center justify-between transition-all ${
                isShuffle
                  ? 'bg-indigo-50 border-indigo-600 text-indigo-900 ring-2 ring-indigo-200'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>○ 무작위로 섞기</span>
              {isShuffle && <Check className="w-5 h-5 text-indigo-600 stroke-[3]" />}
            </button>
          </div>
        </div>

        {/* 2. Team Mode */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <label className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Users className="w-4 h-4 text-indigo-600" />
            팀전 점수판 사용
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setIsTeamMode(false)}
              className={`py-3.5 px-4 rounded-xl border font-semibold text-sm text-left flex items-center justify-between transition-all ${
                !isTeamMode
                  ? 'bg-indigo-50 border-indigo-600 text-indigo-900 ring-2 ring-indigo-200'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>○ 사용 안 함</span>
              {!isTeamMode && <Check className="w-5 h-5 text-indigo-600 stroke-[3]" />}
            </button>

            <button
              type="button"
              onClick={() => setIsTeamMode(true)}
              className={`py-3.5 px-4 rounded-xl border font-semibold text-sm text-left flex items-center justify-between transition-all ${
                isTeamMode
                  ? 'bg-indigo-50 border-indigo-600 text-indigo-900 ring-2 ring-indigo-200'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>○ 팀전 사용</span>
              {isTeamMode && <Check className="w-5 h-5 text-indigo-600 stroke-[3]" />}
            </button>
          </div>

          {/* Team Settings if Team Mode Active */}
          {isTeamMode && (
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4 animate-fade-in mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  팀 개수 설정 (2~8팀)
                </label>
                <div className="flex flex-wrap gap-2">
                  {[2, 3, 4, 5, 6, 7, 8].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleTeamCountChange(num)}
                      className={`w-10 h-10 rounded-xl font-bold text-sm border transition-all ${
                        teamCount === num
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {num}팀
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  팀 이름 편집
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {teams.map((t, idx) => (
                    <div key={t.id} className="flex items-center gap-1">
                      <span className="text-xs font-bold text-slate-500 w-4">{idx + 1}.</span>
                      <input
                        type="text"
                        value={t.name}
                        onChange={(e) => handleTeamNameChange(idx, e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Start Button */}
        <div className="pt-4">
          <button
            onClick={handleStart}
            className="w-full flex items-center justify-center gap-3 py-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-lg shadow-lg hover:shadow-xl transition-all active:scale-98 cursor-pointer"
          >
            <Play className="w-6 h-6 fill-current" />
            <span>퀴즈 시작하기</span>
          </button>
        </div>
      </div>
    </div>
  );
};
