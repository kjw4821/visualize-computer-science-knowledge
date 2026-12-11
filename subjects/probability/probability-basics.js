'use strict';

(() => {
  const panel = document.querySelector('#lesson-panel');
  const faces = [1, 2, 3, 4, 5, 6];
  const even = face => face % 2 === 0;
  const high = face => face >= 4;
  const set = values => values.length ? '{' + values.join(', ') + '}' : '∅';
  const percent = value => new Intl.NumberFormat('ko-KR', {
    style: 'percent', maximumFractionDigits: 2
  }).format(value);
  const get = id => document.getElementById(id);

  function mount(description, title, controls, visual, update, reset) {
    const controlGroup = controls ? `<div class="array-controls">${controls}</div>` : '';
    const section = document.createElement('div');
    section.hidden = Boolean(panel.querySelector('.probability-practice'));
    section.className = 'probability-practice';
    section.innerHTML = `
      <div class="array-concept probability-explanation"><p>${description}</p></div>
      ${reset ? controlGroup : ''}
      <div class="array-visual">
        <div class="visual-heading">
          <h3>${title}</h3>
          ${reset ? '<button type="button" class="reset-button">초기화</button>' : controlGroup}
        </div>
        ${visual}
        <p class="probability-result" role="status"></p>
      </div>`;
    panel.append(section);
    const result = section.querySelector('[role="status"]');
    const render = () => { result.textContent = update(); };
    section.addEventListener('input', render);
    section.querySelector('.visual-heading .reset-button')?.addEventListener('click', () => {
      reset();
      render();
    });
    render();
    return { section, render };
  }

  function blocks(values) {
    return '<div class="probability-blocks">' + values.map(value =>
      '<span class="probability-block">' + value + '</span>'
    ).join('') + '</div>';
  }

  function paint(container, values, selected, inScope = () => true) {
    Array.from(container.children).forEach((block, i) => {
      const value = values[i];
      block.classList.toggle('is-selected', selected(value));
      block.classList.toggle('is-outside', !inScope(value));
    });
  }

  function sampleSpace() {
    const chosen = new Set(faces.filter(even));
    function render() {
      const values = faces.filter(face => chosen.has(face));
      get('sample-space').querySelectorAll('button').forEach((button, i) => {
        button.setAttribute('aria-pressed', String(chosen.has(faces[i])));
      });
      return `A = ${set(values)} · P(A) = ${values.length}/6 = ${percent(values.length / 6)}`;
    }
    const practice = mount(
      '확률 실험은 주사위를 한 번 굴리는 것, 결과는 나온 눈 하나, 표본공간 Ω는 가능한 모든 결과의 집합\n사건 A는 Ω의 부분집합 · 공정한 주사위처럼 결과가 모두 같은 확률이면 P(A) = |A| / |Ω|',
      '공정한 주사위의 표본공간 Ω',
      '',
      '<p>눈을 눌러 사건 A에 넣거나 빼기</p><div id="sample-space" class="probability-blocks">' +
        faces.map(face => `<button type="button" class="probability-block" aria-label="눈 ${face}">${face}</button>`).join('') +
        '</div>',
      render,
      () => { chosen.clear(); faces.filter(even).forEach(face => chosen.add(face)); }
    );
    get('sample-space').querySelectorAll('button').forEach((button, i) => {
      button.addEventListener('click', () => {
        const face = faces[i];
        if (chosen.has(face)) chosen.delete(face);
        else chosen.add(face);
        practice.render();
      });
    });
    return practice.section;
  }

  function operations() {
    const operations = {
      union: { symbol: 'A ∪ B', includes: face => even(face) || high(face), formula: '3/6 + 3/6 − 2/6 = 4/6 · 두 번 센 4와 6을 한 번씩 빼기' },
      intersection: { symbol: 'A ∩ B', includes: face => even(face) && high(face), formula: '2/6 = 1/3 · 두 사건에 모두 속한 눈 세기' },
      complement: { symbol: 'Aᶜ', includes: face => !even(face), formula: '1 − 3/6 = 1/2 · A에 속하지 않는 눈 세기' }
    };
    return mount(
      '합집합은 두 사건 중 하나 이상, 교집합은 두 사건 모두, 여집합은 기준 사건에 속하지 않는 결과의 집합\n덧셈법칙 P(A ∪ B) = P(A) + P(B) − P(A ∩ B)',
      '사건 연산에 포함되는 주사위 눈',
      '<label for="event-operation">사건 연산</label><select id="event-operation"><option value="union">합집합</option><option value="intersection">교집합</option><option value="complement">A의 여집합</option></select>',
      `<table class="probability-operation" aria-label="사건별 주사위 눈과 연산 결과">
        <thead><tr><th scope="col">A</th><th scope="col" id="operation-second">B</th><th scope="col" id="operation-result"></th></tr></thead>
        <tbody id="operation-faces">
          ${faces.map(face => `<tr>
            <td><span class="probability-block">${face}</span></td>
            <td><span class="probability-block">${face}</span></td>
            <td><span class="probability-block is-selected">${face}</span></td>
          </tr>`).join('')}
        </tbody>
      </table>`,
      () => {
        const operation = get('event-operation').value;
        const { symbol, includes, formula } = operations[operation];
        const complement = operation === 'complement';
        get('operation-second').textContent = complement ? 'Ω' : 'B';
        get('operation-result').textContent = symbol;
        Array.from(get('operation-faces').rows).forEach((row, index) => {
          const face = faces[index];
          const membership = [even(face), complement || high(face), includes(face)];
          row.hidden = !membership.some(Boolean);
          Array.from(row.cells).forEach((cell, column) => {
            cell.firstElementChild.hidden = !membership[column];
          });
        });
        return `${symbol} = ${set(faces.filter(includes))} · P(${symbol}) = ${formula}`;
      },
      () => { get('event-operation').value = 'union'; }
    ).section;
  }

  function frequency() {
    const limit = 10000;
    const history = [];
    let hits = 0;
    const practice = mount(
      '공정한 주사위에서 짝수가 나올 이론 확률은 1/2 · 상대도수는 실제 짝수가 나온 횟수를 전체 시행 횟수로 나눈 값\n시행이 쌓여도 상대도수는 오르내릴 수 있음 · 최대 10,000회',
      '짝수가 나온 누적 상대도수',
      [1, 10, 100].map(count => `<button type="button" class="reset-button" data-rolls="${count}">${count}회 굴리기</button>`).join(''),
      `<svg class="probability-chart" viewBox="0 0 420 180" role="img" aria-label="시행 횟수에 따른 짝수 상대도수와 이론 확률">
        <path class="probability-axis" d="M42 12 V148 H404"/>
        <path class="probability-reference" d="M42 80 H404"/>
        <polyline id="frequency-line"/>
        <circle id="frequency-point" r="3.5" visibility="hidden"/>
        <text x="8" y="17">100%</text><text x="14" y="85">50%</text><text x="22" y="152">0%</text>
        <text x="42" y="169">1회</text><text id="frequency-end" x="404" y="169" text-anchor="end"></text>
      </svg><p>보라색 실선은 관측 상대도수 · 점선은 이론 확률 50%</p>`,
      () => {
        const count = history.length;
        const x = index => 42 + 362 * index / Math.max(1, count - 1);
        const y = value => 148 - 136 * value;
        get('frequency-line').setAttribute('points', history.map((value, i) => `${x(i).toFixed(2)},${y(value).toFixed(2)}`).join(' '));
        const point = get('frequency-point');
        point.setAttribute('visibility', count ? 'visible' : 'hidden');
        point.setAttribute('cx', count ? x(count - 1) : 42);
        point.setAttribute('cy', count ? y(history[count - 1]) : 148);
        get('frequency-end').textContent = count > 1 ? `${count.toLocaleString('ko-KR')}회` : '';
        panel.querySelectorAll('[data-rolls]').forEach(button => {
          button.disabled = count + Number(button.dataset.rolls) > limit;
        });
        return `시행 ${count}회 · 짝수 ${hits}회 · 상대도수 ${count ? percent(hits / count) : '시행 후 계산'}`;
      },
      () => { history.length = 0; hits = 0; }
    );
    practice.section.querySelectorAll('[data-rolls]').forEach(button => {
      button.addEventListener('click', () => {
        for (let i = 0; i < Number(button.dataset.rolls); i++) {
          const face = 1 + Math.floor(Math.random() * faces.length);
          hits += Number(even(face));
          history.push(hits / (history.length + 1));
        }
        practice.render();
      });
    });
    return practice.section;
  }

  function conditional() {
    return mount(
      '조건부확률 P(A | B)는 B가 일어났을 때 A가 일어날 확률 · P(B) > 0이면 P(A | B) = P(A ∩ B) / P(B)',
      '조건을 적용한 주사위 결과',
      '<label><input type="checkbox" id="condition-enabled"> B가 일어났다고 가정</label>',
      '<p>A = 짝수 눈 · B = 4 이상</p><div id="conditional-faces">' + blocks(faces) + '</div>',
      () => {
        const conditioned = get('condition-enabled').checked;
        const scope = conditioned ? high : () => true;
        paint(get('conditional-faces').firstElementChild, faces, face => scope(face) && even(face), scope);
        return conditioned
          ? '조건을 만족하는 눈 {4, 5, 6} 중 짝수 {4, 6} · P(A | B) = (2/6) ÷ (3/6) = 2/3'
          : '전체 눈 6개 중 짝수 {2, 4, 6} · P(A) = 3/6 = 1/2';
      }
    ).section;
  }

  function independence() {
    const outcomes = ['앞·앞', '앞·뒤', '뒤·앞', '뒤·뒤'];
    return mount(
      '곱셈법칙 P(A ∩ B) = P(B) × P(A | B) · 독립이면 P(A ∩ B) = P(A) × P(B)',
      '공정한 동전을 독립적으로 두 번 던진 결과',
      '<label for="coin-event">사건 B</label><select id="coin-event"><option value="second">두 번째가 앞면</option><option value="both">두 번 모두 앞면</option></select>',
      '<p>A = 첫 번째가 앞면 · 진한 칸은 A와 B에 모두 속한 결과 · 흐린 칸은 B 밖의 결과</p><div id="coin-outcomes">' + blocks(outcomes) + '</div>',
      () => {
        const independent = get('coin-event').value === 'second';
        const condition = independent ? ['앞·앞', '뒤·앞'] : ['앞·앞'];
        paint(get('coin-outcomes').firstElementChild, outcomes, value => value === '앞·앞', value => condition.includes(value));
        return independent
          ? 'P(A | B) = 1/2 = P(A) · P(A ∩ B) = 1/2 × 1/2 = 1/4 · 독립'
          : 'P(A | B) = 1, P(A) = 1/2 · P(A ∩ B) = 1/4 × 1 = 1/4 · 종속';
      }
    ).section;
  }

  function bayes() {
    const inputs = [
      { id: 'box-a', label: '상자 A 선택', value: 60 },
      { id: 'red-a', label: 'A에서 빨강', value: 30 },
      { id: 'red-b', label: 'B에서 빨강', value: 50 }
    ];
    return mount(
      '전확률 정리는 빨간 공이 나오는 두 경로의 확률을 합산 · 베이즈 정리는 빨간 공이 나왔다는 조건에서 상자 A를 골랐을 확률을 계산',
      '상자 선택에서 공의 색까지',
      inputs.map(({ id, label, value }) =>
        `<label for="${id}">${label} <output id="${id}-value" for="${id}"></output></label><input id="${id}" type="range" min="0" max="100" step="10" value="${value}">`
      ).join(''),
      '<div id="box-tree"></div>',
      () => {
        const [a, redA, redB] = inputs.map(({ id }) => {
          const value = Number(get(id).value);
          get(id + '-value').value = percent(value / 100);
          return value;
        });
        const b = 100 - a;
        const fromA = a * redA;
        const fromB = b * redB;
        const total = fromA + fromB;
        const branch = (label, chance, red) => `
          <li><strong>상자 ${label} · ${percent(chance / 100)}</strong>
            <ul>
              <li class="probability-red">빨강 · ${percent(red / 100)} → 경로 확률 ${percent(chance * red / 10000)}</li>
              <li>빨강 외 · ${percent((100 - red) / 100)} → 경로 확률 ${percent(chance * (100 - red) / 10000)}</li>
            </ul>
          </li>`;
        get('box-tree').innerHTML = '<strong>상자 하나 선택</strong><ul class="probability-tree">' +
          branch('A', a, redA) + branch('B', b, redB) + '</ul>';
        const totalFormula = `P(빨강) = ${percent(fromA / 10000)} + ${percent(fromB / 10000)} = ${percent(total / 10000)}`;
        return total
          ? `${totalFormula} · P(A | 빨강) = ${percent(fromA / 10000)} ÷ ${percent(total / 10000)} ≈ ${percent(fromA / total)}`
          : `${totalFormula} · 빨강이 나올 확률이 0이므로 P(A | 빨강)은 정의되지 않음`;
      },
      () => { inputs.forEach(({ id, value }) => { get(id).value = value; }); }
    ).section;
  }

  const practices = panel.dataset.lesson === 'events'
    ? [sampleSpace(), operations(), frequency()]
    : [conditional(), independence(), bayes()];
  panel.addEventListener('lesson-tab-change', ({ detail }) => {
    practices.forEach((practice, i) => { practice.hidden = detail !== 'tab-' + i; });
  });
})();
