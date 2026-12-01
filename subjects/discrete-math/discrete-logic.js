'use strict';

const getLogic = id => document.getElementById(`logic-${id}`);
const truth = value => value ? 'True' : 'False';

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
    const cell = values.cells[index];
    cell.textContent = truth(value);
    cell.className = value ? 'logic-true' : 'logic-false';
  });
}

panel.addEventListener('lesson-tab-change', event => {
  const selected = event.detail === 'tab-0';
  getLogic('pending').hidden = selected;
  getLogic('lesson').hidden = !selected;
});

getLogic('inputs').addEventListener('change', drawLogic);
drawLogic();
