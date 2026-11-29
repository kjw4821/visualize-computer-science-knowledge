'use strict';

const TspPractice = (() => {
  const cities = ['A', 'B', 'C', 'D', 'E'];
  const distances = [
    [0, 4, 7, 8, 3],
    [4, 0, 3, 7, 6],
    [7, 3, 0, 4, 7],
    [8, 7, 4, 0, 5],
    [3, 6, 7, 5, 0]
  ];

  function legs(order) {
    if (order.length !== cities.length || order[0] !== 0 ||
        new Set(order).size !== cities.length || order.some(city => !cities[city])) {
      throw new RangeError('A에서 출발해 모든 도시를 한 번씩 방문해야 함');
    }
    return order.map((from, i) => {
      const to = order[(i + 1) % order.length];
      return { from, to, distance: distances[from][to] };
    });
  }

  function cost(order) {
    return legs(order).reduce((total, leg) => total + leg.distance, 0);
  }

  function label(order) {
    return [...order, order[0]].map(city => cities[city]).join(' → ');
  }

  function* tours(order, remaining) {
    if (!remaining.length) {
      if (order[1] < order.at(-1)) yield order;
      return;
    }
    for (const next of remaining) {
      yield* tours([...order, next], remaining.filter(city => city !== next));
    }
  }

  function steps() {
    let best;
    const frames = Array.from(tours([0], [1, 2, 3, 4]), (order, index) => {
      const total = cost(order);
      const improved = !best || total < best.total;
      if (improved) best = { order, total };
      return {
        order, total, best, checked: index + 1,
        code: 'best = min(best, tourCost)',
        message: `${label(order)} · 총거리 ${total} · ${improved ? '현재 최솟값 갱신' : '현재 최솟값 유지'}`
      };
    });
    frames.push({
      ...frames.at(-1), order: best.order, total: best.total, complete: true,
      code: 'return best',
      message: `순회 ${frames.length}개 비교 완료 · 최단 순회 ${label(best.order)} · 총거리 ${best.total}`
    });
    return frames;
  }

  return { cities, distances, legs, cost, label, steps };
})();

if (typeof module !== 'undefined') module.exports = TspPractice;
