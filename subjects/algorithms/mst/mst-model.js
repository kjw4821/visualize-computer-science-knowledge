'use strict';

const MinimumSpanningTree = (() => {
  const compare = (a, b) => a.weight - b.weight || a.id.localeCompare(b.id);
  const name = edge => `${edge.from}–${edge.to}`;

  class EdgeQueue {
    items = [];

    push(edge) {
      const items = this.items;
      let index = items.length;
      items.push(edge);
      while (index > 0) {
        const parent = Math.floor((index - 1) / 2);
        if (compare(items[parent], edge) <= 0) break;
        items[index] = items[parent];
        index = parent;
      }
      items[index] = edge;
    }

    pop() {
      const items = this.items;
      const first = items[0];
      const last = items.pop();
      if (!items.length) return first;
      let index = 0;
      while (2 * index + 1 < items.length) {
        const left = 2 * index + 1;
        const right = left + 1;
        const child = right < items.length && compare(items[right], items[left]) < 0 ? right : left;
        if (compare(last, items[child]) <= 0) break;
        items[index] = items[child];
        index = child;
      }
      items[index] = last;
      return first;
    }
  }

  function buildSteps(vertices, edges, mode, source) {
    const ordered = edges.map(edge => ({
      ...edge, id: [edge.from, edge.to].sort().join('-')
    })).sort(compare);
    const parent = new Map(vertices.map(vertex => [vertex, vertex]));
    const size = new Map(vertices.map(vertex => [vertex, 1]));
    const tree = new Set();
    const selected = [];
    const rejected = [];
    const steps = [];
    let cost = 0;
    const prim = mode === 'prim';
    const queue = new EdgeQueue();
    const adjacency = new Map(vertices.map(vertex => [vertex, []]));
    if (prim) ordered.forEach(edge => {
      adjacency.get(edge.from).push(edge);
      adjacency.get(edge.to).push(edge);
    });

    function find(vertex) {
      if (parent.get(vertex) !== vertex) parent.set(vertex, find(parent.get(vertex)));
      return parent.get(vertex);
    }

    function addVertex(vertex) {
      tree.add(vertex);
      for (const edge of adjacency.get(vertex)) {
        if (!tree.has(edge.from) || !tree.has(edge.to)) queue.push(edge);
      }
    }

    function record(kind, code, description, edge = null) {
      const groups = new Map();
      if (!prim) for (const vertex of vertices) {
        const root = find(vertex);
        if (!groups.has(root)) groups.set(root, []);
        groups.get(root).push(vertex);
      }
      steps.push({
        kind, code, description, active: edge?.id,
        selected: [...selected], rejected: [...rejected], cost,
        tree: [...tree], groups: [...groups.values()],
        rows: prim ? [...queue.items].filter(candidate =>
          tree.has(candidate.from) !== tree.has(candidate.to)).sort(compare) : ordered
      });
    }

    if (prim) {
      addVertex(source);
      record('initial', 'addVertex(start)', `${source}에서 시작해 바깥 정점으로 이어지는 간선을 후보에 추가`);
    } else {
      record('initial', 'sort(edges, byWeight)', '간선을 가중치 오름차순으로 정렬하고 각 정점을 별도 집합으로 초기화');
    }

    let cursor = 0;
    while (selected.length < vertices.length - 1) {
      const edge = prim ? queue.pop() : ordered[cursor++];
      if (!edge) break;
      if (prim && tree.has(edge.from) && tree.has(edge.to)) continue;
      const label = name(edge);
      record('inspect', prim ? 'edge = queue.popMin()' : 'find(edge.from) == find(edge.to)',
        `${label} 간선 검사 · 가중치 ${edge.weight}`, edge);

      if (prim) {
        addVertex(tree.has(edge.from) ? edge.to : edge.from);
      } else {
        let from = find(edge.from);
        let to = find(edge.to);
        if (from === to) {
          rejected.push(edge.id);
          record('skip', 'continue', `${label}의 두 정점이 이미 같은 집합에 있어 사이클을 만들므로 건너뜀`, edge);
          continue;
        }
        if (size.get(from) < size.get(to)) [from, to] = [to, from];
        parent.set(to, from);
        size.set(from, size.get(from) + size.get(to));
      }
      selected.push(edge.id);
      cost += edge.weight;
      record('accept', prim ? 'addVertex(outside); accept(edge)' : 'union(edge.from, edge.to); accept(edge)',
        `${label} 채택 · ${prim ? '나무에 새 정점 추가' : '두 연결 요소 결합'} · 누적 가중치 ${cost}`, edge);
    }

    const connected = selected.length === vertices.length - 1;
    record('complete', connected ? 'return tree' : 'return noSpanningTree',
      connected ? `정점 ${vertices.length}개를 간선 ${selected.length}개로 연결 · 총 가중치 ${cost}`
        : '그래프가 연결되어 있지 않아 최소 신장 트리를 만들 수 없음');
    steps.at(-1).connected = connected;
    return steps;
  }

  return { buildSteps };
})();

if (typeof module !== 'undefined') module.exports = MinimumSpanningTree;
