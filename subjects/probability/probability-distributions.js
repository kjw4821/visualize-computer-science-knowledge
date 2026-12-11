'use strict';

(() => {
  const panel = document.querySelector('#lesson-panel');
  const number = value => Number(value.toFixed(4)).toString();
  const percent = value => number(value * 100) + '%';
  const coin = [0.25, 0.5, 0.25];
  const points = (values, start = 0) => values.map((value, i) => [start + i, value]);
  const samples = (min, max, fn) => Array.from({ length: 81 }, (_, i) => {
    const x = min + (max - min) * i / 80;
    return [x, fn(x)];
  });
  const range = (key, label, min, max, value, step = 1) => ({ key, label, min, max, value, step });
  const choice = (key, label, options) => ({ key, label, options });
  const result = (visual, summary) => ({ visual, summary });
  const pair = (...charts) => '<div class="distribution-pair">' + charts.join('') + '</div>';

  function chart(title, { min, max, top, ticks, bars = [], line = [], shade = [], marker, active = () => false }) {
    const x = value => 48 + (value - min) * 352 / (max - min);
    const y = value => 154 - value * 130 / top;
    const coords = data => data.map(([a, b]) => x(a) + ',' + y(b)).join(' ');
    const width = Math.min(28, 280 / Math.max(1, bars.length));
    const tick = value => `<text x="${x(value)}" y="173" text-anchor="middle">${number(value)}</text>`;
    return `<figure class="distribution-figure"><figcaption>${title}</figcaption>
      <svg viewBox="0 0 426 182" role="img" aria-label="${title}">
        <path class="distribution-axis" d="M48 24V154H400"/>
        <text x="42" y="28" text-anchor="end">${number(top)}</text>
        <text x="42" y="158" text-anchor="end">0</text>
        ${ticks.map(tick).join('')}
        ${shade.length ? `<polygon class="distribution-shade" points="${coords(shade)}"/>` : ''}
        ${bars.map(([a, b]) => `<rect class="distribution-bar ${active(a) ? 'is-selected' : ''}" x="${x(a) - width / 2}" y="${y(b)}" width="${width}" height="${154 - y(b)}"><title>${number(a)} · ${percent(b)}</title></rect>`).join('')}
        ${line.length ? `<polyline class="distribution-line" points="${coords(line)}"/>` : ''}
        ${marker === undefined ? '' : `<path class="distribution-marker" d="M${x(marker)} 24V154"/>`}
      </svg></figure>`;
  }

  function pmf(title, bars, active, marker, axis) {
    const values = bars.map(([x]) => x);
    const min = Math.min(...values, marker ?? Infinity);
    const max = Math.max(...values, marker ?? -Infinity);
    const stride = Math.ceil(values.length / 9);
    const ticks = values.filter((_, i) => i % stride === 0);
    return chart(title, { min: min - 0.6, max: max + 0.6, ticks, top: 1, bars, active, marker, ...axis });
  }

  function density(title, min, max, top, ticks, fn, low, high, marker) {
    return chart(title, {
      min, max, top, ticks, line: samples(min, max, fn), marker,
      shade: low < high ? [[low, 0], ...samples(low, high, fn), [high, 0]] : []
    });
  }

  function coinMapping({ selected }) {
    const outcomes = ['뒤뒤', '앞뒤', '뒤앞', '앞앞'];
    const counts = [0, 1, 1, 2];
    const blocks = (values, matches) => '<div class="probability-blocks">' + values.map((value, i) =>
      `<span class="probability-block ${matches(i) ? 'is-selected' : ''}">${value}</span>`
    ).join('') + '</div>';
    return result(`<div class="distribution-mapping">
      <div><strong>실험 결과</strong>${blocks(outcomes, i => counts[i] === selected)}</div>
      <div><strong>앞면 개수 X</strong>${blocks([0, 1, 2], i => i === selected)}</div>
      ${pmf('확률질량함수 P(X = x)', points(coin), x => x === selected)}
    </div>`, `X = ${selected} · 결과 ${outcomes.filter((_, i) => counts[i] === selected).join(', ')} · P(X = ${selected}) = ${percent(coin[selected])}`);
  }

  function compareTypes({ selected, a, b }) {
    const low = Math.min(a, b);
    const high = Math.max(a, b);
    return result(pair(
      pmf('이산형 · 앞면 개수', points(coin), x => x === selected),
      density('연속형 · 대기시간 밀도', 0, 10, 0.15, [0, 2, 4, 6, 8, 10], () => 0.1, low, high)
    ), `이산형 P(X = ${selected}) = ${percent(coin[selected])} · 연속형 P(${low} ≤ T ≤ ${high}) = ${percent((high - low) / 10)}`);
  }

  function cumulative({ kind, x }) {
    if (kind === 0) {
      const total = coin.reduce((sum, value, i) => sum + (i <= x ? value : 0), 0);
      const line = [[-1, 0], [0, 0], [0, .25], [1, .25], [1, .75], [2, .75], [2, 1], [3, 1]];
      const axis = { min: -1, max: 3, ticks: [-1, 0, 1, 2, 3], top: 1 };
      return result(pair(
        pmf('누적에 포함된 확률질량', points(coin), value => value <= x, x, axis),
        chart('이산형 누적분포함수', { ...axis, line, marker: x })
      ), `F(${x}) = P(X ≤ ${x}) = ${percent(total)}`);
    }
    const end = Math.max(0, Math.min(2, x));
    return result(pair(
      chart('누적에 포함된 밀도 면적', {
        min: -1, max: 3, ticks: [-1, 0, 1, 2, 3], top: 1, marker: x,
        line: [[-1, 0], [0, 0], [0, .5], [2, .5], [2, 0], [3, 0]],
        shade: [[0, 0], [0, .5], [end, .5], [end, 0]]
      }),
      chart('연속형 누적분포함수', {
        min: -1, max: 3, ticks: [-1, 0, 1, 2, 3], top: 1,
        line: [[-1, 0], [0, 0], [2, 1], [3, 1]], marker: x
      })
    ), `F(${x}) = P(T ≤ ${x}) = ${percent(end / 2)} · T는 0~2초 균등분포`);
  }

  function table(headers, rows) {
    return `<div class="distribution-table"><table><thead><tr>${headers.map(label =>
      `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${rows.map(row =>
      '<tr>' + row.map(value => `<td>${value}</td>`).join('') + '</tr>').join('')}</tbody></table></div>`;
  }

  function expectation({ kind }) {
    const values = kind === 0 ? points(Array(6).fill(1 / 6), 1) : points(coin);
    const mean = values.reduce((sum, [x, p]) => sum + x * p, 0);
    const rows = values.map(([x, p]) => [x, kind === 0 ? '1/6' : percent(p), kind === 0 ? x + '/6' : number(x * p)]);
    return result(pair(table(['x', 'P(X = x)', 'x × P(X = x)'], rows),
      pmf('확률질량과 평균 위치', values, undefined, mean)), `E[X] = Σ xP(X = x) = ${number(mean)} · 점선은 평균 위치`);
  }

  function variance({ selected }) {
    const axis = { min: 0, max: 6, ticks: [0, 1, 2, 3, 4, 5, 6] };
    return result(pair(
      pmf('분포 A · E[X] = 3', [[2, .5], [4, .5]], () => selected === 0, 3, axis),
      pmf('분포 B · E[X] = 3', [[1, .5], [5, .5]], () => selected === 1, 3, axis)
    ), selected === 0 ? '분포 A · (1² × 0.5) + (1² × 0.5) = 1 · 표준편차 1'
      : '분포 B · (2² × 0.5) + (2² × 0.5) = 4 · 표준편차 2');
  }

  function transform({ a, b }) {
    const transformed = new Map();
    coin.forEach((p, x) => {
      const y = a * x + b;
      transformed.set(y, (transformed.get(y) ?? 0) + p);
    });
    const values = [...transformed].sort(([x], [y]) => x - y);
    const axis = { min: -10, max: 10, ticks: [-10, -5, 0, 5, 10] };
    return result(pair(
      pmf('원래 분포 X', points(coin), undefined, 1, axis),
      pmf('변환된 분포 Y', values, undefined, a + b, axis)
    ), `E[Y] = ${a} × 1 + (${b}) = ${a + b} · Var(Y) = (${a})² × 0.5 = ${number(a * a / 2)}`);
  }

  function binomial({ n, probability, k }) {
    const p = probability / 100;
    const selected = Math.min(k, n);
    let coefficient = 1;
    const masses = Array.from({ length: n + 1 }, (_, i) => {
      const mass = coefficient * p ** i * (1 - p) ** (n - i);
      coefficient *= (n - i) / (i + 1);
      return mass;
    });
    return result(pmf('성공 횟수의 확률질량', points(masses), x => x === selected),
      `${n === 1 ? '베르누이' : '이항'} · P(X = ${selected}) = ${percent(masses[selected])} · E[X] = np = ${number(n * p)}`);
  }

  function geometric({ probability, k }) {
    const p = probability / 100;
    const masses = Array.from({ length: 12 }, (_, i) => (1 - p) ** i * p);
    const sequence = Array.from({ length: k }, (_, i) =>
      `<span class="probability-block ${i === k - 1 ? 'is-selected' : ''}">${i === k - 1 ? '성공' : '실패'}</span>`).join('');
    return result(pmf('첫 성공까지의 시행 횟수', points(masses, 1), x => x === k) +
      `<div class="probability-blocks">${sequence}</div>`,
      `P(X = ${k}) = (1 − p)^${k - 1} × p = ${percent(masses[k - 1])} · P(X > 12) = ${percent((1 - p) ** 12)}`);
  }

  function poisson({ rate, k }) {
    const masses = [Math.exp(-rate)];
    for (let i = 1; i <= 18; i++) masses.push(masses[i - 1] * rate / i);
    const tail = Math.max(0, 1 - masses.reduce((sum, p) => sum + p, 0));
    return result(pmf('1분 동안 들어오는 요청 수', points(masses), x => x === k),
      `P(X = ${k}) = e^(−λ) × λ^${k} ÷ ${k}! = ${percent(masses[k])} · P(X > 18) ≈ ${percent(tail)}`);
  }

  function uniform({ end, a, b }) {
    const low = Math.min(a, b);
    const high = Math.max(a, b);
    const clippedLow = Math.min(low, end);
    const clippedHigh = Math.min(high, end);
    const level = 1 / end;
    return result(chart('균등분포의 밀도와 선택 구간', {
      min: 0, max: 10, top: .5, ticks: [0, 2, 4, 6, 8, 10],
      line: [[0, level], [end, level], [end, 0], [10, 0]],
      shade: [[clippedLow, 0], [clippedLow, level], [clippedHigh, level], [clippedHigh, 0]]
    }), `X ~ U(0, ${end}) · P(${low} ≤ X ≤ ${high}) = (${clippedHigh} − ${clippedLow}) ÷ ${end} = ${percent((clippedHigh - clippedLow) / end)}`);
  }

  function exponential({ rate, t }) {
    const fn = x => rate * Math.exp(-rate * x);
    return result(density('지수분포 · 기준 시간 오른쪽의 밀도', 0, 16, rate, [0, 4, 8, 12, 16], fn, t, 16, t),
      `P(T > ${t}) = e^(−${rate} × ${t}) ≈ ${percent(Math.exp(-rate * t))} · 계산은 16분 이후 면적도 포함`);
  }

  function normal({ mean, sd, z }) {
    const phi = value => Math.exp(-(value ** 2) / 2) / Math.sqrt(2 * Math.PI);
    const x = mean + z * sd;
    const ticks = [-4, -2, 0, 2, 4];
    return result(pair(
      density('원래 정규분포 X', mean - 4 * sd, mean + 4 * sd, .42 / sd,
        ticks.map(value => mean + value * sd), value => phi((value - mean) / sd) / sd, 0, 0, x),
      density('표준정규분포 Z', -4, 4, .42, ticks, phi, 0, 0, z)
    ), `x = ${number(x)} · z = (x − μ) ÷ σ = (${number(x)} − (${mean})) ÷ ${sd} = ${z}`);
  }

  const kHeads = range('selected', '앞면 개수', 0, 2, 1);
  const bounds = [range('a', '구간 시작', 0, 10, 2), range('b', '구간 끝', 0, 10, 7)];
  const lessons = {
    variables: [
      ['공정한 동전을 독립적으로 두 번 던지고 결과마다 앞면 개수 X를 대응', [kHeads], coinMapping],
      ['이산형은 한 값의 확률을 막대 높이로, 연속형은 구간 확률을 밀도 아래 면적으로 표시 · 연속형에서 한 점의 확률은 0',
        [kHeads, ...bounds], compareTypes],
      ['F(x)는 기준 x 이하에 쌓인 확률 · 이산형은 확률질량만큼 점프하고 연속형은 면적이 쌓이면서 증가',
        [choice('kind', '분포', ['이산형 · 앞면 개수', '연속형 · 균등 대기시간']), range('x', '누적 기준 x', -1, 3, 1, .25)], cumulative]
    ],
    moments: [
      ['기댓값은 가능한 각 값에 그 확률을 곱한 뒤 더한 가중평균', [choice('kind', '실험', ['공정한 주사위', '동전 두 번의 앞면 개수'])], expectation],
      ['분산은 평균으로부터의 제곱 거리의 기댓값 · 표준편차는 분산의 제곱근',
        [choice('selected', '제곱 편차를 확인할 분포', ['분포 A', '분포 B'])], variance],
      ['Y = aX + b · 두 그래프는 같은 가로축을 사용 · a = 0이면 모든 확률질량이 b에 모임',
        [range('a', '배율 a', -3, 3, 2), range('b', '이동량 b', -4, 4, 1)], transform]
    ],
    discrete: [
      ['성공 확률 p가 같은 독립 시행 n번의 성공 횟수 · 한 번만 시행하면 베르누이 분포',
        [range('n', '시행 횟수 n', 1, 12, 5), range('probability', '성공 확률 p (%)', 0, 100, 50, 10),
          range('k', '성공 횟수 k', 0, 5, 2)], binomial],
      ['같은 성공 확률로 독립 시행을 반복해 첫 성공까지 센 횟수 · 위 그래프는 1~12회',
        [range('probability', '성공 확률 p (%)', 10, 100, 30, 10), range('k', '첫 성공 시행 k', 1, 12, 3)], geometric],
      ['발생률이 일정하고 서로 겹치지 않는 구간의 발생 횟수가 독립일 때, 일정 시간 동안 일어나는 사건 수를 모델링',
        [range('rate', '평균 요청 수 λ', 0, 9, 4, .5), range('k', '요청 수 k', 0, 18, 4)], poisson]
    ],
    continuous: [
      ['0부터 상한까지 밀도가 일정 · 선택 구간과 분포 구간이 겹치는 길이를 전체 길이로 나눈 값이 확률',
        [range('end', '균등분포 상한', 2, 10, 10), ...bounds], uniform],
      ['발생률 λ가 일정한 포아송 과정에서 다음 요청까지 기다리는 시간 · 오른쪽 꼬리 면적은 P(T > t)',
        [range('rate', '분당 발생률 λ', .5, 3, 1, .5), range('t', '기준 시간 t (분)', 0, 8, 2, .5)], exponential],
      ['정규분포에서 평균은 중심을, 표준편차는 퍼짐을 정함 · 기준 위치를 평균에서 몇 표준편차 떨어졌는지로 표현',
        [range('mean', '평균 μ', -5, 5, 2), range('sd', '표준편차 σ', .5, 3, 1.5, .5),
          range('z', '평균으로부터의 거리 z', -3, 3, 1, .5)], normal,
        `<div class="distribution-formula">
          <strong>표준정규분포 Z ~ N(0, 1)</strong>
          <math aria-label="표준정규분포 밀도함수">
            <mi>φ</mi><mo>(</mo><mi>z</mi><mo>)</mo><mo>=</mo>
            <mfrac><mn>1</mn><msqrt><mn>2</mn><mi>π</mi></msqrt></mfrac>
            <msup><mi>e</mi><mrow><mo>−</mo><mfrac><msup><mi>z</mi><mn>2</mn></msup><mn>2</mn></mfrac></mrow></msup>
          </math>
        </div>`]
    ]
  };

  function mount([description, controls, draw, formula = ''], index) {
    const section = document.createElement('section');
    section.className = 'probability-practice distribution-practice';
    section.hidden = index !== 0;
    const title = document.getElementById('tab-' + index).textContent;
    section.innerHTML = `
      <div class="array-concept probability-explanation${formula ? ' distribution-explanation' : ''}"><p>${description}</p>${formula}</div>
      <div class="array-controls distribution-controls"></div>
      <div class="array-visual">
        <div class="visual-heading"><h3>${title} 실습</h3><button class="reset-button" type="button">초기화</button></div>
        <div class="distribution-visual"></div>
        <p class="probability-result" role="status"></p>
      </div>`;
    const group = section.querySelector('.distribution-controls');
    group.innerHTML = controls.map(({ key, label, options, min, max, value, step }) => {
      const id = `distribution-${index}-${key}`;
      return options
        ? `<label for="${id}">${label}<select id="${id}" data-control="${key}">${options.map((option, i) =>
          `<option value="${i}">${option}</option>`).join('')}</select></label>`
        : `<label for="${id}"><span>${label} <output for="${id}"></output></span><input id="${id}" data-control="${key}"
          type="range" min="${min}" max="${max}" value="${value}" step="${step}"></label>`;
    }).join('');
    const fields = [...group.querySelectorAll('[data-control]')];
    const n = group.querySelector('[data-control="n"]');
    const k = group.querySelector('[data-control="k"]');
    function render() {
      if (n) k.max = n.value;
      const values = Object.fromEntries(fields.map(field => {
        const label = field.closest('label').querySelector('output');
        if (label) label.value = field.value;
        return [field.dataset.control, Number(field.value)];
      }));
      const { visual, summary } = draw(values);
      section.querySelector('.distribution-visual').innerHTML = visual;
      section.querySelector('.probability-result').textContent = summary;
    }
    group.addEventListener('input', render);
    section.querySelector('.reset-button').addEventListener('click', () => {
      if (n) k.max = n.defaultValue;
      fields.forEach(field => { field.value = field.defaultValue ?? '0'; });
      render();
    });
    panel.append(section);
    render();
    return section;
  }

  const sections = lessons[panel.dataset.distribution].map(mount);
  panel.addEventListener('lesson-tab-change', ({ detail }) => {
    sections.forEach((section, index) => { section.hidden = detail !== 'tab-' + index; });
  });
})();
