'use strict';

const ShortestPath = (() => {
  function dijkstra(vertices, edges, source) {
    const distances = Object.fromEntries(vertices.map(vertex => [vertex, Infinity]));
    const previous = Object.fromEntries(vertices.map(vertex => [vertex, null]));
    const settled = new Set();
    const steps = [];
    const outgoing = new Map(vertices.map(vertex => [vertex, []]));
    for (const edge of edges) outgoing.get(edge.from).push(edge);

    function record(code, description, active = null, edge = null) {
      steps.push({
        distances: { ...distances },
        previous: { ...previous },
        settled: [...settled],
        code, description, active, edge
      });
    }

    distances[source] = 0;
    record(`dist[${source}] = 0`, '출발점 거리 0 · 나머지 거리 ∞', source);
    for (let turn = 0; turn < vertices.length; turn++) {
      let current = null;
      let minimum = Infinity;
      for (const vertex of vertices) {
        if (!settled.has(vertex) && distances[vertex] < minimum) {
          current = vertex;
          minimum = distances[vertex];
        }
      }
      if (current === null) break;
      settled.add(current);
      record(`dist[${current}] = ${minimum}`, `미확정 정점 중 최솟값 · ${current} 거리 확정`, current);

      for (const edge of outgoing.get(current)) {
        const oldDistance = distances[edge.to];
        const candidate = minimum + edge.weight;
        const oldLabel = Number.isFinite(oldDistance) ? oldDistance : '∞';
        const improved = candidate < oldDistance;
        if (improved) {
          distances[edge.to] = candidate;
          previous[edge.to] = current;
        }
        const comparison = `${minimum} + ${edge.weight} = ${candidate}`;
        const description = improved
          ? `${edge.to} 거리 갱신 · ${oldLabel} → ${candidate}`
          : `${edge.to} 거리 유지 · 현재 ${oldLabel}`;
        record(
          improved ? `dist[${edge.to}] = ${comparison}` : `${comparison} ≥ dist[${edge.to}]`,
          description, current, edge
        );
      }
    }
    record('return dist, prev', '도달 가능한 모든 정점의 최단 거리 확정');
    return steps;
  }

  function pathTo(step, target) {
    if (!Number.isFinite(step.distances[target])) return [];
    const path = [];
    for (let vertex = target; vertex !== null; vertex = step.previous[vertex]) {
      path.push(vertex);
    }
    return path.reverse();
  }

  function matrixPath(next, from, to) {
    if (next[from][to] === null) return [];
    const route = [from];
    while (from !== to) {
      from = next[from][to];
      route.push(from);
    }
    return route;
  }

  function floydWarshall(vertices, edges) {
    const index = new Map(vertices.map((vertex, position) => [vertex, position]));
    const distances = vertices.map((_, i) => vertices.map((_, j) => i === j ? 0 : Infinity));
    const next = vertices.map((_, i) => vertices.map((_, j) => i === j ? i : null));
    const steps = [];
    let comparisons = 0;
    let updates = 0;

    function record(code, description, via = null, change = null, checked = 0) {
      steps.push({
        distances: distances.map(row => [...row]),
        next: next.map(row => [...row]),
        code, description, via, change, checked, comparisons, updates
      });
    }

    for (const edge of edges) {
      const from = index.get(edge.from);
      const to = index.get(edge.to);
      if (edge.weight < distances[from][to]) {
        distances[from][to] = edge.weight;
        next[from][to] = to;
      }
    }
    record('dist[i][j] = 0 / w(i,j) / ∞', '자기 자신은 0 · 직접 연결은 가중치 · 나머지는 ∞');

    for (const [k, via] of vertices.entries()) {
      let viaUpdates = 0;
      record(`k = ${via}`, `${via}를 경유 정점으로 추가`, k);
      for (const [i, from] of vertices.entries()) {
        for (const [j, to] of vertices.entries()) {
          comparisons++;
          const left = distances[i][k];
          const right = distances[k][j];
          const old = distances[i][j];
          const candidate = left + right;
          if (candidate >= old) continue;
          const route = [...matrixPath(next, i, k), ...matrixPath(next, k, j).slice(1)];
          distances[i][j] = candidate;
          next[i][j] = next[i][k];
          updates++;
          viaUpdates++;
          record(
            `dist[${from}][${to}] = ${left} + ${right} = ${candidate}`,
            `${via} 경유 · 거리 ${Number.isFinite(old) ? old : '∞'} → ${candidate}`,
            k, { from: i, to: j, route }, i * vertices.length + j + 1
          );
        }
      }
      record('다음 경유 정점으로 이동', `${via} 경유 검사 완료 · ${viaUpdates}칸 갱신`, k, null, vertices.length ** 2);
    }
    record('return dist, next', '모든 정점 쌍의 최단 거리 확정');
    return steps;
  }

  return { dijkstra, pathTo, floydWarshall, matrixPath };
})();

if (typeof module !== 'undefined') module.exports = ShortestPath;
