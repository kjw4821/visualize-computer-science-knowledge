'use strict';

(() => {
  const get = id => document.getElementById(id);
  const lessons = document.querySelectorAll('.counting-lesson');
  get('lesson-panel').addEventListener('lesson-tab-change', event => {
    lessons.forEach((lesson, index) => { lesson.hidden = event.detail !== `tab-${index}`; });
  });

  const make = (tag, className, value = '') => {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = value;
    return element;
  };
  const items = values => {
    const list = make('ul', 'counting-items');
    list.append(...values.map(value => make('li', 'counting-chip', value)));
    return list;
  };

  const rule = get('counting-rule');
  const drinksCount = get('counting-drinks');
  const dessertsCount = get('counting-desserts');
  function renderRule() {
    const drinks = ['차', '주스', '우유'].slice(0, Number(drinksCount.value));
    const desserts = ['쿠키', '케이크', '푸딩', '아이스크림'].slice(0, Number(dessertsCount.value));
    const product = rule.value === 'product';
    const choices = get('counting-choices');
    choices.className = product ? 'counting-tree' : 'counting-columns';
    choices.replaceChildren();

    if (product) {
      choices.append(make('p', 'counting-root', '메뉴 선택'));
      const branches = make('ul', 'counting-branches');
      for (const drink of drinks) {
        const branch = make('li', 'counting-group');
        branch.append(make('h4', '', drink), items(desserts.map(dessert => `${drink} + ${dessert}`)));
        branches.append(branch);
      }
      choices.append(branches);
    } else {
      for (const [label, values] of [['음료', drinks], ['디저트', desserts]]) {
        const group = make('div', 'counting-group');
        group.append(make('h4', '', `${label} ${values.length}종`), items(values));
        choices.append(group);
      }
    }
    const total = product ? drinks.length * desserts.length : drinks.length + desserts.length;
    get('counting-rule-result').textContent = `${drinks.length} ${product ? '×' : '+'} ${desserts.length} = ${total}가지`;
  }
  [rule, drinksCount, dessertsCount].forEach(input => input.addEventListener('change', renderRule));
  get('counting-rule-reset').addEventListener('click', () => {
    rule.value = 'sum';
    drinksCount.value = '2';
    dessertsCount.value = '3';
    renderRule();
  });
  renderRule();

  const size = get('counting-size');
  const picks = get('counting-picks');
  const permutations = get('counting-permutations');
  const combinations = get('counting-combinations');
  const setText = selection => selection.length ? `{${selection.join(', ')}}` : '∅';

  function orderedSelections(available, count) {
    if (count === 0) return [[]];
    return available.flatMap(value =>
      orderedSelections(available.filter(other => other !== value), count - 1)
        .map(tail => [value, ...tail]));
  }

  function selectCombination(button) {
    for (const choice of combinations.children) {
      choice.setAttribute('aria-pressed', String(choice === button));
    }
    let matchCount = 0;
    for (const item of permutations.children) {
      const match = item.dataset.group === button.dataset.group;
      item.classList.toggle('is-related', match);
      if (match) matchCount++;
    }
    get('counting-arrangement-result').textContent =
      `${button.textContent}의 순열은 ${picks.value}! = ${matchCount}가지 · C(${size.value}, ${picks.value}) = ${permutations.children.length} ÷ ${matchCount} = ${combinations.children.length}`;
  }

  function renderArrangements() {
    const n = Number(size.value);
    const r = Number(picks.value);
    const elements = [...'ABCD'].slice(0, n);
    const orders = orderedSelections(elements, r);
    const groups = new Map();
    get('counting-elements').textContent = `전체 원소 ${setText(elements)}`;
    permutations.replaceChildren();
    combinations.replaceChildren();
    for (const order of orders) {
      const group = [...order].sort().join('');
      const item = make('li', 'counting-chip', order.join('') || '빈 순서');
      item.dataset.group = group;
      permutations.append(item);
      groups.set(group, [...group]);
    }
    for (const [group, selection] of groups) {
      const button = make('button', 'counting-chip', setText(selection));
      button.type = 'button';
      button.dataset.group = group;
      button.addEventListener('click', () => selectCombination(button));
      combinations.append(button);
    }
    get('counting-permutation-heading').textContent = `순열 P(${n}, ${r}) · ${orders.length}개`;
    get('counting-combination-heading').textContent = `조합 C(${n}, ${r}) · ${groups.size}개`;
    selectCombination(combinations.firstElementChild);
  }

  function updatePicks(count) {
    const n = Number(size.value);
    picks.replaceChildren(...Array.from({ length: n + 1 }, (_, i) => new Option(i, i)));
    picks.value = String(Math.min(count, n));
    renderArrangements();
  }
  size.addEventListener('change', () => updatePicks(Number(picks.value)));
  picks.addEventListener('change', renderArrangements);
  get('counting-arrangement-reset').addEventListener('click', () => {
    size.value = '3';
    updatePicks(2);
  });
  updatePicks(2);

  const triangle = [];
  const cells = [];
  const pascal = get('counting-pascal');
  const result = get('counting-pascal-result');
  const power = (variable, exponent) => exponent === 0 ? '' : variable + ['', '', '²', '³', '⁴', '⁵', '⁶'][exponent];
  function selectCoefficient(n, r) {
    const parents = n > 0 && r > 0 && r < n ? [cells[n - 1][r - 1], cells[n - 1][r]] : [];
    const selected = cells[n][r];
    for (const button of cells.flat()) {
      button.setAttribute('aria-pressed', String(button === selected));
      button.classList.toggle('is-related', parents.includes(button));
    }
    const coefficient = triangle[n][r];
    const term = power('x', n - r) + power('y', r);
    const equation = parents.length
      ? `C(${n}, ${r}) = C(${n - 1}, ${r - 1}) + C(${n - 1}, ${r}) = ${triangle[n - 1][r - 1]} + ${triangle[n - 1][r]} = ${coefficient}`
      : `C(${n}, ${r}) = 1 · ${r === 0 ? '아무 원소도 고르지 않는 경우' : '모든 원소를 고르는 경우'}`;
    result.replaceChildren(make('p', 'counting-result', equation));
    if (parents.length) {
      result.append(make('p', '', `특정 원소를 포함하면 나머지에서 ${r - 1}개, 제외하면 나머지에서 ${r}개 선택`));
    }
    result.append(make('p', '', `(x + y)${'⁰¹²³⁴⁵⁶'[n]}에서 ${term || '상수항'}의 계수는 ${coefficient}`));
  }

  for (let n = 0; n <= 6; n++) {
    const row = make('div', 'counting-pascal-row');
    triangle.push([]);
    cells.push([]);
    for (let r = 0; r <= n; r++) {
      const coefficient = r === 0 || r === n ? 1 : triangle[n - 1][r - 1] + triangle[n - 1][r];
      const button = make('button', 'counting-chip', String(coefficient));
      button.type = 'button';
      button.setAttribute('aria-label', `C(${n}, ${r}) = ${coefficient}`);
      button.addEventListener('click', () => selectCoefficient(n, r));
      triangle[n].push(coefficient);
      cells[n].push(button);
      row.append(button);
    }
    pascal.append(row);
  }
  get('counting-pascal-reset').addEventListener('click', () => selectCoefficient(4, 2));
  selectCoefficient(4, 2);
})();
