'use strict';

const getLogic = id => document.getElementById(`logic-${id}`);
const truth = value => value ? 'True' : 'False';
const implies = (p, q) => !p || q;

function showTruth(cell, value) {
  cell.textContent = truth(value);
  cell.className = value ? 'logic-true' : 'logic-false';
}

function logicCalculation() {
  const p = getLogic('p').checked;
  const q = getLogic('q').checked;
  const negation = { code: '¬p', value: !p };
  const examples = {
    not: [negation],
    and: [{ code: 'p ∧ q', value: p && q }],
    or: [{ code: 'p ∨ q', value: p || q }],
    compound: [negation, { code: '¬p ∨ q', value: !p || q }]
  };
  return { p, q, operations: examples[getLogic('expression').value] };
}

function drawLogic() {
  const { p, q, operations } = logicCalculation();
  const unary = getLogic('expression').value === 'not';
  const columns = [
    { code: 'p', value: p },
    ...(unary ? [] : [{ code: 'q', value: q }]),
    ...operations
  ];
  const headers = getLogic('columns');
  const values = getLogic('values');
  const last = operations[operations.length - 1];

  getLogic('preview').textContent = `${last.code} = ${truth(last.value)}`;
  getLogic('p-label').textContent = `p = ${truth(p)}`;
  getLogic('q-label').textContent = `q = ${truth(q)}`;
  getLogic('q').disabled = unary;

  while (headers.cells.length < columns.length) {
    const heading = document.createElement('th');
    heading.scope = 'col';
    headers.append(heading);
    values.insertCell();
  }
  while (headers.cells.length > columns.length) {
    headers.deleteCell(-1);
    values.deleteCell(-1);
  }
  columns.forEach(({ code, value }, index) => {
    headers.cells[index].textContent = code;
    showTruth(values.cells[index], value);
  });
}

function conditionalValues(p, q) {
  return [implies(p, q), implies(q, p), implies(!p, !q), implies(!q, !p)];
}

const combinations = [[true, true], [true, false], [false, true], [false, false]];
const conditionalRows = combinations.map(([p, q]) => {
  const row = getLogic('conditional-rows').insertRow();
  row.insertCell();
  [p, q].forEach(value => { row.insertCell().textContent = truth(value); });
  conditionalValues(p, q).forEach(value => showTruth(row.insertCell(), value));
  return row;
});

function drawConditional() {
  const p = getLogic('conditional-p').checked;
  const q = getLogic('conditional-q').checked;
  getLogic('conditional-p-label').textContent = `p = ${truth(p)}`;
  getLogic('conditional-q-label').textContent = `q = ${truth(q)}`;

  const cells = getLogic('conditional-values').cells;
  conditionalValues(p, q).forEach((value, index) => showTruth(cells[index], value));
  conditionalRows.forEach((row, index) => {
    const [rowP, rowQ] = combinations[index];
    const current = p === rowP && q === rowQ;
    row.classList.toggle('logic-current-row', current);
    row.cells[0].textContent = current ? '현재' : '—';
  });

  const reason = !p ? '전제 p가 거짓' : q ? 'p와 q가 모두 참' : 'p가 참이고 q가 거짓';
  getLogic('conditional-status').textContent = `${reason}이므로 p → q = ${truth(implies(p, q))}`;
}

const equivalenceExamples = {
  implication: {
    intermediate: ['¬p'],
    results: ['p → q', '¬p ∨ q'],
    evaluate(p, q) {
      const notP = !p;
      return [notP, implies(p, q), notP || q];
    }
  },
  'de-morgan': {
    intermediate: ['p ∧ q', '¬p', '¬q'],
    results: ['¬(p ∧ q)', '¬p ∨ ¬q'],
    evaluate(p, q) {
      const both = p && q;
      const notP = !p;
      const notQ = !q;
      return [both, notP, notQ, !both, notP || notQ];
    }
  },
  converse: {
    intermediate: [],
    results: ['p → q', 'q → p'],
    evaluate(p, q) {
      return [implies(p, q), implies(q, p)];
    }
  }
};

function drawEquivalence() {
  const example = equivalenceExamples[getLogic('equivalence-example').value];
  const headings = getLogic('equivalence-columns');
  const body = getLogic('equivalence-rows');
  headings.replaceChildren();
  body.replaceChildren();
  ['p', 'q', ...example.intermediate, ...example.results, '비교'].forEach(code => {
    const heading = document.createElement('th');
    heading.scope = 'col';
    heading.textContent = code;
    headings.append(heading);
  });
  let counterexamples = 0;
  combinations.forEach(([p, q]) => {
    const values = example.evaluate(p, q);
    const [left, right] = values.slice(-2);
    const different = left !== right;
    const row = body.insertRow();
    [p, q, ...values].forEach(value => showTruth(row.insertCell(), value));
    row.insertCell().textContent = different ? '반례' : '일치';
    row.classList.toggle('logic-counterexample', different);
    counterexamples += Number(different);
  });
  body.closest('table').classList.toggle('logic-equivalent', counterexamples === 0);
  getLogic('equivalence-status').textContent = counterexamples
    ? `${counterexamples}개 조합에서 두 식의 결과가 다르므로 동치 아님 (${example.results.join(' / ')})`
    : `${combinations.length}개 조합에서 두 식의 결과가 같으므로 논리적 동치 (${example.results.join(' ≡ ')})`;
}

panel.addEventListener('lesson-tab-change', event => {
  const operations = event.detail === 'tab-0';
  const conditional = event.detail === 'tab-1';
  const equivalence = event.detail === 'tab-2';
  getLogic('pending').hidden = operations || conditional || equivalence;
  getLogic('lesson').hidden = !operations;
  getLogic('conditional').hidden = !conditional;
  getLogic('equivalence').hidden = !equivalence;
});

getLogic('inputs').addEventListener('change', drawLogic);
getLogic('conditional-inputs').addEventListener('change', drawConditional);
getLogic('equivalence-example').addEventListener('change', drawEquivalence);
drawLogic();
drawConditional();
drawEquivalence();
