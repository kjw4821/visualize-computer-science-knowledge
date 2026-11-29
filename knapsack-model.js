'use strict';

function knapsackSteps(items, capacity) {
  const inRange = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  if (!inRange(capacity, 0, 10) || !inRange(items.length, 1, 4)
    || !items.every(({ weight, value }) => inRange(weight, 1, 10) && inRange(value, 0, 99))) {
    throw new RangeError('물건 수, 무게, 가치, 용량의 입력 범위를 확인');
  }

  const table = Array.from({ length: items.length + 1 }, (_, row) =>
    Array.from({ length: capacity + 1 }, (_, column) => row === 0 || column === 0 ? 0 : null));
  const steps = [];
  const selected = [];
  const path = [];

  function record({ current, references = [], code, message, candidates, complete = false }) {
    steps.push({
      table: table.map(row => [...row]),
      current, references, code, message, candidates, complete,
      selected: [...selected],
      path: [...path],
      optimum: table[items.length][capacity]
    });
  }

  record({ current: [0, 0], code: 'dp[0][w] = dp[i][0] = 0',
    message: '물건이 없거나 용량이 0이면 최대 가치 0' });

  for (const [index, { weight, value }] of items.entries()) {
    const row = index + 1;
    for (let column = 1; column <= capacity; column += 1) {
      const skip = table[row - 1][column];
      const take = weight <= column ? table[row - 1][column - weight] + value : null;
      const references = [[row - 1, column]];
      if (take !== null) references.push([row - 1, column - weight]);
      table[row][column] = take === null ? skip : Math.max(skip, take);
      record({
        current: [row, column], references, candidates: { skip, take },
        code: take === null ? `dp[${row}][${column}] = ${skip}`
          : `dp[${row}][${column}] = max(${skip}, ${take})`,
        message: take === null ? `물건 ${row}의 무게 ${weight}가 용량 ${column}보다 커서 건너뜀`
          : take > skip ? `물건 ${row}을 넣는 쪽의 가치 ${take} 저장`
            : `물건 ${row}을 건너뛸 때의 가치 ${skip} 저장`
      });
    }
  }

  let remaining = capacity;
  for (let row = items.length; row > 0; row -= 1) {
    const column = remaining;
    const chosen = table[row][column] > table[row - 1][column];
    if (chosen) {
      selected.unshift(row);
      remaining -= items[row - 1].weight;
    }
    path.push([row, column]);
    record({
      current: [row, column], references: [[row - 1, remaining]],
      code: `(${row}, ${column}) → (${row - 1}, ${remaining})`,
      message: chosen ? `물건 ${row} 선택 · 남은 용량 ${remaining}` : `물건 ${row} 건너뜀`
    });
  }

  path.push([0, remaining]);
  record({
    current: [items.length, capacity], complete: true,
    code: `dp[${items.length}][${capacity}] = ${table[items.length][capacity]}`,
    message: '최대 가치와 선택한 물건 복원 완료'
  });
  return steps;
}

if (typeof module !== 'undefined') module.exports = knapsackSteps;
