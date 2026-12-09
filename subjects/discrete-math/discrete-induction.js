'use strict';

const inductionStructure = [
  ['기초 단계', 'P(1)', '시작점인 P(1)이 참임을 보임'],
  ['귀납 가정', 'P(k)', '임의의 정수 k ≥ 1을 고르고 P(k)를 가정'],
  ['귀납 단계', 'P(k) ⇒ P(k + 1)', '그 가정으로 P(k + 1)을 보이면 다음 명제로 넘어갈 수 있음'],
  ['결론', 'P(n), n ≥ 1', 'P(1)에서 시작해 귀납 단계를 적용하면 모든 정수 n ≥ 1에 대해 성립']
];

const inductionProofs = {
  natural: {
    formula: '1 + 2 + ⋯ + n = n(n + 1)/2',
    rows: [
      ['기초 단계', '1 = 1(1 + 1)/2', 'n = 1에서 양변이 1'],
      ['귀납 가정', '1 + 2 + ⋯ + k = k(k + 1)/2', '임의의 정수 k ≥ 1에서 공식이 성립한다고 가정'],
      ['다음 항 추가', 'S(k + 1) = k(k + 1)/2 + (k + 1)', '앞의 k개 항은 귀납 가정으로 바꾸고 k + 1을 더함'],
      ['귀납 단계', 'S(k + 1) = (k + 1)(k + 2)/2', 'k + 1을 묶으면 공식에 n = k + 1을 넣은 식을 얻음'],
      ['결론', 'S(n) = n(n + 1)/2', '기초 단계와 귀납 단계로 모든 정수 n ≥ 1에서 공식 성립']
    ]
  },
  odd: {
    formula: '1 + 3 + ⋯ + (2n − 1) = n²',
    rows: [
      ['기초 단계', '1 = 1²', 'n = 1에서 양변이 1'],
      ['귀납 가정', '1 + 3 + ⋯ + (2k − 1) = k²', '임의의 정수 k ≥ 1에서 공식이 성립한다고 가정'],
      ['다음 항 추가', 'S(k + 1) = k² + (2k + 1)', '다음 홀수는 2(k + 1) − 1 = 2k + 1'],
      ['귀납 단계', 'S(k + 1) = (k + 1)²', 'k² + 2k + 1을 제곱식으로 정리하면 k + 1개 항의 공식 성립'],
      ['결론', 'S(n) = n²', '기초 단계와 귀납 단계로 모든 정수 n ≥ 1에서 공식 성립']
    ]
  }
};

function recurrenceRows({ kind, first, second, last }) {
  const fibonacci = kind === 'fibonacci';
  const values = fibonacci ? [first, second] : [first];
  const rows = values.map((value, index) => [
    `초깃값 a(${index})`, `a(${index}) = ${value}`, '초깃값을 먼저 기록', []
  ]);

  for (let index = values.length; index <= last; index += 1) {
    const previous = values[index - 1];
    const addend = fibonacci ? values[index - 2] : 2;
    const value = previous + addend;
    const references = fibonacci ? [index - 1, index - 2] : [index - 1];
    rows.push([`항 a(${index})`, `a(${index}) = (${previous}) + (${addend}) = ${value}`,
      fibonacci ? '바로 앞의 두 항을 더함' : '바로 앞 항에 공차 2를 더함', references]);
    values.push(value);
  }
  return rows;
}

function mountInductionLesson(lesson, index) {
  lesson.append(document.querySelector('#induction-player').content.cloneNode(true));
  const get = part => {
    if (part === 'lesson') return lesson;
    if (part === 'form') return lesson.querySelector('form');
    return lesson.querySelector(`[data-part="${part}"]`);
  };

  get('heading').textContent = ['귀납 증명의 흐름', '합 공식의 증명', '수열의 항 계산'][index];
  if (index === 1) {
    get('inputs').innerHTML = `
      <label for="induction-proof">합 공식</label>
      <select id="induction-proof"><option value="natural">자연수의 합</option><option value="odd">연속한 홀수의 합</option></select>`;
  } else if (index === 2) {
    get('inputs').innerHTML = `
      <label for="induction-recurrence">수열</label>
      <select id="induction-recurrence"><option value="arithmetic">등차수열</option><option value="fibonacci">피보나치 점화식</option></select>
      <label for="induction-first">a(0)</label><input id="induction-first" type="number" min="-9" max="9" step="1" required value="0">
      <label for="induction-second" data-part="second-label">a(1)</label><input id="induction-second" type="number" min="-9" max="9" step="1" required value="1">
      <label for="induction-last">마지막 항 번호</label><input id="induction-last" type="number" min="2" max="8" step="1" required value="5">`;
  } else {
    get('inputs').hidden = true;
  }

  const select = lesson.querySelector('select');
  const first = lesson.querySelector('#induction-first');
  const second = lesson.querySelector('#induction-second');
  const last = lesson.querySelector('#induction-last');
  const hasSecond = () => index === 2 && select.value === 'fibonacci';
  const validInput = () => index !== 2 || (
    first.validity.valid && last.validity.valid && (!hasSecond() || second.validity.valid)
  );

  function content() {
    if (index === 0) return { formula: 'P(1)과 P(k) ⇒ P(k + 1)', rows: inductionStructure };
    if (index === 1) return inductionProofs[select.value];
    const formula = hasSecond() ? 'a(n) = a(n − 1) + a(n − 2), n ≥ 2' : 'a(n) = a(n − 1) + 2, n ≥ 1';
    const rows = validInput() ? recurrenceRows({
      kind: select.value, first: first.valueAsNumber, second: second.valueAsNumber, last: last.valueAsNumber
    }) : [];
    return { formula, rows };
  }

  function draw(frame, active) {
    if (index === 2) {
      const showSecond = hasSecond();
      get('second-label').hidden = second.hidden = !showSecond;
      second.disabled = active || !showSecond;
      first.disabled = last.disabled = active;
    }
    if (select) select.disabled = active;
    const { formula, rows } = frame?.content ?? content();
    get('formula').textContent = formula;
    if (get('frames').children.length !== rows.length) {
      get('frames').replaceChildren(...rows.map(() => {
        const item = document.createElement('li');
        item.append(document.createElement('strong'), document.createElement('span'));
        return item;
      }));
    }

    [...get('frames').children].forEach((item, position) => {
      const current = position === frame?.position;
      const shown = frame && position <= frame.position;
      item.classList.toggle('current', current);
      item.classList.toggle('confirmed', Boolean(shown && (!current || frame.complete)));
      item.classList.toggle('reference', frame?.references.includes(position) ?? false);
      if (current) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
      item.firstElementChild.textContent = rows[position][0];
      item.lastElementChild.textContent = shown ? rows[position][1] : '—';
    });
  }

  mountDpPlayback({
    get, tabId: `tab-${index}`, validInput, draw,
    buildSteps() {
      const example = content();
      return example.rows.map(([, code, message, references = []], position) => ({
        content: example, position, code, message, references, complete: position === example.rows.length - 1
      }));
    }
  });
}

document.querySelectorAll('.induction-lesson').forEach(mountInductionLesson);
