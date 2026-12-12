'use strict';

function mountFileDiagram(links) {
  const actions = links
    ? ['하드 링크 생성', '심볼릭 링크 생성', '이름 변경', '내용 수정', '삭제']
    : ['파일 생성', '이름 변경', '내용 수정', '크기 증가', '삭제'];
  const get = lesson(links
    ? '하드 링크는 같은 inode를 공유한다. 심볼릭 링크는 별도 inode에 대상 경로를 기록한다. 경로 저장 공간은 한 블록으로 단순화했다.'
    : '파일 이름은 inode를 가리키고 inode는 데이터 블록의 위치를 기록한다. 블록 하나는 4KB이며 각 블록의 글자는 내용을 나타내는 예시다.',
    '파일 시스템 구조', `
    <form class="array-controls">
      <label>연산<select class="operation">${actions.map(action => '<option>' + action + '</option>').join('')}</select></label>
      <label>대상 파일<select class="target"></select></label>
      <label class="argument"><span>새 이름</span><input maxlength="8" required></label>
      <button class="unix-primary">실행</button>
      <button type="button" class="reset-button">초기화</button>
    </form>
    <p class="file-status" role="status"></p>
    <div class="file-scroll"><div class="file-map">
      <div>디렉터리</div><div>inode 테이블</div><div>데이터 블록</div>
      <svg viewBox="0 0 720 360" aria-hidden="true"></svg>
    </div></div>
    <dl class="file-details"></dl>
    <small>열린 파일이 없는 예시 · 마지막 하드 링크를 삭제하면 inode와 블록을 반환</small>`);
  const names = new Map();
  const nodes = new Map();
  const action = get('.operation');
  const target = get('.target');
  const input = get('input');
  const board = get('.file-map');
  const svg = get('svg');
  const marker = links ? 'link-arrow' : 'file-arrow';
  const capacity = 4;
  const blockCount = 8;
  let selected;
  let added;

  function create(name, id, blocks, path = null) {
    nodes.set(id, {blocks, path, content: name});
    names.set(name, id);
  }
  function resolve(name) {
    const node = nodes.get(names.get(name));
    return node?.path ? nodes.get(names.get(node.path)) : node;
  }
  function freeBlock() {
    const used = new Set([...nodes.values()].flatMap(node => node.blocks));
    return Array.from({length: blockCount}, (_, i) => i).find(i => !used.has(i));
  }
  function configure() {
    const op = action.value;
    const writing = op === '내용 수정';
    const creating = op === '파일 생성';
    target.disabled = creating || !names.size;
    input.disabled = ['삭제', '크기 증가'].includes(op);
    get('.argument').hidden = input.disabled;
    get('.argument span').textContent = writing ? '블록 내용' : '새 이름';
    input.value = writing ? resolve(selected)?.content ?? '' :
      ['A','B','C','D','E'].find(name => !names.has(name));
    get('.unix-primary').disabled = creating ? names.size >= capacity : !names.size;
  }

  function connect(x, y, endX, endY, state) {
    const line = document.createElementNS(svg.namespaceURI, 'path');
    const mid = (x + endX) / 2;
    line.setAttribute('d', 'M' + x + ' ' + y + ' C' + mid + ' ' + y + ' ' + mid + ' ' + endY + ' ' + endX + ' ' + endY);
    line.setAttribute('class', state);
    line.setAttribute('marker-end', 'url(#' + marker + '-' + state + ')');
    svg.append(line);
  }
  function box(column, y, label, detail, state, name) {
    const element = document.createElement(name ? 'button' : 'div');
    element.className = 'file-box col-' + column + ' ' + state;
    element.style.top = (y + 36) + 'px';
    element.textContent = label;
    if (detail) {
      const small = document.createElement('small');
      small.textContent = detail;
      element.append(small);
    }
    if (name) {
      element.type = 'button';
      element.setAttribute('aria-pressed', String(name === selected));
      element.onclick = () => {
        selected = name;
        added = undefined;
        render('');
        board.querySelector('[aria-pressed=true]').focus({preventScroll: true});
      };
    }
    board.append(element);
  }
  function render(message) {
    target.replaceChildren(...[...names.keys()].map(name => new Option(name, name)));
    target.value = selected ?? '';
    configure();
    get('.file-status').textContent = message || '파일을 선택해 연결된 inode와 블록을 확인하세요';
    board.querySelectorAll('.file-box').forEach(item => item.remove());
    svg.innerHTML = ['idle', 'active', 'fresh'].map((state, i) =>
      '<marker id="' + marker + '-' + state + '" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path fill="' +
      ['#b8abc7','#75439d','#20875c'][i] + '" d="M0 0L6 3L0 6Z"/></marker>').join('');
    const current = names.get(selected);
    const inodeY = id => 45 + (id - 101) * 90;
    const blockY = index => 22.5 + index * 45;
    const entries = [...names];
    for (let i = 0; i < capacity; i++) {
      const [name, id] = entries[i] || [];
      const y = 45 + i * 90;
      const state = name && name === selected ? 'active' : 'idle';
      const path = nodes.get(id)?.path;
      box(0, y, name ? '파일 ' + name : '빈 자리', path ? '경로 → ' + path : '', name ? state : 'empty', name);
      if (name) connect(156, y, 268, inodeY(id), state);
    }
    const blocks = new Map();
    for (let id = 101; id < 101 + capacity; id++) {
      const node = nodes.get(id);
      const state = current === id ? 'active' : 'idle';
      box(1, inodeY(id), '#' + id, node ? '블록 ' + node.blocks.join(', ') : '미할당', node ? state : 'empty');
      for (const index of node?.blocks || []) {
        const color = index === added ? 'fresh' : state;
        blocks.set(index, {color, text: node.path ? '경로 ' + node.path : node.content});
        connect(452, inodeY(id), 562, blockY(index), color);
      }
    }
    for (let i = 0; i < blockCount; i++) {
      const block = blocks.get(i);
      box(2, blockY(i), 'Block ' + i, block?.text ?? '비어 있음', block?.color ?? 'empty');
    }
    const node = nodes.get(current);
    const details = get('.file-details');
    details.replaceChildren();
    if (!node) return;
    const count = entries.filter(([, id]) => id === current).length;
    const info = {파일: selected, inode: '#' + current, 권한: node.path ? 'rwxrwxrwx' : 'rw-r--r--',
      크기: node.path ? new TextEncoder().encode(node.path).length + ' B' : node.blocks.length * 4 + ' KB',
      '링크 수': count, 블록: node.blocks.join(', ')};
    if (node.path) info['경로 참조'] = node.path + (names.has(node.path) ? ' → #' + names.get(node.path) : ' · 대상 없음');
    for (const [key, value] of Object.entries(info)) {
      const group = document.createElement('div');
      const term = document.createElement('dt');
      const data = document.createElement('dd');
      term.textContent = key;
      data.textContent = value;
      group.append(term, data);
      details.append(group);
    }
  }

  function reset() {
    names.clear();
    nodes.clear();
    create('A', 101, [0, 3]);
    if (!links) {
      create('B', 102, [1]);
      create('C', 103, [2, 5]);
    }
    selected = 'A';
    added = undefined;
    action.selectedIndex = 0;
    render('');
  }
  action.onchange = configure;
  target.onchange = () => {
    selected = target.value;
    added = undefined;
    render('');
  };
  get('.reset-button').onclick = reset;
  get('form').onsubmit = event => {
    event.preventDefault();
    const op = action.value;
    const value = input.value.trim();
    const id = names.get(selected);
    const node = nodes.get(id);
    const block = freeBlock();
    const fail = text => { get('.file-status').textContent = text; };
    if (!input.disabled && !value) return fail('값을 입력하세요');
    if (!input.disabled && op !== '내용 수정') {
      if (names.has(value) || ['.', '..'].includes(value) || value.includes('/')) return fail('다른 파일 이름을 입력하세요');
      if (op !== '이름 변경' && names.size >= capacity) return fail('디렉터리 네 자리가 모두 사용 중입니다');
    }
    if (op.includes('링크 생성') && node.path) return fail('일반 파일을 대상으로 선택하세요');
    let message = op + ' 완료';
    added = undefined;
    if (op === '삭제') {
      names.delete(selected);
      if (![...names.values()].includes(id)) {
        nodes.delete(id);
        message = '#' + id + ' 및 블록 ' + node.blocks.join(', ') + ' 반환';
      } else message = '이름 삭제 · 남은 하드 링크가 데이터를 유지합니다';
      selected = [...names.keys()].find(name => nodes.get(names.get(name)).path) ?? names.keys().next().value;
    } else if (op === '내용 수정') {
      const file = resolve(selected);
      if (!file || file.path) return fail('대상 경로에 일반 파일이 없습니다');
      file.content = value;
      if (node.path) selected = node.path;
    } else if (op === '크기 증가') {
      if (block === undefined) return fail('빈 블록이 없습니다');
      node.blocks.push(block);
      added = block;
      message = '블록 ' + block + ' 할당 · 4KB 증가';
    } else {
      if (op === '하드 링크 생성') names.set(value, id);
      else if (op === '이름 변경') {
        names.delete(selected);
        names.set(value, id);
        message = '이름 변경 · inode #' + id + ' 유지';
      } else {
        if (block === undefined) return fail('빈 블록이 없습니다');
        let next = 101;
        while (nodes.has(next)) next++;
        create(value, next, [block], links ? selected : null);
        added = block;
      }
      if (op !== '하드 링크 생성') selected = value;
    }
    render(message);
  };
  reset();
}
