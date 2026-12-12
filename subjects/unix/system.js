'use strict';

// 한 행의 각 칸은 문자열 또는 [내용, 강조 상태]로 표현한다.
function scenario(source) {
  const lines = source.split('\n');
  const steps = [];
  function add(line, message, rows) {
    steps.push({ line, code: lines[line]?.trim(), message, rows });
  }
  return { lines, steps, add };
}

function choice(name, title, options) {
  return `<label>${title}<select name="${name}">${options.map(value => `<option>${value}</option>`).join('')}</select></label>`;
}

function integer(name, title, min, max, value) {
  return `<label>${title}<input type="number" name="${name}" min="${min}" max="${max}" value="${value}" required></label>`;
}

function syncChildren(parent, items, tag, update) {
  while (parent.children.length > items.length) parent.lastElementChild.remove();
  items.forEach((item, i) => {
    if (!parent.children[i]) parent.append(document.createElement(tag));
    update(parent.children[i], item, i);
  });
}

function systemLesson(index, description, title, fields, build, configure = () => {}) {
  const root = document.createElement('section');
  root.hidden = index !== 0;
  root.innerHTML = `
    <p class="array-concept">${description}</p>
    <form class="array-controls sys-inputs" novalidate>${fields}</form>
    <p data-control="error" role="alert" hidden></p>
    <div class="unix-card sys-card">
      <div class="visual-heading"><h3>${title}</h3><button class="reset-button unix-primary" data-control="start" form="sys-${index}">시작</button></div>
      <small>브라우저에서 모의 실행하는 C 코드 예시 · 실제 파일과 프로세스에는 영향 없음</small>
      <div class="sys-layout">
        <ol class="unix-command-steps" aria-label="C 코드 예시"></ol>
        <div class="sys-scroll"><div class="sys-state"></div></div>
      </div>
      <div data-control="feedback" aria-live="polite"><strong data-control="code"></strong><br><strong data-control="description"></strong></div>
      <div class="unix-controls" data-control="controls">
        <button data-control="prev">이전</button><span data-control="step"></span><button data-control="next">다음</button>
        <span data-control="mode"></span><label><input data-control="auto" type="checkbox" checked> 자동 진행</label>
        <div class="step-progress" data-control="progress"></div>
      </div>
    </div>`;
  panel.append(root);
  const form = root.querySelector('form');
  form.id = 'sys-' + index;
  const inputs = [...form.elements].filter(el => el.name);
  const get = id => id === 'lesson' ? root : id === 'form' ? form : root.querySelector('[data-control="' + id + '"]');
  let example;
  function prepare() {
    configure(form.elements);
    const invalid = inputs.find(el => !el.closest('label').hidden && !el.validity.valid);
    get('error').textContent = invalid ? invalid.closest('label').firstChild.textContent + ' · ' +
      (invalid.type === 'number' ? `${invalid.min}~${invalid.max} 사이의 정수를 입력하세요` : '영문자 또는 숫자 1~4자를 입력하세요') : '';
    if (!invalid) example = build(Object.fromEntries(inputs.map(el => [el.name, el.value])));
    return !invalid;
  }
  mountDpPlayback({
    tabId: 'tab-' + index, get,
    validInput: () => inputs.some(el => el.disabled) || prepare(),
    buildSteps() {
      const steps = example.steps.slice(1);
      steps.at(-1).complete = true;
      return steps;
    },
    draw(frame, active) {
      const unlocking = !active && inputs.some(el => el.disabled);
      inputs.forEach(el => el.disabled = active);
      if (unlocking) prepare();

      const current = frame || example.steps[0];
      renderSystem(root, example.lines, current);
    }
  });
}

function renderSystem(root, lines, current) {
  syncChildren(root.querySelector('ol'), lines, 'li', (li, line, i) => {
    li.textContent = line;
    if (current.line === i) li.setAttribute('aria-current', 'step');
    else li.removeAttribute('aria-current');
  });
  syncChildren(root.querySelector('.sys-state'), current.rows, 'div', (row, cells) => {
    syncChildren(row, cells, 'span', (cell, item) => {
      const [value, state = ''] = Array.isArray(item) ? item : [item];
      cell.textContent = value;
      cell.className = state;
    });
  });
}
