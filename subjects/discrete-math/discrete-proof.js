'use strict';

(() => {
  const byId = id => document.getElementById(id);
  const index = id => byId(id).selectedIndex;
  const options = (id, labels) => byId(id).replaceChildren(...labels.map(label => new Option(label)));
  const intros = {
    'tab-0': '술어 P(x)는 x에 값을 넣으면 참과 거짓이 정해지는 문장입니다. ∀는 모든 원소가, ∃는 적어도 한 원소가 조건을 만족한다는 뜻입니다. 테두리로 판정 근거를 확인하세요',
    'tab-1': '직접 증명은 p를 가정해 q를 이끌어 냅니다. 대우 증명은 p → q와 동치인 ¬q → ¬p를 증명합니다. 아래에서 k는 정수입니다',
    'tab-2': '모든 원소에 대한 주장은 조건을 어기는 원소 하나로 반박할 수 있습니다. ¬(∀x P(x)) ≡ ∃x ¬P(x)'
  };
  function showTab(id) {
    byId('intro').textContent = intros[id];
    byId('quantifiers').hidden = id !== 'tab-0';
    byId('examples').hidden = id !== 'tab-2';
  }
  panel.addEventListener('lesson-tab-change', event => showTab(event.detail));
  showTab('tab-0');

  function tile(text, result, selected) {
    const item = document.createElement('div');
    item.textContent = text + '\n' + (result ? 'True' : 'False');
    item.className = (result ? 'yes' : 'no') + (selected ? ' selected' : '');
    return item;
  }

  const domains = [[1,2,3,4,5], [2,4,6,8,10], [1,3,5,7,9]];
  const predicates = [
    ['x는 짝수이다', x => x % 2 === 0, '짝수이다', '홀수이다'],
    ['x > 3', x => x > 3, '3보다 크다', '3 이하이다'],
    ['x² ≥ x', x => x * x >= x, '제곱해도 작아지지 않는다', '제곱하면 작아진다']
  ];
  options('domain', domains.map(values => '{' + values.join(', ') + '}'));
  options('predicate', predicates.map(p => p[0]));
  function evaluate() {
    const domain = domains[index('domain')];
    const [, test, positive, negative] = predicates[index('predicate')];
    const all = index('quantifier') === 0;
    const values = domain.map(test);
    const every = values.every(Boolean);
    const some = values.some(Boolean);
    byId('values').replaceChildren(...domain.map((x, i) =>
      tile('x = ' + x, values[i], all ? every || !values[i] : !some || values[i])));
    byId('results').replaceChildren(tile('∀x ∈ D, P(x)', every, all), tile('∃x ∈ D, P(x)', some, !all));
    const prefix = ['모든 원소는 ', '적어도 한 원소는 '];
    const formula = all ? '¬(∀x ∈ D, P(x)) ≡ ∃x ∈ D, ¬P(x)' : '¬(∃x ∈ D, P(x)) ≡ ∀x ∈ D, ¬P(x)';
    byId('negation').textContent = prefix[all ? 0 : 1] + positive + '\n부정하면 ' +
      prefix[all ? 1 : 0] + negative + '\n' + formula;
  }
  byId('quantifiers').addEventListener('change', evaluate);
  byId('q-reset').onclick = () => {
    for (const id of ['domain', 'predicate', 'quantifier']) byId(id).selectedIndex = 0;
    evaluate();
  };
  evaluate();

  const claims = ['n이 짝수이면 n²도 짝수이다', 'n이 홀수이면 n²도 홀수이다'];
  const converses = ['n²이 홀수이면 n도 홀수이다', 'n²이 짝수이면 n도 짝수이다'];
  const derivations = [
    ['n = 2k', 'n² = (2k)²', 'n² = 4k²', 'n² = 2(2k²)', 'n²은 짝수'],
    ['n = 2k + 1', 'n² = (2k + 1)²', 'n² = 4k² + 4k + 1', 'n² = 2(2k² + 2k) + 1', 'n²은 홀수']
  ];
  function setClaims() {
    options('claim', index('method') ? [...converses].reverse() : claims);
  }
  setClaims();
  byId('method').addEventListener('input', setClaims);
  byId('proof-form').addEventListener('reset', () => {
    byId('method').selectedIndex = 0;
    setClaims();
  });
  const parity = () => index('method') ? 1 - index('claim') : index('claim');
  const rows = Array.from({length: 6}, () => document.createElement('div'));
  byId('chain').append(...rows);
  mountDpPlayback({
    get: id => byId('proof-' + id),
    tabId: 'tab-1',
    validInput: () => true,
    buildSteps() {
      const odd = parity();
      const indirect = index('method');
      const formulas = [...derivations[odd]];
      if (indirect) formulas.push(converses[odd]);
      const messages = [
        odd ? '홀수를 2k + 1로 표현' : '짝수를 2k로 표현',
        '양변을 제곱', '제곱식 전개',
        odd ? '2의 배수와 1의 합으로 정리' : '2의 배수로 정리',
        indirect ? '대우가 참임을 확인' : '직접 증명 완료',
        '대우와 원래 명제는 동치이므로 원래 명제도 참'
      ];
      return formulas.map((code, i) => ({code, message: messages[i], i, complete: i === formulas.length - 1}));
    },
    draw(frame, active) {
      byId('method').disabled = byId('claim').disabled = active;
      const odd = parity();
      byId('target').textContent = index('method')
        ? '원래 명제  ' + converses[odd] + '\n대우  ' + claims[odd] : claims[odd];
      rows.forEach((row, i) => {
        row.hidden = !frame || i > frame.i;
        row.textContent = derivations[odd][i] ?? converses[odd];
        row.className = frame?.i === i ? (frame.complete ? 'yes selected' : 'selected') : '';
      });
    }
  });

  const examples = [
    ['모든 소수는 홀수이다', [2,3,5,7,11,13,17,19], n => n % 2 !== 0, n => n + '은(는) 소수이며 ' + (n === 2 ? '짝수' : '홀수')],
    ['모든 자연수는 홀수이다', [1,2,3,4,5,6,7,8], n => n % 2 !== 0, n => n + (n % 2 ? ' = 2 × ' + (n-1)/2 + ' + 1' : ' = 2 × ' + n/2)],
    ['모든 양의 정수에 대해 n² > n', [1,2,3,4,5,6,7,8], n => n*n > n, n => n + '² = ' + n*n + (n === 1 ? ' (같음)' : ' > ' + n)],
    ['모든 정수에 대해 n² ≥ 0', [-3,-2,-1,0,1,2,3,4], n => n*n >= 0, n => '(' + n + ')² = ' + n*n + ' ≥ 0']
  ];
  options('example', examples.map(e => e[0]));
  function resetCandidates() {
    const [, numbers, test, explain] = examples[index('example')];
    const verdict = byId('verdict');
    verdict.textContent = '숫자를 선택해 조건을 만족하는지 확인하세요';
    const checked = new Set();
    const failures = new Set();
    byId('candidates').replaceChildren(...numbers.map(n => {
      const button = document.createElement('button');
      button.textContent = n;
      button.onclick = () => {
        checked.add(n);
        const pass = test(n);
        if (!pass) failures.add(n);
        button.className = pass ? 'yes' : 'no selected';
        button.textContent = n + (pass ? '\n참' : '\n반례');
        verdict.textContent = explain(n) + (pass ? ' → 반례 아님' : ' → 반례 발견');
        if (failures.size) verdict.textContent += '\n반례 {' + [...failures].join(', ') + '}가 있으므로 전체 명제는 거짓';
        else if (checked.size === numbers.length) verdict.textContent += '\n유한한 사례만으로 모든 정수에 대한 명제를 증명할 수 없습니다. 일반적으로 n이 음수여도 같은 부호끼리 곱하면 양수이고, 0² = 0이므로 항상 n² ≥ 0입니다';
      };
      return button;
    }));
  }
  byId('example').onchange = resetCandidates;
  byId('e-reset').onclick = () => {
    byId('example').selectedIndex = 0;
    resetCandidates();
  };
  resetCandidates();
})();
