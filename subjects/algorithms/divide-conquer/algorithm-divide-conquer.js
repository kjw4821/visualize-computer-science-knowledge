'use strict';

function maximumSteps(values) {
  const steps = [];
  const calls = [];

  function record(active, message) {
    steps.push({ active, message, calls: calls.map(call => ({ ...call })) });
  }

  function solve(start, end, parent) {
    const id = calls.length;
    const call = { id, parent, start, end, result: null };
    const range = `[${values.slice(start, end).join(', ')}]`;
    calls.push(call);
    record(id, `${range} 구간의 최댓값 탐색`);

    if (end - start === 1) {
      call.result = values[start];
      record(id, `원소 1개 · ${call.result} 반환`);
      return call.result;
    }

    const middle = start + Math.floor((end - start) / 2);
    record(id, `${range}을 길이 ${middle - start}, ${end - middle}인 두 구간으로 분할`);
    const left = solve(start, middle, id);
    const right = solve(middle, end, id);
    call.result = Math.max(left, right);
    record(id, `max(${left}, ${right}) = ${call.result}${parent === null ? ' · 전체 배열의 최댓값' : ' · 부모 호출로 반환'}`);
    return call.result;
  }

  solve(0, values.length, null);
  return steps;
}

function mergeTreeSteps(values, sort) {
  const calls = [];
  const stack = [];
  const steps = [];
  const format = array => `[${array.join(', ')}]`;
  sort(values, event => {
    let call = stack.at(-1);
    let message;
    let merge;
    switch (event.phase) {
      case 'enter':
        call = { id: calls.length, parent: call?.id ?? null, start: event.start, end: event.end, result: null };
        calls.push(call);
        stack.push(call);
        message = `${format(values.slice(call.start, call.end))} 구간 정렬 시작`;
        break;
      case 'split':
        message = `${format(values.slice(call.start, event.middle))} / ${format(values.slice(event.middle, call.end))}로 분할`;
        break;
      case 'compare':
      case 'copy':
        merge = event;
        message = event.phase === 'compare'
          ? `${event.active.map(id => values[id]).join('와 ')} 비교`
          : `반환 배열에 ${event.item.value} 추가`;
        break;
      case 'return':
        call.result = event.result.map(item => item.value);
        stack.pop();
        message = `${call.end - call.start === 1 ? '원소 1개' : '병합 완료'} · ${format(call.result)} 반환`;
        break;
    }
    steps.push({ active: call.id, message, merge, calls: calls.map(node => ({ ...node })) });
  });
  return steps;
}

function divideCells(values, highlighted = []) {
  const cells = document.createElement('div');
  cells.className = 'divide-cells';
  for (const value of values) {
    const cell = document.createElement('strong');
    cell.textContent = value;
    if (highlighted.includes(cells.childElementCount)) cell.classList.add('is-highlighted');
    cells.append(cell);
  }
  return cells;
}

function mountDividePractice() {
  const form = document.querySelector('#divide-form');
  const input = document.querySelector('#divide-input');
  const tree = document.querySelector('#divide-tree');
  const title = document.querySelector('#divide-title');
  const description = document.querySelector('#divide-description');
  const status = document.querySelector('#divide-status');
  const progress = document.querySelector('#divide-progress');
  const progressFill = document.querySelector('#divide-progress-fill');
  const previous = document.querySelector('#divide-prev');
  const next = document.querySelector('#divide-next');
  const auto = document.querySelector('#divide-auto');
  const mode = document.querySelector('#divide-mode');
  const startButton = document.querySelector('#divide-start');
  const controls = document.querySelector('#divide-controls');
  const player = new StepPlayer(1000);
  let values;
  let steps;
  let index;
  let merging = false;
  let visibleCalls = new Set();
  let renderedIndex = -1;
  const flights = new Set();

  function clearFlights() {
    for (const flight of flights) flight.remove();
    flights.clear();
  }

  function moveCell(source, target) {
    if (!source || !target) return;
    const from = source.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const flight = source.cloneNode(true);
    flight.className = 'divide-flight';
    flight.setAttribute('aria-hidden', 'true');
    Object.assign(flight.style, {
      left: `${from.left}px`, top: `${from.top}px`,
      width: `${from.width}px`, height: `${from.height}px`
    });
    document.body.append(flight);
    flights.add(flight);
    const options = { duration: 420, easing: 'ease-in-out' };
    const movement = flight.animate([
      { transform: 'translate(0, 0)' },
      { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px)` }
    ], options);
    target.animate([{ opacity: 0 }, { opacity: 0, offset: 0.9 }, { opacity: 1 }], options);
    movement.onfinish = () => {
      flight.remove();
      flights.delete(flight);
    };
  }

  function renderCall(call, step) {
    const item = document.createElement('li');
    const label = document.createElement('div');
    label.className = 'divide-node';
    label.dataset.call = call.id;
    label.append(divideCells(values.slice(call.start, call.end)));
    const state = document.createElement('small');
    if (call.result !== null) {
      label.classList.add('is-complete');
      state.textContent = Array.isArray(call.result) ? '반환 배열' : '반환값';
    } else {
      state.textContent = call.id === step.active ? '처리 중' : '결과 대기';
    }
    label.append(state);
    if (Array.isArray(call.result)) {
      const source = step.merge && call.parent === step.active
        ? [step.merge.left, step.merge.right].find(items => items.length === call.end - call.start &&
          items.every(entry => entry.id >= call.start && entry.id < call.end))
        : null;
      const selected = source?.flatMap((entry, position) => step.merge.active.includes(entry.id) ? [position] : []);
      label.append(divideCells(call.result, selected));
    } else if (call.result !== null) {
      label.append(divideCells([call.result]));
    }
    if (step.merge && call.id === step.active) {
      const caption = document.createElement('small');
      caption.textContent = '반환 배열';
      const { phase, buffer } = step.merge;
      const slots = Array.from({ length: call.end - call.start }, (_, position) => buffer[position]?.value ?? '–');
      label.append(caption, divideCells(slots, phase === 'copy' ? [buffer.length - 1] : []));
    }
    if (call.id === step.active) label.setAttribute('aria-current', 'step');
    if (call.parent !== null) {
      const arrow = document.createElement('span');
      arrow.className = 'divide-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      item.append(arrow);
      if (!visibleCalls.has(call.id)) item.classList.add('is-entering');
    }
    item.append(label);
    const children = step.calls.filter(child => child.parent === call.id);
    if (children.length) {
      const branch = document.createElement('ul');
      branch.append(...children.map(child => renderCall(child, step)));
      item.append(branch);
    }
    return item;
  }

  function render() {
    const step = steps[index];
    clearFlights();
    const root = document.createElement('ul');
    root.append(renderCall(step.calls[0], step));
    tree.replaceChildren(root);
    if (index === renderedIndex + 1 && index > 0 &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      animateTransfer(step);
    }
    renderedIndex = index;
    visibleCalls = new Set(step.calls.map(call => call.id));
    status.textContent = step.message;
    const complete = index === steps.length - 1;
    progress.textContent = `${index + 1} / ${steps.length} 단계`;
    progressFill.classList.remove('running');
    progressFill.style.transform = `scaleX(${index / (steps.length - 1)})`;
    if (auto.checked && !complete) {
      void progressFill.offsetWidth;
      progressFill.classList.add('running');
    }
    previous.disabled = index === 0;
    next.disabled = complete;
    mode.textContent = complete ? '완료' : auto.checked ? '자동 진행' : '수동 진행';
  }

  function animateTransfer(step) {
    const call = step.calls[step.active];
    const cells = (id, row) => tree.querySelector(`[data-call="${id}"]`).querySelectorAll('.divide-cells')[row]?.children;

    if (!visibleCalls.has(call.id) && call.parent !== null) {
      const parent = step.calls[call.parent];
      const source = cells(parent.id, 0);
      const target = cells(call.id, 0);
      Array.from(target).forEach((cell, offset) => moveCell(source[call.start - parent.start + offset], cell));
      return;
    }

    const children = step.calls.filter(child => child.parent === call.id);
    if (step.merge?.phase === 'copy') {
      const { item, buffer, left, right } = step.merge;
      const side = item.id < children[1].start ? 0 : 1;
      const sourceIndex = [left, right][side].findIndex(entry => entry.id === item.id);
      moveCell(cells(children[side].id, 1)[sourceIndex], cells(call.id, 1)[buffer.length - 1]);
    } else if (!merging && call.result !== null && children.length) {
      const winner = children.find(child => child.result === call.result);
      moveCell(cells(winner.id, 1)[0], cells(call.id, 1)[0]);
    }
  }

  function showStep(target) {
    player.stop();
    index = target;
    render();
    if (auto.checked && index < steps.length - 1) {
      player.play(() => {
        index++;
        render();
        return index < steps.length - 1;
      });
    }
  }

  function generateArray() {
    visibleCalls.clear();
    renderedIndex = -1;
    values = Array.from({ length: input.valueAsNumber }, () => 1 + Math.floor(Math.random() * 99));
    steps = merging ? mergeTreeSteps(values, mergeSortSteps) : maximumSteps(values);
    controls.hidden = false;
    startButton.textContent = '다시 시작';
    showStep(0);
  }

  function resetPractice() {
    player.stop();
    input.value = input.defaultValue;
    auto.checked = auto.defaultChecked;
    controls.hidden = true;
    tree.replaceChildren();
    clearFlights();
    renderedIndex = -1;
    visibleCalls.clear();
    progressFill.classList.remove('running');
    status.textContent = '원소 개수 선택 후 시작';
    startButton.textContent = '시작';
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    generateArray();
  });
  previous.addEventListener('click', () => showStep(index - 1));
  next.addEventListener('click', () => showStep(index + 1));
  auto.addEventListener('change', () => showStep(index));
  document.querySelector('#lesson-panel').addEventListener('lesson-tab-change', event => {
    merging = event.detail === 'tab-1';
    title.textContent = merging ? '병합 정렬 · 재귀 호출 트리' : '최댓값 탐색 · 재귀 호출 트리';
    description.textContent = merging
      ? '배열을 둘로 나누고, 정렬된 두 구간을 부모 호출에서 병합'
      : '배열을 둘로 나누고, 각 구간에서 구한 최댓값을 부모 호출에서 비교';
    resetPractice();
  });
  resetPractice();
}

if (typeof document !== 'undefined') mountDividePractice();
if (typeof module !== 'undefined') {
  module.exports = maximumSteps;
  module.exports.mergeTreeSteps = mergeTreeSteps;
}
