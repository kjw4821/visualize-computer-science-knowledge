'use strict';

const CliqueReduction = (() => {
  const clauses = [[1, 2, 3], [-1, 2, -3], [1, -2, -3]];
  const variables = ['x', 'y', 'z'];
  const label = literal => `${literal < 0 ? '¬' : ''}${variables[Math.abs(literal) - 1]}`;
  const vertices = clauses.flatMap((clause, group) => clause.map(literal => ({ group, literal })));
  const pairs = vertices.flatMap((_, i) => vertices.slice(i + 1).map((_, offset) => [i, i + offset + 1]));
  const compatible = ([i, j]) => {
    const a = vertices[i];
    const b = vertices[j];
    return a.group !== b.group && a.literal !== -b.literal;
  };
  const edges = pairs.filter(compatible);

  function steps() {
    const frames = [];
    function add(code, message, state) {
      frames.push({ code, message, count: vertices.length, edges: [], ...state });
    }
    clauses.forEach((clause, group) => {
      const first = group * clause.length;
      add('addVertex(clause, literal)', `절 ${group + 1}의 각 리터럴을 정점으로 생성`, {
        count: first + clause.length,
        focus: clause.map((_, index) => first + index)
      });
    });
    add('if (a.clause === b.clause) skip', '같은 절의 정점 사이에는 간선을 추가하지 않음', { focus: [0, 1] });
    add('if (a.literal === -b.literal) skip', '절 1의 x와 절 2의 ¬x는 모순되므로 연결하지 않음', {
      focus: [0, 3], missing: [[0, 3]]
    });
    let connected = [];
    for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) {
      const added = edges.filter(([i, j]) => vertices[i].group === a && vertices[j].group === b);
      connected = [...connected, ...added];
      add('addEdge(a, b)', `절 ${a + 1}과 절 ${b + 1} 사이에서 서로 모순되지 않는 정점 쌍 ${added.length}개 연결`, {
        edges: connected, added
      });
    }
    add('return { graph, k: clauses.length }', '환원 완료 · 각 절에서 하나씩 골라 크기 3인 클릭 후보를 확인', { edges, complete: true });
    return frames;
  }

  function verify(selected) {
    if (selected.length !== clauses.length || selected.some((id, group) => vertices[id]?.group !== group)) {
      return null;
    }
    const checked = selected.flatMap((i, position) => selected.slice(position + 1).map(j => [i, j]));
    const missing = checked.filter(pair => !compatible(pair));
    const assignment = missing.length ? null : variables.map((_, index) => {
      const literal = selected.map(id => vertices[id].literal).find(value => Math.abs(value) === index + 1);
      return literal === undefined || literal > 0;
    });
    return { missing, connected: checked.filter(compatible), assignment };
  }

  return { clauses, vertices, variables, label, edges, steps, verify };
})();

if (typeof module !== 'undefined') module.exports = CliqueReduction;
