'use strict';

(() => {
  const get = id => document.getElementById(`pn-${id}`);
  const { edgeKey, reachabilitySteps, verificationSteps } = ComplexityPractice;
  const method = get('method');
  const choices = [...get('candidate').querySelectorAll('select')];
  const nodes = [...get('graph').querySelectorAll('[data-vertex]')];
  const lines = [...get('graph').querySelectorAll('[data-edge]')];

  function draw(frame, active) {
    const verifying = method.value === 'verify';
    get('candidate').hidden = !verifying;
    method.disabled = active;
    choices.forEach(choice => { choice.disabled = active || !verifying; });
    get('title').textContent = verifying ? '해밀턴 경로 후보 검증' : 'BFS로 A에서 E까지 도달 판정';
    get('hint').textContent = verifying
      ? '방문 순서를 지정하면 중복 정점과 연속한 두 정점 사이의 간선을 검사'
      : 'A에서 시작해 가까운 정점부터 탐색하며 E에 도달할 수 있는지 판정';

    const path = frame?.path ?? [];
    const visited = frame?.visited ?? path;
    const pathEdges = new Set(path.slice(1).map((vertex, index) => edgeKey(path[index], vertex)));
    for (const node of nodes) {
      node.classList.toggle('visited', visited.includes(node.dataset.vertex));
      node.classList.toggle('current', frame?.current === node.dataset.vertex);
    }
    for (const line of lines) {
      line.classList.toggle('visited', pathEdges.has(line.dataset.edge));
      line.classList.toggle('current', frame?.edge === line.dataset.edge);
    }
  }

  mountDpPlayback({
    get, tabId: 'tab-p-np', validInput: () => true, draw,
    buildSteps: () => method.value === 'verify'
      ? verificationSteps(choices.map(choice => choice.value))
      : reachabilitySteps()
  });
})();

