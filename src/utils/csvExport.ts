import { QuizResult } from '../types/quiz';

/**
 * Escapes CSV text fields properly for Excel/CSV compatibility.
 */
function escapeCSVCell(val: unknown): string {
  if (val === null || val === undefined) return '""';
  const str = String(val).replace(/"/g, '""');
  // If contains comma, newline, or quotes, wrap in quotes
  if (/[",\n\r]/.test(str)) {
    return `"${str}"`;
  }
  return `"${str}"`;
}

/**
 * Exports a single QuizResult as a UTF-8 BOM CSV file.
 */
export function exportSingleResultToCSV(result: QuizResult): void {
  exportMultipleResultsToCSV([result], `${result.quizSetTitle}_결과기록`);
}

/**
 * Exports an array of QuizResults as a UTF-8 BOM CSV file.
 */
export function exportMultipleResultsToCSV(results: QuizResult[], defaultFilename = '형성평가_결과_모음'): void {
  if (!results || results.length === 0) {
    alert('내보낼 결과 기록이 없습니다.');
    return;
  }

  const headers = [
    '실시 날짜',
    '문제 세트 제목',
    '교과',
    '단원',
    '팀전 여부',
    '문제 번호',
    '문제 유형',
    '문제 내용',
    '정답',
    '총 응답 수',
    '정답 수',
    '정답률(%)',
    '응답 분포 / 상세',
    '팀별 점수 기록',
  ];

  const rows: string[][] = [headers];

  results.forEach((res) => {
    const formattedDate = new Date(res.startedAt).toLocaleString('ko-KR');
    const teamScoresStr = res.isTeamMode && res.teamScores
      ? res.teamScores.map((t) => `${t.name}: ${t.score}점`).join(' | ')
      : '개인/단일';

    if (res.questionResults && res.questionResults.length > 0) {
      res.questionResults.forEach((qr) => {
        const resp = qr.manualResponse;
        const totalResp = resp ? resp.totalRespondents : 0;
        const corrCount = resp && resp.correctCount !== undefined ? resp.correctCount : '-';
        const corrRate = resp && resp.correctRate !== undefined ? `${resp.correctRate}%` : '응답 기록 없음';

        let breakdownStr = '';
        if (resp && resp.counts) {
          breakdownStr = Object.entries(resp.counts)
            .map(([k, v]) => `${k}: ${v}명`)
            .join(', ');
        } else if (resp && resp.shortAnswers && resp.shortAnswers.length > 0) {
          breakdownStr = `주요 답안: ${resp.shortAnswers.join(' / ')}`;
        } else {
          breakdownStr = '기록 없음';
        }

        const typeLabel = qr.type === 'multiple_choice' ? '객관식' : qr.type === 'ox' ? 'OX' : '단답형';

        rows.push([
          formattedDate,
          res.quizSetTitle || '제목 없음',
          res.subject || '-',
          res.unit || '-',
          res.isTeamMode ? '팀전' : '개인',
          String(qr.questionNumber),
          typeLabel,
          qr.questionText,
          qr.correctAnswer,
          String(totalResp),
          String(corrCount),
          corrRate,
          breakdownStr,
          teamScoresStr,
        ]);
      });
    } else {
      // Result with no detailed per-question breakdown
      rows.push([
        formattedDate,
        res.quizSetTitle || '제목 없음',
        res.subject || '-',
        res.unit || '-',
        res.isTeamMode ? '팀전' : '개인',
        '-',
        '-',
        '문제 정보 없음',
        '-',
        '0',
        '0',
        '응답 기록 없음',
        '기록 없음',
        teamScoresStr,
      ]);
    }
  });

  // Convert to CSV string with CRLF
  const csvContent = rows.map((row) => row.map(escapeCSVCell).join(',')).join('\r\n');

  // Prepend UTF-8 BOM (\uFEFF) for Excel Korean character encoding compatibility
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  const safeTitle = defaultFilename.replace(/[^a-zA-Z0-9가-힣]/g, '_');
  const dateStr = new Date().toISOString().slice(0, 10);
  link.setAttribute('download', `${safeTitle}_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
