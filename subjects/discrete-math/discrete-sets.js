'use strict';

const setsElement = id => document.getElementById(`sets-${id}`);
const formatSet = values => values.length ? `{${values.join(', ')}}` : '∅';
const referenceSet = [1, 2, 3];
const subsetExamples = { subset: [1, 2], outside: [1, 4], empty: [], equal: referenceSet };

function setChip(label, state = '') {
  const chip = document.createElement('li');
  chip.textContent = label;
  chip.className = 'sets-chip';
  if (state) chip.classList.add(state);
  return chip;
}

function renderSubset() {
  const member = Number(setsElement('member').value);
  const example = subsetExamples[setsElement('subset-example').value];
  const belongs = referenceSet.includes(member);
  const missing = example.filter(value => !referenceSet.includes(value));
  const membership = setsElement('membership');
  membership.textContent = `${member} ${belongs ? '∈' : '∉'} B · ${belongs ? '속함' : '속하지 않음'}`;
  membership.dataset.state = belongs ? 'true' : 'false';
  setsElement('subset-a').textContent = `A = ${formatSet(example)}`;
  setsElement('subset-a-elements').replaceChildren(...example.map(value => {
    const found = referenceSet.includes(value);
    return setChip(`${value} ${found ? '∈' : '∉'} B`, found ? 'sets-true' : 'sets-false');
  }));
  setsElement('subset-b-elements').replaceChildren(...referenceSet.map(value =>
    setChip(String(value), value === member ? 'sets-selected' : '')
  ));

  const result = setsElement('subset-result');
  result.dataset.state = missing.length ? 'false' : 'true';
  if (missing.length) result.textContent = `A ⊈ B · ${missing.join(', ')}은 B에 속하지 않음`;
  else if (!example.length) result.textContent = '∅ ⊆ B · 공집합은 모든 집합의 부분집합';
  else if (example.length === referenceSet.length) result.textContent = 'A ⊆ B · A와 B가 같아도 부분집합';
  else result.textContent = 'A ⊆ B · A의 모든 원소가 B에 속함';
}

const universe = [1, 2, 3, 4, 5, 6];
// Region numbers encode membership: 0 outside, 1 A only, 2 B only, 3 both.
const defaultRegions = [1, 1, 3, 2, 2, 0];
const regions = [...defaultRegions];
const setOperations = {
  union: { formula: 'A ∪ B', regions: [1, 2, 3] },
  intersection: { formula: 'A ∩ B', regions: [3] },
  'a-only': { formula: 'A - B', regions: [1] },
  'b-only': { formula: 'B - A', regions: [2] },
  complement: { formula: 'Aᶜ', regions: [0, 2] }
};
const svgNamespace = 'http://www.w3.org/2000/svg';
const vennRegions = [...setsElement('venn').querySelectorAll('[data-region]')];
const vennTokens = universe.map(value => {
  const token = document.createElementNS(svgNamespace, 'g');
  const circle = document.createElementNS(svgNamespace, 'circle');
  const text = document.createElementNS(svgNamespace, 'text');
  circle.setAttribute('r', '10');
  text.textContent = value;
  token.append(circle, text);
  setsElement('venn-elements').append(token);
  return token;
});

function renderOperations() {
  const operation = setOperations[setsElement('operation').value];
  const current = Number(setsElement('venn-element').value) - 1;
  setsElement('in-a').checked = Boolean(regions[current] & 1);
  setsElement('in-b').checked = Boolean(regions[current] & 2);
  const contents = universe.filter((value, index) => operation.regions.includes(regions[index]));
  const groupCounts = [0, 0, 0, 0];
  const groupCenters = [0, 99, 241, 170];

  vennRegions.forEach(region => {
    region.classList.toggle('sets-highlight', operation.regions.includes(Number(region.dataset.region)));
  });
  vennTokens.forEach((token, index) => {
    const region = regions[index];
    const slot = groupCounts[region]++;
    const x = region === 0 ? 85 + slot * 34 : groupCenters[region] + (slot % 2 ? 12 : -12);
    const y = region === 0 ? 202 : 73 + Math.floor(slot / 2) * 32;
    token.style.transform = `translate(${x}px, ${y}px)`;
    token.classList.toggle('sets-token-selected', index === current);
    token.classList.toggle('sets-token-result', operation.regions.includes(region));
  });

  const a = universe.filter((value, index) => regions[index] & 1);
  const b = universe.filter((value, index) => regions[index] & 2);
  const given = `U = ${formatSet(universe)} · A = ${formatSet(a)} · B = ${formatSet(b)}`;
  const result = `${operation.formula} = ${formatSet(contents)}`;
  setsElement('venn-sets').textContent = given;
  setsElement('venn-description').textContent = `${given} · ${result}`;
  setsElement('operation-result').textContent = result;
}

function changeMembership() {
  const current = Number(setsElement('venn-element').value) - 1;
  regions[current] = Number(setsElement('in-a').checked) + 2 * Number(setsElement('in-b').checked);
  renderOperations();
}

function renderPowerSelection() {
  const selected = [...setsElement('power-choices').querySelectorAll('input:checked')].map(input => Number(input.value));
  const label = formatSet(selected);
  setsElement('power-groups').querySelectorAll('.sets-chip').forEach(chip => {
    const active = chip.dataset.subset === label;
    chip.classList.toggle('sets-selected', active);
    chip.textContent = active ? `${label} · 선택됨` : chip.dataset.subset;
  });
  setsElement('power-result').textContent = `선택한 부분집합 · ${label}`;
}

function renderPowerSet() {
  const size = Number(setsElement('power-size').value);
  const values = referenceSet.concat(4).slice(0, size);
  const choices = setsElement('power-choices');
  choices.replaceChildren(...values.map(value => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = value;
    label.append(input, String(value));
    return label;
  }));
  if (!size) choices.textContent = 'A는 공집합';

  const groups = Array.from({ length: size + 1 }, () => []);
  const total = 2 ** size;
  for (let mask = 0; mask < total; mask++) {
    const subset = values.filter((value, index) => mask & (1 << index));
    groups[subset.length].push(subset);
  }
  setsElement('power-groups').replaceChildren(...groups.map((subsets, count) => {
    const group = document.createElement('div');
    const heading = document.createElement('h4');
    const list = document.createElement('ul');
    heading.textContent = `원소 ${count}개 (집합 ${subsets.length}개)`;
    list.className = 'sets-chips';
    list.append(...subsets.map(subset => {
      const label = formatSet(subset);
      const chip = setChip(label);
      chip.dataset.subset = label;
      return chip;
    }));
    group.append(heading, list);
    return group;
  }));
  setsElement('power-total').textContent = size
    ? `A = ${formatSet(values)} · 부분집합 2^${size} = ${total}개`
    : '𝒫(∅) = {∅} · 부분집합 2⁰ = 1개';
  renderPowerSelection();
}

const setsLessons = ['subsets', 'operations', 'power'];
panel.addEventListener('lesson-tab-change', event => {
  setsLessons.forEach((lesson, index) => {
    setsElement(lesson).hidden = event.detail !== `tab-${index}`;
  });
});

setsElement('member').addEventListener('change', renderSubset);
setsElement('subset-example').addEventListener('change', renderSubset);
setsElement('subset-reset').addEventListener('click', () => {
  setsElement('member').value = '2';
  setsElement('subset-example').value = 'subset';
  renderSubset();
});
setsElement('operation').addEventListener('change', renderOperations);
setsElement('venn-element').addEventListener('change', renderOperations);
setsElement('in-a').addEventListener('change', changeMembership);
setsElement('in-b').addEventListener('change', changeMembership);
setsElement('operation-reset').addEventListener('click', () => {
  regions.splice(0, regions.length, ...defaultRegions);
  setsElement('operation').value = 'union';
  setsElement('venn-element').value = '3';
  renderOperations();
});
setsElement('power-size').addEventListener('change', renderPowerSet);
setsElement('power-choices').addEventListener('change', renderPowerSelection);
setsElement('power-reset').addEventListener('click', () => {
  setsElement('power-size').value = '3';
  renderPowerSet();
});

renderSubset();
renderOperations();
renderPowerSet();
