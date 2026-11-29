'use strict';

(() => {
  const get = id => document.getElementById(`tsp-${id}`);
  const { cities, distances, legs, cost, label, steps } = TspPractice;
  const graph = get('graph');
  const limit = get('limit');
  const defaults = [1, 3, 2, 4];
  const positions = [[170, 27], [302, 83], [252, 207], [88, 207], [38, 83]];

  function svg(tag, attributes, parent = graph) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    return parent.appendChild(element);
  }

  const edgeKey = (i, j) => [Math.min(i, j), Math.max(i, j)].join('-');
  const edges = new Map();
  positions.forEach(([x1, y1], i) => {
    positions.slice(i + 1).forEach(([x2, y2], offset) => {
      const j = i + offset + 1;
      edges.set(edgeKey(i, j), svg('line', { x1, y1, x2, y2, class: 'tsp-edge' }));
    });
  });
  positions.forEach(([x, y], i) => {
    const node = svg('g', { transform: `translate(${x} ${y})` });
    svg('circle', { r: 17 }, node);
    svg('text', {}, node).textContent = cities[i];
  });

  const choices = defaults.map((city, index) => {
    const field = document.createElement('label');
    field.append(`${index + 2}번째 도시 `);
    const select = field.appendChild(document.createElement('select'));
    cities.slice(1).forEach((name, i) => select.append(new Option(name, i + 1, i + 1 === city)));
    get('order').append(field);
    return select;
  });

  const table = get('matrix');
  const head = table.tHead.insertRow();
  function header(row, text, scope) {
    const th = document.createElement('th');
    th.scope = scope;
    th.textContent = text;
    row.append(th);
  }
  header(head, '도시', 'col');
  cities.forEach(city => header(head, city, 'col'));
  const cells = distances.map((row, i) => {
    const tr = table.tBodies[0].insertRow();
    header(tr, cities[i], 'row');
    return row.map(distance => {
      const cell = tr.insertCell();
      cell.textContent = distance;
      return cell;
    });
  });

  let current;
  let previousOrder = [...defaults];
  const readOrder = () => [0, ...choices.map(choice => Number(choice.value))];

  function draw(frame, active = false) {
    current = frame;
    const candidate = readOrder();
    const shown = frame?.order ?? candidate;
    const highlighted = new Set(legs(shown).map(({ from, to }) => edgeKey(from, to)));
    const directed = new Set(legs(shown).map(({ from, to }) => `${from}-${to}`));
    for (const [id, line] of edges) {
      line.classList.toggle('current', highlighted.has(id) && !frame?.complete);
      line.classList.toggle('visited', highlighted.has(id) && Boolean(frame?.complete));
    }
    cells.forEach((row, i) => row.forEach((cell, j) => {
      cell.classList.toggle('current', directed.has(`${i}-${j}`));
    }));
    get('shown').textContent = `${frame?.complete ? '최단 순회' : frame ? '비교 중인 순회' : '선택한 후보'} · ${label(shown)}`;
    get('sum').textContent = `${legs(shown).map(leg => leg.distance).join(' + ')} = ${cost(shown)}`;
    get('candidate').textContent = `선택한 후보 · ${label(candidate)} · 총거리 ${cost(candidate)}`;
    get('best').textContent = frame ? `${frame.checked} / 12개 비교 · ${frame.complete ? '최솟값' : '현재 최솟값'} ${frame.best.total}` : '';

    const k = limit.valueAsNumber;
    const valid = Number.isInteger(k) && k >= 0;
    get('limit-error').hidden = valid;
    get('candidate-result').textContent = valid ? `후보의 한도 ${k} ${cost(candidate) <= k ? '충족' : '초과'}` : '';
    get('decision').textContent = valid && frame?.complete
      ? `결정 문제 · ${frame.best.total} ${frame.best.total <= k ? '≤' : '>'} ${k} → ${frame.best.total <= k ? '예, 한도 이하 순회가 있음' : '아니오, 한도 이하 순회가 없음'}`
      : valid ? '전체 순회를 비교하면 결정 문제의 답을 확인할 수 있음' : '';
    limit.disabled = active;
    choices.forEach(choice => { choice.disabled = active; });
  }

  choices.forEach((choice, index) => choice.addEventListener('change', () => {
    const displaced = previousOrder.indexOf(Number(choice.value));
    choices[displaced].value = previousOrder[index];
    previousOrder = readOrder().slice(1);
    draw(current);
  }));
  limit.addEventListener('input', () => draw(current));
  get('form').addEventListener('reset', () => {
    choices.forEach((choice, index) => { choice.value = defaults[index]; });
    previousOrder = [...defaults];
    limit.value = limit.defaultValue;
  });

  mountDpPlayback({ get, tabId: 'tab-hard', validInput: () => true, draw, buildSteps: steps });
})();
