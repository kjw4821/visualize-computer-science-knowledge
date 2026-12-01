'use strict';

const ComplexityPractice = (() => {
  const vertices = Object.freeze(['A', 'B', 'C', 'D', 'E']);
  const edges = Object.freeze(['AB', 'AC', 'BD', 'CD', 'DE']);
  const edgeKey = (a, b) => [a, b].sort().join('');
  const neighbors = Object.fromEntries(vertices.map(vertex => [
    vertex, vertices.filter(other => edges.includes(edgeKey(vertex, other)))
  ]));

  function reachabilitySteps() {
    const queue = ['A'];
    const visited = new Set(queue);
    const previous = new Map();
    const steps = [];
    while (queue.length) {
      const current = queue.shift();
      steps.push({
        current, visited: [...visited], code: 'current = queue.dequeue()',
        message: `${current} 정점을 큐에서 꺼내 도착 정점 E와 비교`
      });
      if (current === 'E') {
        const path = [];
        for (let vertex = current; vertex; vertex = previous.get(vertex)) path.unshift(vertex);
        steps.push({
          visited: path, path, complete: true, code: 'return true',
          message: `예 · ${path.join(' → ')} 경로로 E에 도달 가능`
        });
        return steps;
      }
      for (const next of neighbors[current]) {
        if (visited.has(next)) continue;
        previous.set(next, current);
        visited.add(next);
        queue.push(next);
        steps.push({
          current, visited: [...visited], edge: edgeKey(current, next),
          code: 'queue.enqueue(next)', message: `${next} 정점을 발견해 큐에 추가`
        });
      }
    }
    steps.push({ visited: [...visited], complete: true, code: 'return false', message: '아니오 · E에 도달할 수 없음' });
    return steps;
  }

  function verificationSteps(candidate) {
    const steps = [];
    const path = [];
    const seen = new Set();
    for (const current of candidate) {
      const previous = path.at(-1);
      const edge = previous && edgeKey(previous, current);
      const reason = !vertices.includes(current) ? '그래프에 없는 정점'
        : seen.has(current) ? `${current} 정점이 중복됨`
        : edge && !edges.includes(edge) ? `${previous}와 ${current} 사이에 간선이 없음` : '';
      if (reason) {
        steps.push({ current, path: [...path], complete: true, code: 'reject(candidate)', message: `후보 검증 실패 · ${reason}` });
        return steps;
      }
      path.push(current);
      seen.add(current);
      steps.push({
        current, path: [...path], edge, code: 'checkVertexAndEdge(current)',
        message: previous ? `${previous}–${current} 간선과 ${current}의 중복 여부 확인` : `${current} 정점에서 후보 경로 검증 시작`
      });
    }
    const completePath = path.length === vertices.length;
    steps.push({
      path: [...path], complete: true, code: completePath ? 'accept(candidate)' : 'reject(candidate)',
      message: completePath ? '후보 검증 통과 · 모든 정점을 한 번씩 방문하는 경로' : '후보 검증 실패 · 방문하지 않은 정점이 있음'
    });
    return steps;
  }

  return { vertices, edges, edgeKey, reachabilitySteps, verificationSteps };
})();

if (typeof module !== 'undefined') module.exports = ComplexityPractice;
