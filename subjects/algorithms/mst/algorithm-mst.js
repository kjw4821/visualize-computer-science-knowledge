'use strict';

(() => {
  const get = name => document.getElementById('mst-' + name);
  const points = { A: [52, 112], B: [162, 42], C: [162, 182], D: [332, 42], E: [387, 182] };
  const vertices = Object.keys(points);
  const edges = [
    { from: 'A', to: 'B', weight: 3 }, { from: 'A', to: 'C', weight: 4 },
    { from: 'B', to: 'C', weight: 2 }, { from: 'B', to: 'D', weight: 7 },
    { from: 'C', to: 'D', weight: 5 }, { from: 'C', to: 'E', weight: 8 },
    { from: 'D', to: 'E', weight: 1 }
  ].map(edge => ({ ...edge, id: edge.from + '-' + edge.to }));
  const label = edge => edge.from + '–' + edge.to;
  const byId = new Map(edges.map(edge => [edge.id, edge]));
  const player = new StepPlayer(1000);
  const source = get('source');
  const auto = get('auto');
  const start = get('start');
  const progress = get('progress');
  const completed = new Map();
  let mode = 'kruskal';
  let steps = [];
  let index = 0;

  source.innerHTML = vertices.map(vertex => `<option>${vertex}</option>`).join('');
  get('weights').innerHTML = edges.map(edge =>
    `<label>${label(edge)} <input type="number" min="0" max="999" step="1" required
      value="${edge.weight}" aria-describedby="mst-hint mst-error"></label>`
  ).join('');
  const inputs = [...get('weights').querySelectorAll('input')];
  get('graph').innerHTML = edges.map(edge => {
    const [x1, y1] = points[edge.from];
    const [x2, y2] = points[edge.to];
    const length = Math.hypot(x2 - x1, y2 - y1);
    const dx = (x2 - x1) / length;
    const dy = (y2 - y1) / length;
    return `<g class="path-edge" data-edge="${edge.id}">
      <line x1="${x1 + dx * 21}" y1="${y1 + dy * 21}" x2="${x2 - dx * 21}" y2="${y2 - dy * 21}"/>
      <text x="${(x1 + x2) / 2 - dy * 13}" y="${(y1 + y2) / 2 + dx * 13}" dominant-baseline="central"></text>
    </g>`;
  }).join('') + vertices.map(vertex => {
    const [x, y] = points[vertex];
    return `<g class="path-node" data-vertex="${vertex}"><circle cx="${x}" cy="${y}" r="21"/>
      <text x="${x}" y="${y}" dominant-baseline="central">${vertex}</text></g>`;
  }).join('');
  const graphEdges = [...get('graph').querySelectorAll('[data-edge]')];
  const graphNodes = [...get('graph').querySelectorAll('[data-vertex]')];
  const valid = () => inputs.every(input => input.validity.valid);
  const weightedEdges = () => edges.map((edge, i) => ({
    ...edge, weight: inputs[i].validity.valid ? inputs[i].valueAsNumber : null
  }));
  const atEnd = () => steps.length > 0 && index === steps.length - 1;

  function renderGraph(step, weights) {
    graphEdges.forEach((group, i) => {
      const edge = weights[i];
      group.querySelector('text').textContent = edge.weight ?? '?';
      group.classList.toggle('is-active', step?.kind === 'inspect' && step.active === edge.id);
      group.classList.toggle('is-route', Boolean(step?.selected.includes(edge.id)));
      group.classList.toggle('is-skipped', step?.kind === 'skip' && step.active === edge.id);
    });
    const active = byId.get(step?.active);
    const acceptedVertices = new Set(mode === 'prim' ? step?.tree : step?.selected.flatMap(id => {
      const edge = byId.get(id);
      return [edge.from, edge.to];
    }));
    graphNodes.forEach(node => {
      const vertex = node.dataset.vertex;
      node.classList.toggle('is-active', step?.kind === 'inspect' && (active.from === vertex || active.to === vertex));
      node.classList.toggle('is-settled', acceptedVertices.has(vertex));
    });
  }

  function renderTable(step, weights, prim) {
    let rows = step?.rows ?? weights.filter(edge => !prim || edge.from === source.value || edge.to === source.value)
      .sort((a, b) => (a.weight ?? Infinity) - (b.weight ?? Infinity) || a.id.localeCompare(b.id));
    if (prim && step?.kind === 'inspect') rows = [weights.find(edge => edge.id === step.active), ...rows];
    get('rows').innerHTML = rows.map(edge => {
      const active = edge.id === step?.active;
      let status = prim ? '후보' : '대기';
      if (step?.selected.includes(edge.id)) status = '채택';
      else if (step?.rejected.includes(edge.id)) status = '건너뜀';
      else if (active) status = '검사 중';
      else if (atEnd()) status = '미선택';
      return `<tr class="${active ? 'is-active' : ''}"><th scope="row">${label(edge)}</th><td>${edge.weight ?? '?'}</td><td>${status}</td></tr>`;
    }).join('') || '<tr><td colspan="3">후보 간선 없음</td></tr>';
  }

  function render() {
    const step = steps[index];
    const prim = mode === 'prim';
    const final = atEnd();
    const locked = Boolean(step) && !final;
    const weights = weightedEdges();
    source.disabled = locked || !prim;
    const invalid = !valid();
    get('error').hidden = !invalid;
    get('error').textContent = invalid ? '모든 간선 가중치를 0~999 사이의 정수로 입력' : '';
    inputs.forEach(input => { input.disabled = locked; });
    start.disabled = invalid;
    start.textContent = locked ? '↺ 초기화' : final ? '다시 시작' : '시작';

    renderGraph(step, weights);
    renderTable(step, weights, prim);
    get('groups').textContent = prim
      ? `현재 나무의 정점 · ${(step?.tree ?? []).join(', ') || '—'}`
      : `연결 요소 · ${(step?.groups ?? vertices.map(vertex => [vertex]))
        .map(group => '{' + group.join(', ') + '}').join(' ')}`;
    get('cost').textContent = `채택 ${step?.selected.length ?? 0} / ${vertices.length - 1} · 누적 가중치 ${step?.cost ?? 0}`;
    get('result').hidden = !final;
    get('result').textContent = final && step.connected
      ? `${step.selected.map(id => label(byId.get(id))).join(', ')} · 총 가중치 ${step.cost}` : '';
    get('feedback').hidden = get('controls').hidden = !step;
    get('code').textContent = step?.code ?? '';
    get('description').textContent = step?.description ?? '';
    get('step').textContent = step ? `${index + 1} / ${steps.length} 단계` : '';
    get('mode').textContent = final ? '완료' : auto.checked ? '자동 진행' : '수동 진행';
    get('prev').disabled = index === 0;
    get('next').disabled = !locked;

    progress.classList.remove('running');
    progress.classList.toggle('complete', final);
    progress.style.transform = locked ? `scaleX(${index / (steps.length - 1)})` : '';
    if (locked && auto.checked) {
      void progress.offsetWidth;
      progress.classList.add('running');
    }
  }

  function resume() {
    player.stop();
    if (!auto.checked || !steps.length || atEnd()) return;
    player.play(() => {
      index++;
      render();
      return !atEnd();
    });
  }

  function clearRun() {
    player.stop();
    steps = [];
    index = 0;
    render();
  }

  function selectMode(next) {
    player.stop();
    if (atEnd()) completed.set(mode, steps);
    else completed.delete(mode);
    mode = next;
    const prim = mode === 'prim';
    get('source-label').hidden = !prim;
    get('intro').textContent = prim
      ? '시작 정점에서 나무를 키우며 나무 안과 바깥을 잇는 가장 가벼운 간선을 채택'
      : '전체 간선을 가중치 순으로 검사하고 서로 다른 연결 요소를 잇는 간선을 채택';
    get('table-title').textContent = prim ? '현재 후보 간선' : '가중치 순으로 정렬한 간선';
    get('complexity').textContent = '시간 복잡도 O(E log E) · 보조 공간 O(V + E)';
    get('complexity-detail').textContent = prim
      ? '최소 힙으로 가장 가벼운 후보를 꺼내고, 양 끝이 이미 나무에 들어간 간선은 제외'
      : '간선 정렬이 실행 시간을 지배 · 서로소 집합으로 연결 요소를 확인하고 합침';
    steps = completed.get(mode) ?? [];
    index = Math.max(0, steps.length - 1);
    render();
  }

  get('form').addEventListener('submit', event => {
    event.preventDefault();
    if (steps.length && !atEnd()) {
      inputs.forEach((input, i) => { input.value = String(edges[i].weight); });
      source.value = vertices[0];
      completed.clear();
      clearRun();
      return;
    }
    if (!valid()) return;
    steps = MinimumSpanningTree.buildSteps(vertices, weightedEdges(), mode, source.value);
    index = 0;
    render();
    resume();
  });

  get('prev').addEventListener('click', () => {
    index--;
    render();
    resume();
  });
  get('next').addEventListener('click', () => {
    index++;
    render();
    resume();
  });
  auto.addEventListener('change', () => {
    render();
    resume();
  });
  source.addEventListener('change', () => {
    completed.delete('prim');
    clearRun();
  });
  inputs.forEach(input => input.addEventListener('input', () => {
    completed.clear();
    clearRun();
  }));
  document.getElementById('lesson-panel').addEventListener('lesson-tab-change', event => {
    selectMode(event.detail === 'tab-1' ? 'prim' : 'kruskal');
  });
  window.addEventListener('pagehide', () => player.stop());
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      render();
      resume();
    }
  });
  selectMode(mode);
})();
