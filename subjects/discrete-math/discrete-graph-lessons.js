'use strict';

(() => {
  const { vertices, edges, neighbors, search, components, cycle, routeEdges, euler } = DiscreteGraph;
  const example = ['AB', 'BC', 'CD', 'AD', 'DE'];
  const tree = ['AB', 'BC', 'CD', 'DE'];
  const positions = [[220, 32], [368, 104], [315, 226], [125, 226], [72, 104]];
  const lessons = {
    graphs: [
      ['degree', '정점과 차수', '정점의 차수는 그 정점에 닿는 간선의 수 · 무방향 그래프에서 각 간선은 차수의 합에 2를 더함'],
      ['connectivity', '경로와 연결 요소', '경로는 간선을 따라 정점을 잇는 순서 · 사이클은 중간 정점을 반복하지 않고 출발점으로 돌아오는 경로 · 같은 연결 요소의 정점은 같은 색으로 표시'],
      ['euler', '오일러 경로 시연', '오일러 경로는 모든 간선을 정확히 한 번씩 지남 · 간선이 있는 정점들이 연결되어 있어야 하며, 홀수 차수 정점이 2개면 그 두 정점이 양 끝, 0개면 출발점으로 돌아오는 오일러 회로']
    ],
    trees: [
      ['definition', '트리의 두 조건', '무방향 그래프가 연결되어 있고 사이클이 없으면 트리 · 간선 목록에서 간선을 추가하거나 제거해 두 조건을 확인'],
      ['growth', '정점과 간선 추가', '정점 하나에서 시작해 새 정점을 기존 트리에 간선 하나로 연결 · 각 단계에서 정점 수와 간선 수가 하나씩 늘어남'],
      ['spanning', '간선을 제거해 신장 트리 만들기', '신장 트리는 원래 그래프의 모든 정점을 포함하는 트리 · 연결을 끊지 않는 간선을 제거해 사이클을 없앰']
    ]
  };

  function svgElement(tag, attributes) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    return element;
  }

  function mountDiagram(container) {
    const svg = svgElement('svg', { viewBox: '0 0 440 260', 'aria-hidden': 'true' });
    const lines = new Map(edges.map(edge => {
      const [[x1, y1], [x2, y2]] = [...edge].map(vertex => positions[vertices.indexOf(vertex)]);
      const line = svgElement('line', { x1, y1, x2, y2 });
      svg.append(line);
      return [edge, line];
    }));
    const nodes = vertices.map((vertex, index) => {
      const [x, y] = positions[index];
      const group = svgElement('g', { transform: `translate(${x} ${y})` });
      group.append(svgElement('circle', { r: 21 }));
      const text = svgElement('text', { dy: '.35em' });
      text.textContent = vertex;
      group.append(text);
      svg.append(group);
      return group;
    });
    container.append(svg);

    return ({ links, shown = vertices, primary = [], secondary = [], groups = [], current, marked = [] }) => {
      for (const [key, line] of lines) {
        line.classList.toggle('graph-hidden', !links.includes(key));
        line.classList.toggle('graph-secondary', secondary.includes(key));
        line.classList.toggle('graph-primary', primary.includes(key));
      }
      nodes.forEach((node, index) => {
        const vertex = vertices[index];
        node.dataset.group = groups.findIndex(group => group.includes(vertex));
        node.classList.toggle('graph-hidden', !shown.includes(vertex));
        node.classList.toggle('graph-current', current === vertex);
        node.classList.toggle('graph-marked', marked.includes(vertex));
      });
    };
  }

  function addSelect(container, id, label, initial) {
    const caption = document.createElement('label');
    caption.htmlFor = id;
    caption.textContent = label;
    const select = document.createElement('select');
    select.id = id;
    select.append(...vertices.map(vertex => new Option(vertex, vertex, vertex === initial, vertex === initial)));
    container.append(caption, select);
    return select;
  }

  function addEdgeButtons(container, onToggle) {
    const group = document.createElement('div');
    group.className = 'graph-edge-buttons';
    group.setAttribute('role', 'group');
    const buttons = edges.map(edge => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = [...edge].join('–');
      button.addEventListener('click', () => onToggle(edge));
      group.append(button);
      return button;
    });
    container.append(group);
    return (links, active, removalOnly) => {
      group.setAttribute('aria-label', removalOnly ? '제거할 간선' : '추가하거나 제거할 간선');
      buttons.forEach((button, index) => {
        const present = links.includes(edges[index]);
        button.hidden = removalOnly && !present;
        button.disabled = active;
        if (!removalOnly) button.setAttribute('aria-pressed', String(present));
      });
    };
  }

  function mountLesson([kind, title, explanation], index) {
    const lesson = document.createElement('div');
    lesson.className = 'discrete-graph-lesson';
    lesson.hidden = index !== 0;
    const intro = document.createElement('p');
    intro.className = 'graph-explanation';
    intro.textContent = explanation;
    lesson.append(intro, document.querySelector('#graph-player').content.cloneNode(true));
    panel.append(lesson);

    const get = part => {
      if (part === 'lesson') return lesson;
      if (part === 'form') return lesson.querySelector('form');
      return lesson.querySelector(`[data-part="${part}"]`);
    };
    get('heading').textContent = title;
    const drawDiagram = mountDiagram(get('canvas'));
    const playback = kind === 'euler' || kind === 'growth';
    const spanning = kind === 'spanning';
    const initialLinks = kind === 'definition' ? tree : example;
    let links = [...initialLinks];
    let notice = '';
    const inputs = get('inputs');
    const start = kind === 'connectivity' ? addSelect(inputs, 'graph-from', '시작 정점', 'A') : null;
    const end = kind === 'connectivity' ? addSelect(inputs, 'graph-to', '도착 정점', 'E') : null;
    let selected = 'A';
    const degreeCells = [];

    if (kind === 'degree') {
      const group = document.createElement('div');
      group.className = 'graph-edge-buttons';
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', '차수를 확인할 정점');
      for (const vertex of vertices) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = vertex;
        button.addEventListener('click', () => { selected = vertex; draw(); });
        group.append(button);
      }
      inputs.append(group);
      const table = document.createElement('table');
      table.className = 'graph-degrees';
      table.createCaption().textContent = '정점별 차수';
      const header = table.createTHead().insertRow();
      const values = table.createTBody().insertRow();
      for (const vertex of vertices) {
        const label = document.createElement('th');
        label.scope = 'col';
        label.textContent = vertex;
        header.append(label);
        degreeCells.push(values.insertCell());
      }
      get('canvas').after(table);
    }

    const updateEdges = kind === 'growth' ? null : addEdgeButtons(inputs, edge => {
      const present = links.includes(edge);
      const next = present ? links.filter(link => link !== edge) : [...links, edge];
      if (spanning && !search(edge[0], next).has(edge[1])) {
        notice = `${[...edge].join('–')} 제거 시 연결이 끊어짐`;
      } else {
        links = next;
        notice = spanning ? `${[...edge].join('–')} 제거 · 연결 유지` : '';
      }
      if (playback) get('form').dispatchEvent(new Event('input'));
      else draw();
    });

    function draw(frame, active = false) {
      updateEdges?.(links, active, spanning);
      const view = { links };
      let summary;
      if (kind === 'degree') {
        view.current = selected;
        view.primary = links.filter(edge => edge.includes(selected));
        degreeCells.forEach((cell, index) => {
          const vertex = vertices[index];
          cell.textContent = neighbors(vertex, links).length;
          cell.classList.toggle('graph-selected-degree', vertex === selected);
        });
        for (const button of inputs.firstElementChild.children) {
          button.setAttribute('aria-pressed', String(button.textContent === selected));
        }
        summary = `정점 5개 · 간선 ${links.length}개 · ${selected}의 차수 ${view.primary.length} · 차수의 합 ${links.length * 2} = 2 × ${links.length}`;
      } else if (kind === 'connectivity') {
        const route = search(start.value, links).get(end.value);
        const loop = cycle(links);
        view.primary = routeEdges(route ?? []);
        view.secondary = routeEdges(loop);
        view.groups = components(links);
        summary = `연결 요소 ${view.groups.length}개 (${view.groups.map(group => group.join(', ')).join(' / ')}) · 경로 ${route?.join(' → ') ?? '없음'} · 사이클 ${loop.length ? loop.join(' → ') : '없음'}`;
      } else if (kind === 'euler') {
        const result = euler(links);
        view.marked = result.odd;
        view.primary = routeEdges(frame?.route ?? []);
        view.current = frame?.route.at(-1);
        const verdict = result.reason ? '시연할 수 없음' : result.circuit ? '오일러 회로 가능' : '오일러 경로 가능';
        summary = `홀수 차수 정점 ${result.odd.join(', ') || '없음'} · ${verdict}`;
        if (frame) summary += ` · 사용한 간선 ${view.primary.length} / ${links.length}`;
        get('error').textContent = result.reason ?? '';
      } else if (kind === 'growth') {
        const count = frame?.count ?? 1;
        view.shown = ['A', 'B', 'D', 'C', 'E'].slice(0, count);
        view.links = ['AB', 'AD', 'BC', 'DE'].slice(0, count - 1);
        view.current = view.shown.at(-1);
        view.primary = view.links.slice(-1);
        summary = `정점 ${count}개 · 간선 ${count - 1}개 · ${count - 1} = ${count} − 1`;
      } else {
        const connected = components(links).length === 1;
        const loop = cycle(links);
        view.secondary = routeEdges(loop);
        const result = connected && !loop.length;
        summary = `${connected ? '연결됨' : '연결되지 않음'} · 사이클 ${loop.length ? '있음' : '없음'} · 간선 ${links.length}개 · ${result ? (spanning ? '신장 트리 완성' : '트리') : '트리 조건 미충족'}`;
        if (notice) summary += ` · ${notice}`;
      }
      get('formula').textContent = summary;
      drawDiagram(view);
    }

    if (playback) {
      if (kind === 'growth') inputs.hidden = true;
      mountDpPlayback({
        get, tabId: `tab-${index}`, draw,
        validInput: () => kind === 'growth' || Boolean(euler(links).route),
        buildSteps() {
          if (kind === 'growth') {
            const order = ['A', 'B', 'D', 'C', 'E'];
            const joins = ['AB', 'AD', 'BC', 'DE'];
            return order.map((vertex, position) => ({
              count: position + 1,
              code: position ? `+${vertex}, +${[...joins[position - 1]].join('–')}` : 'V = {A}, E = ∅',
              message: position ? '새 정점을 간선 하나로 기존 트리에 연결' : '정점 하나와 간선 0개에서 시작',
              complete: position === order.length - 1
            }));
          }
          const { route, circuit } = euler(links);
          return route.map((vertex, position) => ({
            route: route.slice(0, position + 1),
            code: route.slice(0, position + 1).join(' → '),
            message: position === 0 ? `정점 ${vertex}에서 출발`
              : position === route.length - 1 ? `모든 간선을 한 번씩 사용 · 오일러 ${circuit ? '회로' : '경로'} 완성`
                : `${route[position - 1]}–${vertex} 간선을 사용`,
            complete: position === route.length - 1
          }));
        }
      });
      get('form').addEventListener('reset', () => { links = [...initialLinks]; });
    } else {
      lesson.querySelector('[data-part="start"]').textContent = '초기화';
      get('form').addEventListener('submit', event => {
        event.preventDefault();
        get('form').reset();
        links = [...initialLinks];
        selected = 'A';
        notice = '';
        draw();
      });
      start?.addEventListener('change', () => draw());
      end?.addEventListener('change', () => draw());
      panel.addEventListener('lesson-tab-change', event => { lesson.hidden = event.detail !== `tab-${index}`; });
      draw();
    }
  }

  lessons[panel.dataset.unit].forEach(mountLesson);
})();
