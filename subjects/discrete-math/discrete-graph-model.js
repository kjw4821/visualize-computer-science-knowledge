'use strict';

const DiscreteGraph = (() => {
  const vertices = [...'ABCDE'];
  const edges = vertices.flatMap((first, index) =>
    vertices.slice(index + 1).map(second => first + second));
  const key = (a, b) => a < b ? a + b : b + a;
  const neighbors = (vertex, links) =>
    vertices.filter(other => other !== vertex && links.includes(key(vertex, other)));

  function search(start, links) {
    const paths = new Map([[start, [start]]]);
    const queue = [start];
    for (const vertex of queue) {
      for (const next of neighbors(vertex, links)) {
        if (paths.has(next)) continue;
        paths.set(next, [...paths.get(vertex), next]);
        queue.push(next);
      }
    }
    return paths;
  }

  function components(links) {
    const remaining = new Set(vertices);
    const groups = [];
    while (remaining.size) {
      const group = [...search(remaining.values().next().value, links).keys()];
      groups.push(group);
      group.forEach(vertex => remaining.delete(vertex));
    }
    return groups;
  }

  function cycle(links) {
    for (const edge of links) {
      const [first, second] = edge;
      const path = search(first, links.filter(link => link !== edge)).get(second);
      if (path) return [...path, first];
    }
    return [];
  }

  function routeEdges(route) {
    return route.slice(1).map((vertex, index) => key(route[index], vertex));
  }

  function euler(links) {
    const active = vertices.filter(vertex => neighbors(vertex, links).length);
    const odd = active.filter(vertex => neighbors(vertex, links).length % 2);
    if (!active.length) return { odd, reason: '간선을 하나 이상 추가하면 경로를 시연할 수 있음' };
    const start = odd[0] ?? active[0];
    if (search(start, links).size !== active.length) {
      return { odd, reason: '간선이 있는 정점들이 서로 연결되어 있지 않음' };
    }
    if (odd.length !== 0 && odd.length !== 2) {
      return { odd, reason: '홀수 차수 정점이 0개 또는 2개여야 함' };
    }

    const remaining = [...links];
    const stack = [start];
    const route = [];
    while (stack.length) {
      const current = stack.at(-1);
      const [next] = neighbors(current, remaining);
      if (next) {
        remaining.splice(remaining.indexOf(key(current, next)), 1);
        stack.push(next);
      } else {
        route.push(stack.pop());
      }
    }
    return { odd, route: route.reverse(), circuit: odd.length === 0 };
  }

  return { vertices, edges, neighbors, search, components, cycle, routeEdges, euler };
})();

if (typeof module !== 'undefined') module.exports = DiscreteGraph;
