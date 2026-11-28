'use strict';

(() => {
  const get = id => document.getElementById(id);
  const points = { A: [55, 115], B: [162, 52], C: [162, 181], D: [290, 115], E: [387, 115] };
  const vertices = Object.keys(points);
  const edges = [
    { from: 'A', to: 'B', weight: 2 },
    { from: 'A', to: 'C', weight: 7 },
    { from: 'B', to: 'C', weight: 3 },
    { from: 'B', to: 'D', weight: 6 },
    { from: 'C', to: 'D', weight: 1 },
    { from: 'D', to: 'E', weight: 2 }
  ];
  const source = get('path-source');
  const resultSource = get('path-result-source');
  const target = get('path-target');
  const start = get('path-start');
  const auto = get('path-auto');
  const progress = get('path-progress');
  const player = new StepPlayer(1000);
  let steps = [];
  let index = 0;
  let done = false;
  let floyd = false;
  const completed = new Map();

  const options = vertices.map(vertex => `<option>${vertex}</option>`).join('');
  source.innerHTML = options;
  resultSource.innerHTML = options;
  target.innerHTML = options;
  target.value = 'E';

  get('path-weights').innerHTML = edges.map(({ from, to, weight }) => `
    <label>${from} → ${to}
      <input type="number" min="0" max="999" step="1" required value="${weight}" aria-describedby="path-weight-hint path-error">
    </label>`).join('');
  const inputs = [...get('path-weights').querySelectorAll('input')];

  get('path-graph').innerHTML = `
    <defs><marker id="path-arrow" markerWidth="9" markerHeight="9" refX="8" refY="4"
      orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L8 4 L0 8 Z"/></marker></defs>
    ${edges.map(({ from, to }, index) => {
      const [x1, y1] = points[from];
      const [x2, y2] = points[to];
      const length = Math.hypot(x2 - x1, y2 - y1);
      const dx = (x2 - x1) / length;
      const dy = (y2 - y1) / length;
      return `<g id="path-edge-${index}" class="path-edge">
        <line x1="${x1 + dx * 22}" y1="${y1 + dy * 22}"
          x2="${x2 - dx * 24}" y2="${y2 - dy * 24}" marker-end="url(#path-arrow)"/>
        <text x="${(x1 + x2) / 2 - dy * 13}" y="${(y1 + y2) / 2 - 9}"></text>
      </g>`;
    }).join('')}
    ${vertices.map(vertex => {
      const [x, y] = points[vertex];
      return `<g id="path-node-${vertex}" class="path-node">
        <circle class="path-node-ring" cx="${x}" cy="${y}" r="27"/>
        <circle cx="${x}" cy="${y}" r="21"/>
        <text x="${x}" y="${y}" dominant-baseline="central">${vertex}</text></g>`;
    }).join('')}`;

  get('path-rows').innerHTML = vertices.map(vertex =>
    `<tr id="path-row-${vertex}"><th scope="row">${vertex}</th><td></td><td></td><td></td></tr>`
  ).join('');
  const rows = vertices.map(vertex => get(`path-row-${vertex}`));
  const headers = vertices.map(vertex => `<th scope="col">${vertex}</th>`).join('');
  get('path-matrix').innerHTML = `
    <thead><tr><th scope="col">출발 ↓ 도착 →</th>${headers}</tr></thead>
    <tbody>${vertices.map((vertex, i) => `<tr><th scope="row">${vertex}</th>
      ${vertices.map((_, j) => `<td id="path-cell-${i}-${j}">—</td>`).join('')}</tr>`).join('')}</tbody>`;
  const matrix = vertices.map((_, i) => vertices.map((_, j) => get(`path-cell-${i}-${j}`)));
  const nodes = vertices.map(vertex => get(`path-node-${vertex}`));
  const edgeGroups = edges.map((_, index) => get(`path-edge-${index}`));

  function renderDistances(step, final) {
    vertices.forEach((vertex, vertexIndex) => {
      const active = step?.active === vertex || step?.edge?.to === vertex;
      const settled = step?.settled.includes(vertex);
      const distance = step?.distances[vertex];
      rows[vertexIndex].classList.toggle('is-active', active);
      const cells = rows[vertexIndex].cells;
      cells[1].textContent = Number.isFinite(distance) ? distance : step ? '∞' : '—';
      cells[2].textContent = step?.previous[vertex] ?? '—';
      cells[3].textContent = settled ? '확정' : final ? '도달 불가' : step ? '미확정' : '—';
    });
  }

  function renderMatrix(step, final, from, to) {
    const change = step?.change;
    const via = step?.via;
    matrix.forEach((row, i) => row.forEach((cell, j) => {
      const distance = step?.distances[i][j];
      const reference = change && ((i === change.from && j === via) || (i === via && j === change.to));
      const updated = change && i === change.from && j === change.to;
      cell.textContent = Number.isFinite(distance) ? distance : step ? '∞' : '—';
      cell.classList.toggle('is-reference', Boolean(reference));
      cell.classList.toggle('is-updated', Boolean(updated));
      cell.classList.toggle('is-selected', final && i === from && j === to);
    }));
    const metrics = get('path-metrics');
    metrics.hidden = !step;
    metrics.textContent = step ? [
      via != null ? `${vertices[via]} 경유 검사 ${step.checked}/${vertices.length ** 2}` : '',
      `전체 검사 ${step.comparisons}/${vertices.length ** 3} · 갱신 ${step.updates}회`
    ].filter(Boolean).join(' · ') : '';
  }

  function render() {
    const step = steps[index];
    const final = Boolean(step) && done;
    const from = floyd ? resultSource.selectedIndex : source.selectedIndex;
    const to = target.selectedIndex;
    let route = [];
    if (final) {
      route = floyd
        ? ShortestPath.matrixPath(step.next, from, to).map(vertex => vertices[vertex])
        : ShortestPath.pathTo(step, target.value);
    }
    const candidateRoute = floyd ? step?.change?.route.map(vertex => vertices[vertex]) ?? [] : [];
    const valid = inputs.every(input => input.validity.valid);
    const locked = Boolean(step) && !done;
    const canAdvance = Boolean(step) && !final;

    source.disabled = locked;
    inputs.forEach(input => { input.disabled = locked; });
    const error = get('path-error');
    error.hidden = valid;
    error.textContent = valid ? '' : '간선 가중치는 0~999 사이의 정수로 입력';
    start.disabled = !valid && !locked;
    start.textContent = locked ? '↺ 초기화' : done ? '다시 시작' : '시작';
    get('path-controls').hidden = !step;
    get('path-feedback').hidden = !step;
    get('path-result').hidden = !final;
    get('path-prev').disabled = index === 0;
    get('path-next').disabled = !canAdvance;
    get('path-step').textContent = step ? `${index + 1} / ${steps.length} 단계` : '';
    get('path-mode').textContent = final ? '완료' : auto.checked ? '자동 진행' : '수동 진행';
    get('path-code').textContent = step?.code ?? '';
    get('path-description').textContent = step?.description ?? '';

    if (floyd) renderMatrix(step, final, from, to);
    else {
      renderDistances(step, final);
      get('path-metrics').hidden = true;
    }
    vertices.forEach((vertex, vertexIndex) => {
      const active = floyd
        ? step?.via === vertexIndex || candidateRoute.includes(vertex)
        : step?.active === vertex || step?.edge?.to === vertex;
      const settled = !floyd && step?.settled.includes(vertex);
      const selected = floyd && (final ? vertexIndex === from || vertexIndex === to : step?.via === vertexIndex);
      nodes[vertexIndex].classList.toggle('is-active', active);
      nodes[vertexIndex].classList.toggle('is-settled', Boolean(settled));
      nodes[vertexIndex].classList.toggle('is-route', route.includes(vertex));
      nodes[vertexIndex].classList.toggle('is-selected', selected);
    });
    edges.forEach((edge, edgeIndex) => {
      const group = edgeGroups[edgeIndex];
      group.querySelector('text').textContent = inputs[edgeIndex].validity.valid ? inputs[edgeIndex].valueAsNumber : '—';
      const candidatePosition = candidateRoute.indexOf(edge.from);
      const active = floyd
        ? candidatePosition >= 0 && candidateRoute[candidatePosition + 1] === edge.to
        : step?.edge?.from === edge.from && step.edge.to === edge.to;
      group.classList.toggle('is-active', active);
      const position = route.indexOf(edge.from);
      group.classList.toggle('is-route', position >= 0 && route[position + 1] === edge.to);
    });
    const cost = final ? (floyd ? step.distances[from][to] : step.distances[target.value]) : null;
    get('path-route').textContent = !final ? '' : route.length
      ? `${route.join(' → ')} · 총비용 ${cost}`
      : `${vertices[from]} → ${vertices[to]} · 도달 불가 (∞)`;
  }

  function updateProgress() {
    progress.classList.remove('running');
    progress.classList.toggle('complete', done);
    progress.style.transform = steps.length && !done ? `scaleX(${index / (steps.length - 1)})` : '';
    if (steps.length && !done && auto.checked) {
      void progress.offsetWidth;
      progress.classList.add('running');
    }
  }

  function move(nextIndex) {
    index = nextIndex;
    done = index === steps.length - 1;
    render();
    updateProgress();
    return !done;
  }

  function resume() {
    player.stop();
    if (auto.checked && steps.length && !done) player.play(() => move(index + 1));
  }

  function reset() {
    player.stop();
    steps = [];
    index = 0;
    done = false;
    render();
    updateProgress();
  }

  get('path-form').addEventListener('submit', event => {
    event.preventDefault();
    if (steps.length && !done) {
      reset();
      return;
    }
    if (!inputs.every(input => input.validity.valid)) return;
    const weightedEdges = edges.map((edge, index) => ({ ...edge, weight: inputs[index].valueAsNumber }));
    steps = floyd
      ? ShortestPath.floydWarshall(vertices, weightedEdges)
      : ShortestPath.dijkstra(vertices, weightedEdges, source.value);
    move(0);
    resume();
  });
  get('path-prev').addEventListener('click', () => {
    move(index - 1);
    resume();
  });
  get('path-next').addEventListener('click', () => {
    move(index + 1);
    resume();
  });
  auto.addEventListener('change', () => {
    render();
    updateProgress();
    resume();
  });
  target.addEventListener('change', render);
  resultSource.addEventListener('change', render);
  source.addEventListener('change', () => {
    completed.delete(false);
    reset();
  });
  inputs.forEach(input => input.addEventListener('input', () => {
    completed.clear();
    reset();
  }));
  get('lesson-panel').addEventListener('lesson-tab-change', event => {
    player.stop();
    if (done) completed.set(floyd, steps);
    else completed.delete(floyd);
    floyd = event.detail === 'tab-1';
    get('path-source-label').hidden = floyd;
    get('path-distance-list').hidden = floyd;
    get('path-matrix-region').hidden = !floyd;
    get('path-result-source-label').hidden = !floyd;
    get('path-dijkstra-complexity').hidden = floyd;
    get('path-floyd-complexity').hidden = !floyd;
    get('path-intro').textContent = floyd
      ? '경유 정점을 하나씩 추가해 모든 정점 쌍의 최단 거리 계산'
      : '한 출발점에서 각 정점까지의 최단 거리 계산 · 간선 가중치는 0 이상';
    get('path-visual-title').textContent = floyd ? '가중치 그래프 · 거리 행렬' : '가중치 그래프 · 정점별 최단 거리';
    get('path-legend').textContent = floyd
      ? '이중 테두리 선택 정점 · 연보라색 참조 칸 · 진한 보라색 갱신 칸 · 초록색 최종 경로'
      : '보라색 현재 처리 · 초록색 거리 확정 또는 최단 경로';
    const saved = completed.get(floyd);
    if (saved) {
      steps = saved;
      move(steps.length - 1);
    } else reset();
  });
  window.addEventListener('pagehide', () => player.stop());
  window.addEventListener('pageshow', event => {
    if (event.persisted) resume();
  });
  reset();
})();
