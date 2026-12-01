'use strict';

(() => {
  const get = id => document.getElementById(`knapsack-${id}`);
  const capacity = get('capacity');
  const count = get('count');
  const rows = [...get('items').children];
  const inputs = rows.map(row => [...row.querySelectorAll('input')]);
  const table = get('table');
  let tableRows = [];

  const activeInputs = () => inputs.slice(0, Number(count.value));
  const validNumber = input => Number.isInteger(input.valueAsNumber)
    && input.valueAsNumber >= Number(input.min) && input.valueAsNumber <= Number(input.max);
  const validInput = () => [capacity, ...activeInputs().flat()].every(validNumber);

  function makeHeader(label, scope) {
    const header = document.createElement('th');
    header.scope = scope;
    header.textContent = label;
    return header;
  }

  function setupTable(itemCount, width) {
    const header = document.createElement('tr');
    header.append(makeHeader('물건 / 용량', 'col'));
    for (let column = 0; column < width; column += 1) header.append(makeHeader(column, 'col'));
    table.tHead.replaceChildren(header);
    tableRows = Array.from({ length: itemCount + 1 }, (_, index) => {
      const row = document.createElement('tr');
      row.append(makeHeader(index === 0 ? '물건 없음' : `물건 ${index}`, 'row'));
      for (let column = 0; column < width; column += 1) row.insertCell();
      return row;
    });
    table.tBodies[0].replaceChildren(...tableRows);
  }

  function draw(frame, active) {
    const itemCount = Number(count.value);
    const width = validNumber(capacity) ? capacity.valueAsNumber + 1 : 0;
    if (tableRows.length !== itemCount + 1 || tableRows[0].cells.length !== width + 1) {
      setupTable(itemCount, width);
    }
    rows.forEach((row, index) => {
      row.hidden = index >= itemCount;
      inputs[index].forEach(input => { input.disabled = active || row.hidden; });
    });
    capacity.disabled = count.disabled = active;
    tableRows.forEach((row, index) => {
      for (let column = 0; column < width; column += 1) {
        const cell = row.cells[column + 1];
        const matches = ([i, w]) => i === index && w === column;
        cell.textContent = frame?.table[index][column] ?? '—';
        cell.classList.toggle('reference', frame?.references.some(matches) ?? false);
        cell.classList.toggle('chosen-path', frame?.path.some(matches) ?? false);
        cell.classList.toggle('current', Boolean(frame && matches(frame.current)));
      }
    });
    get('candidates').hidden = !frame?.candidates;
    if (frame?.candidates) {
      const { skip, take } = frame.candidates;
      get('candidates').textContent = `건너뛰기 ${skip} · 넣기 ${take ?? '용량 초과'}`;
    }
    const selected = frame?.selected ?? [];
    const totalWeight = selected.reduce((sum, item) => sum + inputs[item - 1][0].valueAsNumber, 0);
    get('selection').hidden = !frame?.path.length;
    get('selection').textContent = `선택 물건 ${selected.join(', ') || '없음'} · 총 무게 ${totalWeight}`;
    get('result').hidden = !frame?.complete;
    get('result').textContent = `최대 가치 ${frame?.optimum ?? ''}`;
  }

  mountDpPlayback({
    get, tabId: 'tab-2', validInput, draw,
    buildSteps: () => knapsackSteps(activeInputs().map(([weight, value]) =>
      ({ weight: weight.valueAsNumber, value: value.valueAsNumber })), capacity.valueAsNumber)
  });
})();
