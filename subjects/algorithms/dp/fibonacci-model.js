'use strict';

function fibonacciSteps(n, method) {
  if (!Number.isInteger(n) || n < 0 || n > 10) throw new RangeError('n은 0~10 사이의 정수');
  if (method !== 'memo' && method !== 'table') throw new RangeError('계산 방식을 선택');
  const values = Array(n + 1).fill(null);
  const steps = [];
  const stack = [];
  let hits = 0;

  function record(index, references, code, message, complete = false) {
    steps.push({ index, references, code, message, complete, hits, values: [...values], stack: [...stack] });
  }

  function store(index) {
    const references = index < 2 ? [] : [index - 2, index - 1];
    values[index] = index < 2 ? index : values[index - 1] + values[index - 2];
    const expression = index < 2 ? String(index) : `dp[${index - 1}] + dp[${index - 2}]`;
    const complete = index === n;
    record(index, references, `dp[${index}] = ${expression}`,
      complete ? `F(${n}) = ${values[n]} 계산 완료` : `${index}번 칸에 ${values[index]} 저장`, complete);
  }

  function visit(index) {
    stack.push(index);
    if (values[index] !== null) {
      hits += 1;
      record(index, [], `return dp[${index}]`, `저장한 F(${index}) = ${values[index]} 재사용`);
    } else {
      if (index >= 2) {
        record(index, [], `F(${index - 1}) + F(${index - 2})`, `F(${index})에 필요한 두 값 호출`);
        visit(index - 1);
        visit(index - 2);
      }
      store(index);
    }
    stack.pop();
  }

  if (method === 'memo') visit(n);
  else for (let index = 0; index <= n; index += 1) store(index);
  return steps;
}

if (typeof module !== 'undefined') module.exports = fibonacciSteps;
