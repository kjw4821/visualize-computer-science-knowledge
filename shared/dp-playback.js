'use strict';

function mountDpPlayback({ get, tabId, validInput, draw, buildSteps }) {
  const form = get('form');
  const automatic = get('auto');
  const player = new StepPlayer(1000);
  let steps = [];
  let cursor = 0;

  function render() {
    const frame = steps[cursor];
    const active = Boolean(frame && !frame.complete);
    const valid = validInput();
    draw(frame, active);
    get('start').disabled = !valid;
    get('start').textContent = active ? '↺ 초기화' : frame ? '다시 시작' : '시작';
    get('error').hidden = valid;
    get('feedback').hidden = get('controls').hidden = !frame;
    get('code').textContent = frame?.code ?? '';
    get('description').textContent = frame?.message ?? '';
    get('step').textContent = frame ? `${cursor + 1} / ${steps.length}` : '';
    get('prev').disabled = cursor === 0;
    get('next').disabled = !active;
    get('mode').textContent = active ? (automatic.checked ? '자동 진행' : '수동 진행') : '완료';

    const fill = document.createElement('span');
    fill.className = 'step-progress-fill';
    if (frame?.complete) fill.classList.add('complete');
    else if (active && automatic.checked) fill.classList.add('running');
    else if (active) {
      fill.classList.add('manual');
      fill.style.transform = `scaleX(${(cursor + 1) / steps.length})`;
    }
    fill.style.animationDuration = `${player.interval}ms`;
    get('progress').replaceChildren(fill);
  }

  function play() {
    player.stop();
    if (automatic.checked && cursor < steps.length - 1) {
      player.play(() => {
        cursor += 1;
        render();
        return cursor < steps.length - 1;
      });
    }
  }

  function clear() {
    player.stop();
    steps = [];
    cursor = 0;
    render();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!validInput()) return;
    if (steps[cursor] && !steps[cursor].complete) {
      form.reset();
      clear();
      return;
    }
    steps = buildSteps();
    cursor = 0;
    render();
    play();
  });

  form.addEventListener('input', clear);
  automatic.addEventListener('change', () => { render(); play(); });
  for (const [id, offset] of [['prev', -1], ['next', 1]]) {
    get(id).addEventListener('click', () => {
      const next = cursor + offset;
      if (next < 0 || next >= steps.length) return;
      cursor = next;
      render();
      play();
    });
  }

  panel.addEventListener('lesson-tab-change', event => {
    const selected = event.detail === tabId;
    get('lesson').hidden = !selected;
    if (!selected && steps[cursor] && !steps[cursor].complete) clear();
  });

  render();
}
