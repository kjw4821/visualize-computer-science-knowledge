'use strict';

const actors = ['A', 'B'];
const actorField = choice('actor', '프로세스', actors);
const heading = (...labels) => labels.map(label => [label, 'head']);
function wordField(name, label, value, max = 4) {
  return `<label>${label}<input name="${name}" value="${value}" maxlength="${max}" pattern="[a-zA-Z0-9]{1,${max}}" title="영문자 또는 숫자 1~${max}자" required></label>`;
}

// 직접 조작하는 실습도 재생형 수업과 같은 코드·상태 렌더러를 사용한다.
function interactive(index, description, title, fields, actions, setup) {
  const root = document.createElement('section');
  root.hidden = index !== 0;
  root.innerHTML = `
    <p class="array-concept">${description}</p>
    <form class="array-controls sys-inputs">${fields}</form>
    <div class="unix-card sys-card">
      <div class="visual-heading"><h3>${title}</h3><button class="reset-button">↺ 초기화</button></div>
      <small>브라우저 모의 실습 · 주요 호출만 표시하며 실제 운영체제에 접근하지 않음</small>
      <div class="sys-layout">
        <ol class="unix-command-steps" aria-label="실행 코드"></ol>
        <div class="sys-scroll"><div class="sys-state"></div></div>
      </div>
      <div data-control="feedback" aria-live="polite"><strong data-control="code"></strong><strong data-control="description"></strong></div>
      <div class="unix-controls actions"></div>
    </div>`;
  panel.append(root);
  const form = root.querySelector('form');
  const buttons = {};
  const values = () => Object.fromEntries(new FormData(form));
  const show = (code, line, rows, message) => {
    const lines = code.split('\n');
    renderSystem(root, lines, {line, rows});
    root.querySelector('[data-control=code]').textContent = lines[line] || '';
    root.querySelector('[data-control=description]').textContent = message;
  };
  const controls = root.querySelector('.actions');
  for (const [id,label] of Object.entries(actions)) {
    const button = document.createElement('button');
    button.textContent = label;
    if (!controls.children.length) button.className = 'unix-primary';
    controls.append(button);
    buttons[id] = button;
    button.onclick = () => controller.act(id, values());
  }
  form.onsubmit = event => event.preventDefault();
  const controller = setup({show, buttons, form, controls, values});
  root.querySelector('.reset-button').onclick = () => {
    form.reset();
    controller.reset();
  };
  panel.addEventListener('lesson-tab-change', event => {
    root.hidden = event.detail !== 'tab-' + index;
    if (root.hidden) controller.leave?.();
  });
  controller.reset();
}
