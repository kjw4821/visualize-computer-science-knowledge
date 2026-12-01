'use strict';

(() => {
  const get = id => document.getElementById(`clique-${id}`);
  const { clauses, vertices, variables, label, edges, steps, verify } = CliqueReduction;
  const graph = get('graph');
  const positions = vertices.map(({ group }, i) => [60 + group * 180, 72 + (i % 3) * 55]);
  const key = pair => pair.join('-');

  function svg(tag, attrs, text) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
    if (text !== undefined) element.textContent = text;
    graph.append(element);
    return element;
  }

  clauses.forEach((_, group) => {
    const x = 60 + group * 180;
    svg('rect', { class: 'clique-group', x: x - 38, y: 31, width: 76, height: 180, rx: 16 });
    svg('text', { x, y: 17 }, `절 ${group + 1}`);
  });

  function line([i, j], className) {
    const [x1, y1] = positions[i];
    const [x2, y2] = positions[j];
    return svg('line', { x1, y1, x2, y2, class: className });
  }

  const lines = edges.map(pair => [key(pair), line(pair, 'clique-edge')]);
  const conflicts = vertices.flatMap((vertex, i) => vertices.slice(i + 1).flatMap((other, offset) =>
    vertex.group !== other.group && vertex.literal === -other.literal
      ? [[i, i + offset + 1]] : []
  )).map(pair => [key(pair), line(pair, 'clique-conflict')]);

  const nodes = vertices.map(({ literal }, index) => {
    const [x, y] = positions[index];
    const node = svg('g', { transform: `translate(${x} ${y})` });
    node.append(svg('circle', { r: 17 }), svg('text', {}, label(literal)));
    return node;
  });

  const choices = clauses.map((clause, group) => {
    const expression = get('formula').appendChild(document.createElement('li'));
    expression.textContent = '(' + clause.map(label).join(' ∨ ') + ')';
    const field = document.createElement('label');
    field.append(`절 ${group + 1} `);
    const select = field.appendChild(document.createElement('select'));
    select.append(new Option('선택', ''));
    clause.forEach((literal, index) => select.append(new Option(label(literal), group * clause.length + index)));
    get('choices').append(field);
    return select;
  });

  let current;
  function draw(frame) {
    if (!frame) choices.forEach(choice => { choice.selectedIndex = 0; });
    current = frame;
    const selected = frame?.complete
      ? choices.filter(choice => choice.value !== '').map(choice => Number(choice.value)) : [];
    const result = verify(selected);
    const connected = new Set((result?.connected ?? []).map(key));
    const missing = new Set((result?.missing ?? frame?.missing ?? []).map(key));
    const visible = new Set((frame?.edges ?? []).map(key));
    const added = new Set((frame?.added ?? []).map(key));

    get('choices').hidden = !frame?.complete;
    nodes.forEach((node, index) => {
      node.classList.toggle('clique-invisible', index >= (frame?.count ?? 0));
      node.classList.toggle('current', frame?.focus?.includes(index) || selected.includes(index));
      node.classList.toggle('visited', Boolean(result?.assignment && selected.includes(index)));
    });
    for (const [id, element] of lines) {
      element.classList.toggle('clique-invisible', !visible.has(id));
      element.classList.toggle('current', added.has(id));
      element.classList.toggle('visited', connected.has(id));
    }
    for (const [id, element] of conflicts) element.classList.toggle('clique-invisible', !missing.has(id));
    get('metrics').textContent = `정점 ${frame?.count ?? 0}개 · 간선 ${visible.size}개 · 목표 클릭 크기 3`;

    const status = get('result');
    if (!result) {
      status.textContent = '각 절에서 리터럴 하나를 선택';
    } else if (result.assignment) {
      const assignment = result.assignment.map((value, index) => `${variables[index]} = ${value ? '참' : '거짓'}`);
      status.textContent = `크기 3인 클릭 확인 · 만족 배정 ${assignment.join(', ')}`;
    } else {
      const reasons = result.missing.map(([i, j]) => {
        const a = vertices[i];
        const b = vertices[j];
        return `절 ${a.group + 1}의 ${label(a.literal)}와 절 ${b.group + 1}의 ${label(b.literal)}`;
      });
      status.textContent = `현재 후보는 클릭이 아님 · 연결이 없는 쌍 ${reasons.join(', ')}`;
    }
  }

  get('choices').addEventListener('change', () => draw(current));
  mountDpPlayback({ get, tabId: 'tab-complete', validInput: () => true, draw, buildSteps: steps });
})();
