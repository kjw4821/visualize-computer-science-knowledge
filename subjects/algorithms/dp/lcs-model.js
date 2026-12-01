'use strict';

function lcsSteps(first, second) {
  const left = Array.from(first);
  const right = Array.from(second);
  if (left.length > 8 || right.length > 8) throw new RangeError('문자열은 각각 최대 8글자');
  const m = left.length;
  const n = right.length;
  const table = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => i === 0 || j === 0 ? 0 : null));
  const subsequences = Array.from({ length: m + 1 }, () => Array(n + 1).fill(''));
  const steps = [];
  const path = [];
  let sequence = '';

  function record(current, references, code, message, complete = false) {
    steps.push({
      table: table.map(row => [...row]), current, references, code, message,
      complete, path: [...path], sequence, length: table[m][n],
      currentSequence: subsequences[current[0]][current[1]]
    });
  }

  record([0, 0], [], 'dp[0][j] = dp[i][0] = 0', '빈 문자열과의 공통 부분 수열 길이는 0');
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cell = `dp[${i}][${j}]`;
      const a = left[i - 1];
      const b = right[j - 1];
      if (a === b) {
        table[i][j] = table[i - 1][j - 1] + 1;
        subsequences[i][j] = subsequences[i - 1][j - 1] + a;
        record([i, j], [[i - 1, j - 1]], `${cell} = dp[${i - 1}][${j - 1}] + 1`,
          `두 문자 ‘${a}’가 같아 대각선 값에 1 추가`);
      } else {
        const above = table[i - 1][j] >= table[i][j - 1];
        table[i][j] = above ? table[i - 1][j] : table[i][j - 1];
        subsequences[i][j] = above ? subsequences[i - 1][j] : subsequences[i][j - 1];
        record([i, j], [[i - 1, j], [i, j - 1]], `${cell} = max(dp[${i - 1}][${j}], dp[${i}][${j - 1}])`,
          `‘${a}’와 ‘${b}’가 달라 위쪽과 왼쪽 중 큰 값 ${table[i][j]} 저장`);
      }
    }
  }

  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    const current = [i, j];
    const a = left[i - 1];
    let message;
    if (a === right[j - 1]) {
      sequence = a + sequence;
      i -= 1;
      j -= 1;
      message = `공통 문자 ‘${a}’를 결과 앞에 추가`;
    } else if (table[i - 1][j] >= table[i][j - 1]) {
      i -= 1;
      message = '위쪽 칸으로 이동';
    } else {
      j -= 1;
      message = '왼쪽 칸으로 이동';
    }
    path.push(current);
    record(current, [[i, j]], `(${current.join(', ')}) → (${i}, ${j})`, message);
  }
  path.push([i, j]);
  record([m, n], [], `dp[${m}][${n}] = ${table[m][n]}`, '최장 공통 부분 수열 복원 완료', true);
  return steps;
}

if (typeof module !== 'undefined') module.exports = lcsSteps;
