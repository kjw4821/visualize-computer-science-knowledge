'use strict';

(() => {
  const lesson = document.querySelector('#lesson-panel');
  const [sample, law, limit] = lesson.querySelectorAll('[data-practice]');
  const populationMean = 3.5;
  const populationVariance = 35 / 12;
  const drawCount = 200;
  const sampleCount = 500;
  const roll = () => 1 + Math.floor(Math.random() * 6);
  const sum = values => values.reduce((total, value) => total + value, 0);
  const rolls = count => Array.from({ length: count }, roll);
  const result = section => section.querySelector('[data-result]');
  const plot = section => section.querySelector('[data-plot]');
  const action = section => section.querySelector('[data-action]');

  lesson.addEventListener('lesson-tab-change', ({ detail }) => {
    for (const section of [sample, law, limit]) {
      section.hidden = detail !== `tab-${section.dataset.practice}`;
    }
  });

  const sampleSize = sample.querySelector('[data-size]');
  function showSample(values) {
    sample.querySelector('[data-dice]').innerHTML = values.map(value =>
      `<div class="probability-block">${value}</div>`).join('');
    const total = sum(values);
    result(sample).innerHTML = `
      <p>표본평균 x̄ =
        <span class="probability-fraction" role="math" aria-label="${values.length}분의 ${total}">
          <span>${total}</span><span>${values.length}</span>
        </span> = ${Number((total / values.length).toFixed(3))}</p>
      <p>관측값의 합 ${total} · 모집단 평균 ${populationMean}</p>`;
  }

  function redrawSample() {
    showSample(rolls(Number(sampleSize.value)));
  }
  sampleSize.addEventListener('change', redrawSample);
  action(sample).addEventListener('click', redrawSample);
  showSample([2, 6, 4, 1, 5]);

  const left = 57;
  const right = 574;
  const top = 30;
  const bottom = 214;

  function drawChart(section, { label, xTitle, yTitle, xTicks, yTicks, xAt, yAt, data }) {
    const figure = plot(section);
    figure.classList.add('sample-chart');
    figure.innerHTML = `
      <svg viewBox="0 0 620 270" role="img" aria-label="${label}">
        <text x="${left}" y="19">${yTitle}</text>
        ${yTicks.map(tick => `<text x="${left - 9}" y="${yAt(tick) + 5}" text-anchor="end">${tick}</text>
          <path class="distribution-axis" stroke-opacity=".45" d="M${left} ${yAt(tick)} H${right}"/>`).join('')}
        <path class="distribution-axis" d="M${left} ${top} V${bottom} H${right}"/>
        ${data}
        ${xTicks.map(tick => `<text x="${xAt(tick)}" y="${bottom + 21}" text-anchor="middle">${tick}</text>`).join('')}
        <text x="${(left + right) / 2}" y="258" text-anchor="middle">${xTitle}</text>
      </svg>`;
  }

  function drawLaw() {
    const values = rolls(drawCount);
    let total = 0;
    const averages = values.map((value, index) => {
      total += value;
      return total / (index + 1);
    });
    const xAt = count => left + (count - 1) / (drawCount - 1) * (right - left);
    const yAt = mean => bottom - (mean - 1) / 5 * (bottom - top);
    const points = averages.map((mean, i) => `${xAt(i + 1).toFixed(2)},${yAt(mean).toFixed(2)}`).join(' ');
    drawChart(law, {
      label: '200회 추출의 누적 평균과 모집단 평균 3.5',
      xTitle: '추출 횟수', yTitle: '누적 평균', xTicks: [1, 50, 100, 150, 200], yTicks: [1, 2, 3.5, 5, 6], xAt, yAt,
      data: `<path class="distribution-marker" d="M${left} ${yAt(populationMean)} H${right}"/>
        <polyline class="distribution-line" points="${points}"/>`
    });
    const last = averages.at(-1);
    result(law).textContent = `200회 누적 평균 ${last.toFixed(3)} · 점선: 모집단 평균 ${populationMean} · 차이 ${Math.abs(last - populationMean).toFixed(3)}`;
  }

  action(law).addEventListener('click', drawLaw);
  drawLaw();

  const limitSize = limit.querySelector('[data-size]');
  function drawLimit() {
    const n = Number(limitSize.value);
    const means = Array.from({ length: sampleCount }, () => sum(rolls(n)) / n);
    const binWidth = 0.25;
    const bins = Array.from({ length: 21 }, () => 0);
    for (const mean of means) bins[Math.round((mean - 1) / binWidth)] += 1;
    const maxCount = Math.ceil(Math.max(...bins) / 25) * 25;
    const axisMin = 1 - binWidth / 2;
    const axisMax = 6 + binWidth / 2;
    const xAt = mean => left + (mean - axisMin) / (axisMax - axisMin) * (right - left);
    const yAt = frequency => bottom - frequency / maxCount * (bottom - top);
    const bars = bins.map((frequency, i) => {
      const center = 1 + i * binWidth;
      const start = xAt(center - binWidth / 2);
      const width = xAt(center + binWidth / 2) - start;
      return `<rect class="distribution-bar" x="${start + 1}" y="${yAt(frequency)}"
        width="${width - 2}" height="${bottom - yAt(frequency)}"><title>${center.toFixed(2)} 중심 구간: ${frequency}개</title></rect>`;
    }).join('');
    drawChart(limit, {
      label: `크기 ${n}인 독립 표본 500개의 평균 히스토그램`,
      xTitle: '표본평균', yTitle: '도수 (표본 수)', xTicks: [1, 2, 3.5, 5, 6],
      yTicks: [0, 1, 2, 3, 4].map(tick => Math.round(tick * maxCount / 4)), xAt, yAt,
      data: `${bars}<path class="distribution-marker" d="M${xAt(populationMean)} ${top} V${bottom}"/>`
    });
    result(limit).textContent = `표본 크기 ${n} · 표본 ${sampleCount}개 · 점선: 모집단 평균 ${populationMean} · 이론적 표준오차 ${Math.sqrt(populationVariance / n).toFixed(3)}`;
  }

  limitSize.addEventListener('change', drawLimit);
  action(limit).addEventListener('click', drawLimit);
  drawLimit();
})();
