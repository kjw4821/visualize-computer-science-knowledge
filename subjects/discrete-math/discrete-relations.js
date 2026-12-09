'use strict';

const relationElement = id => document.getElementById(`relations-${id}`);
const domain = ['1', '2', '3'];
const letters = ['a', 'b', 'c', 'd'];
const sameSet = [...domain, '4'];
const pairKey = (a, b) => `${a},${b}`;
const formatPairs = pairs => pairs.length ? `{${pairs.map(pair => `(${pair})`).join(', ')}}` : '∅';
const parityPairs = sameSet.flatMap(a => sameSet.filter(b => (a - b) % 2 === 0).map(b => pairKey(a, b)));
const initialPairs = ['1,a', '1,b', '2,b', '3,c'];

function createMatrix(id, rows, columns, defaults, render) {
  const table = relationElement(id);
  const selected = new Set(defaults);
  const buttons = new Map();
  const headings = table.createTHead().insertRow();
  headings.insertCell().textContent = '×';
  columns.forEach(value => appendHeading(headings, value, 'col'));
  const body = table.createTBody();

  rows.forEach(a => {
    const row = body.insertRow();
    appendHeading(row, a, 'row');
    columns.forEach(b => {
      const key = pairKey(a, b);
      const button = document.createElement('button');
      button.type = 'button';
      button.addEventListener('click', () => {
        if (selected.has(key)) selected.delete(key);
        else selected.add(key);
        update();
      });
      buttons.set(key, button);
      row.insertCell().append(button);
    });
  });

  function update() {
    const ordered = [...buttons.keys()].filter(key => selected.has(key));
    const missing = render(ordered);
    buttons.forEach((button, key) => {
      const active = selected.has(key);
      const required = missing.has(key);
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', `순서쌍 (${key})${required ? ' · 성질에 필요한 순서쌍' : ''}`);
      button.classList.toggle('relations-missing', required);
      button.textContent = active ? '1' : required ? '0 !' : '0';
    });
  }

  update();
  return () => {
    selected.clear();
    defaults.forEach(key => selected.add(key));
    update();
  };
}

function appendHeading(row, value, scope) {
  const cell = document.createElement('th');
  cell.scope = scope;
  cell.textContent = value;
  row.append(cell);
}

function drawRelationDiagram(id, left, right, pairs, collisions = [], uncovered = []) {
  const svg = relationElement(id);
  const ns = 'http://www.w3.org/2000/svg';
  function shape(tag, attributes, content = '') {
    const element = document.createElementNS(ns, tag);
    Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
    if (content) element.textContent = content;
    return element;
  }

  const markerId = `${id}-arrow`;
  const marker = shape('marker', {
    id: markerId, viewBox: '0 0 8 8', refX: 7, refY: 4,
    markerWidth: 7, markerHeight: 7, orient: 'auto'
  });
  marker.append(shape('path', { d: 'M0 0 L8 4 L0 8 Z', fill: 'context-stroke' }));
  const defs = shape('defs', {});
  defs.append(marker);
  svg.replaceChildren(defs);

  const position = (values, value) => 58 + (3 - (values.length - 1)) * 23 + values.indexOf(value) * 46;
  pairs.forEach(pair => {
    const [a, b] = pair.split(',');
    svg.append(shape('line', {
      x1: 77, y1: position(left, a), x2: 242, y2: position(right, b),
      'marker-end': `url(#${markerId})`, class: collisions.includes(b) ? 'relations-conflict' : ''
    }));
  });
  [[left, 60, 'A'], [right, 260, 'B']].forEach(([values, x, name]) => {
    svg.append(shape('text', { x, y: 25 }, name));
    values.forEach(value => {
      const y = position(values, value);
      const flagged = x === 260 && (collisions.includes(value) || uncovered.includes(value));
      svg.append(
        shape('circle', { cx: x, cy: y, r: 17, class: flagged ? 'relations-conflict' : '' }),
        shape('text', { x, y, 'dominant-baseline': 'central' }, value)
      );
    });
  });
  svg.setAttribute('aria-label', `A에서 B로의 대응 ${pairs.length ? pairs.map(pair => pair.replace(',', ' → ')).join(', ') : '없음'}`);
}

function renderPairs(pairs) {
  drawRelationDiagram('pairs-diagram', domain, letters.slice(0, 3), pairs);
  relationElement('pairs-result').textContent = `R = ${formatPairs(pairs)}`;
  return new Set();
}

function showVerdicts(id, verdicts) {
  relationElement(id).replaceChildren(...verdicts.map(([label, violations, explanation]) => {
    const item = document.createElement('p');
    item.className = 'sets-result';
    item.dataset.state = String(!violations.length);
    item.textContent = `${label} · ${violations.length ? `불충족 · ${explanation}` : '충족'}`;
    return item;
  }));
}

function renderEquivalence(pairs) {
  const present = new Set(pairs);
  const reflexive = sameSet.map(value => pairKey(value, value)).filter(pair => !present.has(pair));
  const symmetric = new Set();
  const transitive = new Set();
  let symmetryExample = '';
  let transitivityExample = '';
  pairs.forEach(pair => {
    const [a, b] = pair.split(',');
    const reverse = pairKey(b, a);
    if (!present.has(reverse)) {
      symmetric.add(reverse);
      symmetryExample ||= `(${pair})의 역방향 (${reverse})이 빠짐`;
    }
    sameSet.forEach(c => {
      const next = pairKey(b, c);
      const shortcut = pairKey(a, c);
      if (present.has(next) && !present.has(shortcut)) {
        transitive.add(shortcut);
        transitivityExample ||= `(${pair}), (${next})은 있지만 (${shortcut})이 빠짐`;
      }
    });
  });

  const missing = new Set([...reflexive, ...symmetric, ...transitive]);
  showVerdicts('properties', [
    ['반사성', reflexive, `자기 자신과의 순서쌍 ${formatPairs(reflexive)}이 빠짐`],
    ['대칭성', [...symmetric], symmetryExample],
    ['추이성', [...transitive], transitivityExample]
  ]);

  const output = relationElement('classes');
  if (missing.size) {
    output.textContent = '세 성질을 모두 만족해야 동치관계';
    return missing;
  }
  const ungrouped = new Set(sameSet);
  const groups = [];
  ungrouped.forEach(a => {
    const group = sameSet.filter(b => present.has(pairKey(a, b)));
    group.forEach(b => ungrouped.delete(b));
    groups.push(`{${group.join(', ')}}`);
  });
  output.textContent = `동치관계 · 동치류 ${groups.join(', ')}`;
  return missing;
}

const codomainSize = relationElement('codomain');
const mapping = relationElement('mapping');
const destinations = domain.map(value => {
  const label = document.createElement('label');
  const select = document.createElement('select');
  select.id = `relations-destination-${value}`;
  label.htmlFor = select.id;
  label.append(`f(${value})`, select);
  mapping.append(label);
  return select;
});

function renderFunction() {
  const codomain = letters.slice(0, Number(codomainSize.value));
  const values = destinations.map(select => select.value);
  const preimages = codomain.map(value => domain.filter((a, index) => values[index] === value));
  const collisions = codomain.filter((value, index) => preimages[index].length > 1);
  const uncovered = codomain.filter((value, index) => preimages[index].length === 0);
  const collisionReason = collisions.map(value =>
    `{${preimages[codomain.indexOf(value)].join(', ')}}의 원소가 모두 ${value}에 대응`
  ).join(' · ');
  const uncoveredReason = `{${uncovered.join(', ')}}에 대응하는 입력이 없음`;
  drawRelationDiagram('function-diagram', domain, codomain,
    domain.map((value, index) => pairKey(value, values[index])), collisions, uncovered);
  showVerdicts('function-results', [
    ['단사', collisions, collisionReason],
    ['전사', uncovered, uncoveredReason],
    ['전단사', [...collisions, ...uncovered], '단사와 전사를 모두 만족해야 함']
  ]);
}

function updateCodomain(reset = false) {
  const codomain = letters.slice(0, Number(codomainSize.value));
  destinations.forEach((select, index) => {
    const previous = select.value;
    select.replaceChildren(...codomain.map(value => new Option(value, value)));
    select.value = !reset && codomain.includes(previous) ? previous : codomain[index % codomain.length];
  });
  renderFunction();
}

const resetPairs = createMatrix('pairs-matrix', domain, letters.slice(0, 3), initialPairs, renderPairs);
const resetEquivalence = createMatrix('equivalence-matrix', sameSet, sameSet, parityPairs, renderEquivalence);
relationElement('reset-pairs').addEventListener('click', resetPairs);
relationElement('reset-equivalence').addEventListener('click', resetEquivalence);
relationElement('reset-functions').addEventListener('click', () => {
  codomainSize.value = '3';
  updateCodomain(true);
});
codomainSize.addEventListener('change', () => updateCodomain());
mapping.addEventListener('change', renderFunction);
updateCodomain(true);

panel.addEventListener('lesson-tab-change', event => {
  ['pairs', 'equivalence', 'functions'].forEach((lesson, index) => {
    relationElement(lesson).hidden = event.detail !== `tab-${index}`;
  });
});
