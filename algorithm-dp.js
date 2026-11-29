'use strict';

(() => {
  const get = id => document.getElementById(`dp-${id}`);
  const input = get('n');
  const method = get('method');
  const cells = get('cells');

  function validInput() {
    return input.validity.valid && Number.isInteger(input.valueAsNumber);
  }

  function draw(frame, active) {
    const valid = validInput();
    const n = valid ? input.valueAsNumber : null;
    const memo = method.value === 'memo';
    const count = n === null ? 0 : n + 1;
    while (cells.children.length > count) cells.lastElementChild.remove();
    while (cells.children.length < count) {
      const cell = document.createElement('li');
      const label = document.createElement('small');
      label.textContent = `F(${cells.children.length})`;
      cell.append(label, document.createElement('strong'));
      cells.append(cell);
    }
    Array.from(cells.children).forEach((cell, index) => {
      cell.className = 'dp-cell';
      cell.classList.toggle('reference', frame?.references.includes(index) ?? false);
      cell.classList.toggle('current', active && frame.index === index);
      cell.classList.toggle('result', Boolean(frame?.complete && frame.index === index));
      cell.lastElementChild.textContent = frame?.values[index] ?? '—';
    });

    input.disabled = method.disabled = active;
    get('stack').hidden = !memo;
    const stack = frame?.stack ?? [];
    get('stack').textContent = `호출 스택 · ${active ? stack.map(index => `F(${index})`).join(' → ') : '비어 있음'}`;
    get('metrics').textContent = `저장한 상태 ${frame?.values.filter(value => value !== null).length ?? 0}개`
      + (memo ? ` · 캐시 재사용 ${frame?.hits ?? 0}회` : '');
    get('title').textContent = memo ? '피보나치 캐시' : '피보나치 DP 배열';
    get('detail').textContent = memo
      ? '큰 문제에서 필요한 값으로 재귀 호출 · 캐시와 재귀 스택에 보조 공간 사용'
      : 'F(0)부터 순서대로 계산 · DP 배열에 보조 공간 사용';
  }

  mountDpPlayback({
    get, tabId: 'tab-fibonacci', validInput, draw,
    buildSteps: () => fibonacciSteps(input.valueAsNumber, method.value)
  });
})();