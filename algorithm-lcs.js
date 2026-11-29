'use strict';

(() => {
  const get = id => document.getElementById(`lcs-${id}`);
  const fields = [get('first'), get('second')];
  const table = get('table');
  let letters = [];
  let rows = [];

  function header(label, scope) {
    const cell = document.createElement('th');
    cell.scope = scope;
    cell.textContent = label;
    return cell;
  }

  function buildTable(first, second) {
    const top = document.createElement('tr');
    top.append(header('첫째 / 둘째', 'col'), header('∅', 'col'),
      ...second.map(letter => header(letter, 'col')));
    table.tHead.replaceChildren(top);
    rows = ['∅', ...first].map(letter => {
      const row = document.createElement('tr');
      row.append(header(letter, 'row'));
      for (let j = 0; j <= second.length; j += 1) row.insertCell();
      return row;
    });
    table.tBodies[0].replaceChildren(...rows);
  }

  function draw(frame, active) {
    const nextLetters = fields.map(input => input.value);
    fields.forEach(input => { input.disabled = active; });
    if (nextLetters.some((value, index) => value !== letters[index])) {
      letters = nextLetters;
      buildTable(...letters.map(value => Array.from(value).slice(0, 8)));
    }

    const [currentRow, currentColumn] = frame?.current ?? [0, 0];
    const comparing = Boolean(frame && !frame.complete && currentRow && currentColumn);
    Array.from(table.tHead.rows[0].cells).forEach((cell, index) => {
      cell.classList.toggle('letter-current', comparing && index === currentColumn + 1);
    });
    rows.forEach((row, i) => {
      row.cells[0].classList.toggle('letter-current', comparing && i === currentRow);
      Array.from(row.cells).slice(1).forEach((cell, j) => {
        const matches = ([r, c]) => r === i && c === j;
        cell.textContent = frame?.table[i][j] ?? '—';
        cell.classList.toggle('current', Boolean(frame && matches(frame.current)));
        cell.classList.toggle('reference', frame?.references.some(matches) ?? false);
        cell.classList.toggle('chosen-path', frame?.path.some(matches) ?? false);
      });
    });

    const tracing = Boolean(frame?.path.length);
    const sequence = tracing ? frame.sequence : frame?.currentSequence ?? '';
    get('sequence').hidden = !frame;
    get('sequence-label').textContent = tracing
      ? '복원한 수열'
      : `현재 칸 (${currentRow}, ${currentColumn})의 최장 공통 부분 수열`;
    get('sequence-empty').hidden = Boolean(sequence);
    const blocks = get('sequence-blocks');
    const characters = Array.from(sequence);
    while (blocks.children.length > characters.length) blocks.lastElementChild.remove();
    characters.forEach((character, index) => {
      const block = blocks.children[index] ?? blocks.appendChild(document.createElement('li'));
      block.textContent = character;
    });
    get('result').hidden = !frame?.complete;
    get('result').textContent = `최장 길이 ${frame?.length ?? ''}`;
  }

  mountDpPlayback({
    get, tabId: 'tab-3',
    validInput: () => fields.every(input => Array.from(input.value).length <= 8),
    draw,
    buildSteps: () => lcsSteps(fields[0].value, fields[1].value)
  });
})();
