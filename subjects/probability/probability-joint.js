'use strict';

(() => {
  // Rows are X = 0, 1 and columns are Y = 0, 1. Values are percentages.
  const distributions = {
    dependent: [[50, 10], [10, 30]],
    independent: [[36, 24], [24, 16]],
    positive: [[40, 10], [10, 40]],
    zero: [[25, 25], [25, 25]],
    negative: [[10, 40], [40, 10]]
  };
  const lesson = document.querySelector('#lesson-panel');
  const [joint, conditional, correlation] = lesson.querySelectorAll('[data-practice]');
  const result = section => section.querySelector('[data-result]');
  const table = section => section.querySelector('[data-table]');
  const percent = value => `${Number(value.toFixed(2))}%`;
  const rowSum = (matrix, row) => matrix[row][0] + matrix[row][1];
  const colSum = (matrix, col) => matrix[0][col] + matrix[1][col];

  lesson.addEventListener('lesson-tab-change', ({ detail }) => {
    for (const section of [joint, conditional, correlation]) {
      section.hidden = detail !== `tab-${section.dataset.practice}`;
    }
  });

  const matrix = distributions.dependent;
  function choice(label, key) {
    return `<button type="button" data-choice="${key}" aria-pressed="false">${label}</button>`;
  }

  table(joint).innerHTML = `
    <table class="joint-table" aria-label="비와 버스 지연의 결합확률">
      <thead><tr><th scope="col">X / Y</th>
        ${[0, 1].map(col => `<th scope="col">${choice(`Y = ${col}`, `col-${col}`)}</th>`).join('')}
        <th scope="col">P(X = x)</th></tr></thead>
      <tbody>${matrix.map((row, x) => `<tr><th scope="row">${choice(`X = ${x}`, `row-${x}`)}</th>
        ${row.map((value, y) => `<td data-x="${x}" data-y="${y}">
          <button type="button" data-choice="cell-${x}-${y}" aria-pressed="false"
            aria-label="X = ${x}, Y = ${y}: ${value}%">${value}%</button></td>`).join('')}
        <td data-x="${x}">${rowSum(matrix, x)}%</td></tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">P(Y = y)</th>
        ${[0, 1].map(col => `<td data-y="${col}">${colSum(matrix, col)}%</td>`).join('')}<td>100%</td></tr></tfoot>
    </table>`;

  function selectProbability(key) {
    const [type, first, second] = key.split('-');
    table(joint).querySelectorAll('[data-choice]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.choice === key));
    });
    table(joint).querySelectorAll('td').forEach(cell => {
      const { x, y } = cell.dataset;
      const selected = type === 'row' ? x === first : type === 'col' ? y === first : x === first && y === second;
      cell.classList.toggle('joint-highlight', selected);
    });

    const index = Number(first);
    if (type === 'row') {
      result(joint).textContent = `P(X = ${index}) = ${matrix[index].map(percent).join(' + ')} = ${percent(rowSum(matrix, index))}`;
    } else if (type === 'col') {
      result(joint).textContent = `P(Y = ${index}) = ${matrix.map(row => percent(row[index])).join(' + ')} = ${percent(colSum(matrix, index))}`;
    } else {
      result(joint).textContent = `P(X = ${index}, Y = ${second}) = ${percent(matrix[index][second])}`;
    }
  }

  table(joint).addEventListener('click', event => {
    const button = event.target.closest('[data-choice]');
    if (button) selectProbability(button.dataset.choice);
  });
  joint.querySelector('[data-action]').addEventListener('click', () => selectProbability('cell-1-1'));
  selectProbability('cell-1-1');

  const example = conditional.querySelector('[data-example]');
  const given = conditional.querySelector('[data-given]');
  function drawConditional() {
    const values = distributions[example.value];
    const x = Number(given.value);
    const total = rowSum(values, x);
    const probabilities = values[x].map(value => value / total * 100);
    const marginal = [0, 1].map(y => colSum(values, y));
    const independent = values.every((row, i) => row.every((value, y) =>
      value * 100 === rowSum(values, i) * marginal[y]));
    table(conditional).innerHTML = `
      <table class="joint-table" aria-label="결합확률과 조건부분포 비교">
        <thead><tr><th scope="col">분포</th><th scope="col">Y = 0</th><th scope="col">Y = 1</th><th scope="col">합계</th></tr></thead>
        <tbody>${values.map((row, i) => `<tr class="${i === x ? 'joint-highlight' : ''}">
          <th scope="row">X = ${i}${i === x ? ' (선택한 조건)' : ''}</th>
          ${row.map(value => `<td>${percent(value)}</td>`).join('')}<td>${percent(rowSum(values, i))}</td></tr>`).join('')}
          <tr><th scope="row">Y의 주변분포</th><td>${percent(marginal[0])}</td><td>${percent(marginal[1])}</td><td>100%</td></tr>
          <tr class="joint-highlight"><th scope="row">X = ${x}일 때 Y의 조건부분포</th>
          <td>${percent(probabilities[0])}</td><td>${percent(probabilities[1])}</td><td>100%</td></tr></tbody>
      </table>`;
    result(conditional).innerHTML = `
      <p>P(Y = 1 | X = ${x}) =
        <span class="probability-fraction" role="math" aria-label="${total}%분의 ${values[x][1]}%">
          <span>${percent(values[x][1])}</span><span>${percent(total)}</span>
        </span> = ${percent(probabilities[1])}</p>
      <p>${independent ? '독립 · 두 행의 조건부분포가 모두 Y의 주변분포와 같음' :
        `종속 · 조건부확률 ${percent(probabilities[1])}와 주변확률 ${percent(marginal[1])}가 다름`}</p>`;
  }

  example.addEventListener('change', drawConditional);
  given.addEventListener('change', drawConditional);
  conditional.querySelector('[data-action]').addEventListener('click', () => {
    example.value = 'dependent';
    given.value = '1';
    drawConditional();
  });
  drawConditional();

  const relation = correlation.querySelector('[data-relation]');
  const plot = correlation.querySelector('[data-plot]');
  function drawCorrelation() {
    const values = distributions[relation.value];
    const meanX = rowSum(values, 1) / 100;
    const meanY = colSum(values, 1) / 100;
    const covariance = values[1][1] / 100 - meanX * meanY;
    const coefficient = covariance / Math.sqrt(meanX * (1 - meanX) * meanY * (1 - meanY));
    const coordinates = values.flatMap((row, x) => row.map((value, y) => ({
      x, y, value, product: (x - meanX) * (y - meanY)
    })));
    const plotX = x => 63 + 172 * x;
    const plotY = y => 152 - 112 * y;
    plot.innerHTML = `
      <svg viewBox="0 0 300 198" role="img" aria-label="점의 넓이는 결합확률, 점선은 X와 Y의 평균">
        <path class="distribution-axis" d="M28 10 V172 H277"/>
        <path class="distribution-marker" d="M${plotX(meanX)} 14 V172 M28 ${plotY(meanY)} H270"/>
        ${coordinates.map(({ x, y, value, product }) => `<circle cx="${plotX(x)}" cy="${plotY(y)}"
          r="${Math.sqrt(value) * 2.65}" class="distribution-bar ${product > 0 ? 'is-selected' : ''}">
          <title>X = ${x}, Y = ${y}, ${value}%</title></circle>`).join('')}
        <text x="7" y="18">Y</text><text x="277" y="193">X</text>
        <text x="9" y="157">0</text><text x="9" y="45">1</text>
        <text x="59" y="191">0</text><text x="231" y="191">1</text>
      </svg>
      <figcaption>진한 점은 편차의 곱이 양수 · 점선은 각각의 평균</figcaption>`;
    table(correlation).innerHTML = `
      <table aria-label="좌표별 결합확률과 편차의 곱">
        <thead><tr><th scope="col">(X, Y)</th><th scope="col">결합확률</th><th scope="col">편차의 곱</th></tr></thead>
        <tbody>${coordinates.map(({ x, y, value, product }) => `
          <tr><th scope="row">(${x}, ${y})</th><td>${value}%</td><td>${product > 0 ? '+' : ''}${product.toFixed(2)}</td></tr>`).join('')}</tbody>
      </table>`;
    result(correlation).textContent = `공분산 = ${covariance.toFixed(2)} · 상관계수 = ${coefficient.toFixed(2)}`;
  }

  relation.addEventListener('change', drawCorrelation);
  correlation.querySelector('[data-action]').addEventListener('click', () => {
    relation.value = 'positive';
    drawCorrelation();
  });
  drawCorrelation();
})();
