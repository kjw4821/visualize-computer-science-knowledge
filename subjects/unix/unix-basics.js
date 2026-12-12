'use strict';

const practice = document.querySelector('#unix-practice');
const lessons = [];
function lesson(description, title, markup) {
  const section = document.createElement('section');
  section.innerHTML = '<p class="array-concept">' + description + '</p><div class="unix-card"><h3>' + title + '</h3>' + markup + '</div>';
  practice.append(section);
  lessons.push(section);
  return selector => section.querySelector(selector);
}
function drawTree(element, files, selected = [], chooseDirectory) {
  function branch(path) {
    const li = document.createElement('li');
    const clickable = chooseDirectory && files.get(path) === null;
    const label = document.createElement(clickable ? 'button' : 'span');
    if (clickable) {
      label.type = 'button';
      label.onclick = () => chooseDirectory(path);
    }
    label.textContent = (path.split('/').at(-1) || '/') + (path !== '/' && files.get(path) === null ? '/' : '');
    if (selected.includes(path)) label.className = 'unix-current';
    li.append(label);
    const children = [...files.keys()].filter(key => key !== path && unixParent(key) === path).sort();
    if (children.length) {
      const list = document.createElement('ul');
      list.append(...children.map(branch));
      li.append(list);
    }
    return li;
  }
  element.replaceChildren(branch('/'));
}
function playback(description, title, input, visual, build, draw) {
  const get = lesson(description, title, `
    <form class="array-controls">${input}<button type="submit" class="reset-button unix-primary" id="start">시작</button></form>
    ${visual}<p id="error" hidden>경로를 확인하세요</p>
    <div id="feedback" aria-live="polite"><strong id="code"></strong><br><strong id="description"></strong></div>
    <div id="controls" class="unix-controls">
      <button type="button" id="prev">이전</button><span id="step"></span><button type="button" id="next">다음</button>
      <span id="mode"></span><label><input id="auto" type="checkbox" checked> 자동 진행</label>
      <div id="progress" class="step-progress"></div>
    </div>`);
  const section = lessons.at(-1);
  for (const element of section.querySelectorAll('[id]')) {
    element.dataset.control = element.id;
    element.removeAttribute('id');
  }
  mountDpPlayback({
    get: id => id === 'lesson' ? section : id === 'form' ? get('form') : get('[data-control=' + id + ']'),
    tabId: 'tab-' + (lessons.length - 1),
    validInput: () => true,
    buildSteps: () => {
      const frames = build(get);
      return frames.map((frame, index) => ({...frame, complete: index === frames.length - 1}));
    },
    draw: frame => draw(get, frame)
  });
}
function shellLessons() {
  const layers = ['사용자', '셸', '프로그램', '커널', '하드웨어'];
  const operations = {
    cat: [['open("memo.txt", O_RDONLY)', '파일 열기'], ['read(fd, buf, size)', '파일 내용 읽기'], ['write(1, buf, n)', '표준 출력에 읽은 내용 전달']],
    ls: [['opendir(".")', '현재 디렉터리 열기'], ['readdir(dir)', '디렉터리 항목 읽기'], ['write(1, buf, n)', '표준 출력에 목록 전달']],
    mkdir: [['mkdir("test", mode)', '커널에 test 디렉터리 생성 요청']]
  };
  function commandSteps(get) {
    const command = get('[data-control=example]').value;
    const [name] = command.split(' ');
    return [[0, '$ ' + command, '사용자가 명령을 입력'], [1, command, '셸이 명령과 인자를 구분'],
      [2, name, '외부 프로그램 실행'], ...operations[name].map(([code, message]) => [3, code, message]),
      [1, 'exit', '프로그램 종료 후 셸로 복귀']]
      .map(([layer, code, message], index) => ({layer, code, message, index}));
  }
  playback('셸은 명령과 인자를 해석하고 외부 프로그램을 실행한다. 아래 목록은 명령 처리 과정에서 대표적인 함수 호출을 보여준다.', '명령 처리 흐름',
    '<label>명령어 <select id="example"><option>cat memo.txt</option><option>ls</option><option>mkdir test</option></select></label>',
    '<ol class="unix-flow">' + layers.map(layer => '<li>' + layer + '</li>').join('') + '</ol>' +
    '<ol class="unix-command-steps" aria-label="전체 실행 흐름"></ol>',
    commandSteps, (get, frame) => {
      [...get('.unix-flow').children].forEach((item, index) => item.classList.toggle('unix-current', index === frame?.layer));
      const list = get('.unix-command-steps');
      const command = get('[data-control=example]').value;
      if (list.dataset.command !== command) {
        list.dataset.command = command;
        list.replaceChildren(...commandSteps(get).map(({code}) => {
          const item = document.createElement('li');
          const instruction = document.createElement('code');
          instruction.textContent = code;
          item.append(instruction);
          return item;
        }));
      }
      [...list.children].forEach((item, index) => {
        if (frame && !frame.complete && index === frame.index) item.setAttribute('aria-current', 'step');
        else item.removeAttribute('aria-current');
      });
    });

  {
    const get = lesson('<code>ls -l /home/student</code>에서 <code>ls</code>는 명령, <code>-l</code>은 옵션, 경로는 인자다. 이 가상 터미널은 공백으로 인자를 구분한다. cp·mv·rm은 일반 파일만 처리하며 기존 파일은 덮어쓰지 않는다.', '가상 터미널',
      '<form class="array-controls"><label>명령어 <input id="command" value="pwd" maxlength="160"></label><button type="submit" class="unix-primary">실행</button><button type="button" class="reset-button">초기화</button></form><div class="unix-controls" id="examples"></div><div class="unix-split"><div><strong id="cwd"></strong><ol class="unix-command-steps unix-history" aria-label="명령어 실행 기록" aria-live="polite" tabindex="0"></ol></div><ul class="unix-tree"></ul></div>');
    const historyList = get('.unix-history');
    let files, cwd;
    const reset = () => {
      files = unixFiles();
      cwd = unixHome + '/docs';
      get('#command').value = 'pwd';
      historyList.replaceChildren();
      get('#cwd').textContent = cwd;
      drawTree(get('.unix-tree'), files, [cwd]);
    };
    const execute = line => {
      if (!line.trim()) return;
      historyList.lastElementChild?.removeAttribute('aria-current');
      const entry = document.createElement('li');
      const command = document.createElement('code');
      const output = document.createElement('samp');
      command.textContent = '$ ' + line;
      entry.setAttribute('aria-current', 'true');
      try {
        const result = unixCommand(files, cwd, line);
        cwd = result.cwd;
        drawTree(get('.unix-tree'), files, [cwd, result.target, ...(result.children || [])]);
        output.textContent = result.output;
      } catch (error) {
        output.textContent = '오류 · ' + error.message;
        output.className = 'unix-error';
      }
      entry.append(command);
      if (output.textContent) entry.append(output);
      historyList.append(entry);
      get('#cwd').textContent = cwd;
      historyList.scrollTop = historyList.scrollHeight;
    };
    for (const example of ['pwd', 'ls -l', 'cd ../src', 'mkdir test', 'touch new.txt', 'cat ~/docs/memo.txt', 'cp ~/docs/memo.txt copy.txt', 'mv copy.txt moved.txt', 'rm moved.txt']) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = example;
      button.onclick = () => { get('#command').value = example; execute(example); };
      get('#examples').append(button);
    }
    get('form').onsubmit = event => { event.preventDefault(); execute(get('#command').value); };
    get('.reset-button').onclick = reset;
    reset();
  }
  const files = unixFiles();
  playback('절대 경로는 루트(/), 상대 경로는 현재 위치에서 시작한다. 점 하나(.)는 현재 디렉터리, 두 개(..)는 상위 디렉터리를 가리킨다. 셸은 ~를 홈 경로로 확장한다.', '경로 따라가기',
    '<label>경로 <input id="path" value="../src"></label><label>예시 <select id="paths"><option>../src</option><option>/home/student/src</option><option>~/src</option><option>.</option><option>../missing</option></select></label>',
    '<p>출발 위치 <code>/home/student/docs</code> · 디렉터리를 선택하면 절대 경로와 상대 경로를 표시</p><output></output><ul class="unix-tree"></ul>', get => {
      const input = get('[data-control=path]').value.trim();
      const cwd = unixHome + '/docs';
      try {
        if (!input) throw new Error('이동할 경로를 입력하세요');
        const route = unixWalk(files, cwd, input);
        if (files.get(route.at(-1)) !== null) throw new Error('대상 디렉터리가 없음');
        return route.map((path, index) => ({path, code: 'cd ' + input,
          message: index === route.length - 1 ? '도착 · ' + path : '탐색 중 · ' + path}));
      } catch (error) {
        return [{path: cwd, code: 'cd ' + input, message: error.message + ' · 기존 위치 유지'}];
      }
    }, (get, frame) => {
    const tree = get('.unix-tree');
    const current = frame?.path || unixHome + '/docs';
    tree.querySelector('.unix-current')?.classList.remove('unix-current');
    if (!tree.children.length) drawTree(tree, files, [], destination => {
      const path = get('[data-control=path]');
      const origin = (unixHome + '/docs').split('/').filter(Boolean);
      const target = destination.split('/').filter(Boolean);
      while (origin.length && target.length && origin[0] === target[0]) {
        origin.shift();
        target.shift();
      }
      const relative = [...origin.map(() => '..'), ...target].join('/') || '.';
      path.value = relative;
      path.dispatchEvent(new Event('input', { bubbles: true }));
      get('output').textContent = '절대 경로 ' + destination + ' · 상대 경로 ' + relative;
    });
    const directories = [...files.keys()].filter(path => files.get(path) === null).sort();
    [...tree.querySelectorAll('button')][directories.indexOf(current)]?.classList.add('unix-current');
  });
  const pathLesson = lessons.at(-1);
  pathLesson.querySelector('select').addEventListener('input', event => {
    pathLesson.querySelector('input').value = event.target.value;
  });
}
function permissionLessons() {
  mountFileDiagram(false);
  mountFileDiagram(true);
  {
    const roles = ['소유자', '그룹', '기타'];
    const get = lesson('읽기(r), 쓰기(w), 실행(x)에 각각 4·2·1을 더해 사용자별 8진수 한 자리를 만든다. 디렉터리에서 x는 탐색 권한이며, 항목 생성·삭제·이름 변경에는 보통 w와 x가 함께 필요하다.', '권한 계산기',
      '<form><div class="array-controls"><label>8진수 <input id="octal" inputmode="numeric" maxlength="3" value="754"></label><label>사용자 <select>' +
      roles.map(role => '<option>' + role + '</option>').join('') + '</select></label><label>종류 <select><option>일반 파일</option><option>디렉터리</option></select></label><button type="reset" class="reset-button">초기화</button></div>' +
      `<div class="file-scroll">
        <table class="permission-grid" aria-label="사용자별 권한 설정">
          <thead><tr><th>사용자</th><th>읽기 r (4)</th><th>쓰기 w (2)</th><th>실행 x (1)</th><th>합계</th></tr></thead>
          <tbody>${roles.map(name => `<tr><th scope="row">${name}</th>
            ${['읽기', '쓰기', '실행'].map(bit => `<td><label><input type="checkbox" aria-label="${name} ${bit}"></label></td>`).join('')}
            <td class="permission-digit"></td></tr>`).join('')}</tbody>
        </table>
      </div></form>
      <p role="status"></p>
      <dl class="file-details"><div><dt>문자 표기</dt><dd><code id="mode-result"></code></dd></div>
        <div><dt>권한 변경 명령</dt><dd><code id="mode-command"></code></dd></div></dl>
      <h4 class="permission-title"></h4><ul class="permission-results" aria-live="polite"></ul>`);
    const rows = get('tbody').rows;
    const octal = get('#octal');
    const [role, kind] = get('form').querySelectorAll('select');
    const checks = [...get('form').querySelectorAll('[type=checkbox]')];
    function draw(mode) {
      const digits = [...mode].map(Number);
      checks.forEach((input, index) => { input.checked = Boolean(digits[Math.floor(index / 3)] & (4 >> (index % 3))); });
      const directory = kind.selectedIndex === 1;
      const symbolic = checks.map((input, index) => input.checked ? 'rwx'[index % 3] : '-').join('');
      digits.forEach((digit, index) => {
        rows[index].classList.toggle('selected', index === role.selectedIndex);
        rows[index].lastElementChild.textContent = digit;
      });
      get('#mode-result').textContent = (directory ? 'd' : '-') + symbolic;
      get('#mode-command').textContent = 'chmod ' + mode + (directory ? ' docs' : ' memo.txt');
      get('.permission-title').textContent = roles[role.selectedIndex] + ' · ' + (directory ? '디렉터리' : '일반 파일') + ' 접근 권한';
      const current = digits[role.selectedIndex];
      const actions = directory ? [['목록 조회', 4], ['항목 생성·삭제·이름 변경', 3], ['탐색 및 내부 항목 접근', 1]] : [['읽기', 4], ['쓰기', 2], ['실행', 1]];
      get('ul').replaceChildren(...actions.map(([action, mask]) => {
        const item = document.createElement('li');
        const allowed = (current & mask) === mask;
        item.textContent = action + ' · ' + (allowed ? '허용' : '거부');
        item.className = allowed ? 'unix-allowed' : 'unix-denied';
        return item;
      }));
    }
    let mode = '754';
    get('form').onsubmit = event => event.preventDefault();
    get('form').oninput = event => {
      if (event.target === octal) {
        const valid = /^[0-7]{3}$/.test(octal.value);
        octal.setAttribute('aria-invalid', String(!valid));
        get('[role=status]').textContent = valid ? '' : '0~7 숫자 세 자리를 입력하세요 · 이전 결과 유지';
        if (!valid) return;
        mode = octal.value;
      } else if (checks.includes(event.target)) {
        mode = [0, 3, 6].map(start => checks.slice(start, start + 3).reduce((sum, input, index) => sum + (input.checked ? 4 >> index : 0), 0)).join('');
        octal.value = mode;
        octal.setAttribute('aria-invalid', 'false');
        get('[role=status]').textContent = '';
      }
      draw(mode);
    };
    get('form').onreset = event => {
      event.preventDefault();
      octal.value = mode = '754';
      role.selectedIndex = kind.selectedIndex = 0;
      octal.setAttribute('aria-invalid', 'false');
      get('[role=status]').textContent = '';
      draw(mode);
    };
    draw(mode);
  }
}

if (practice.dataset.lesson === 'shell') shellLessons();
else permissionLessons();
function showLesson(index) {
  lessons.forEach((section, position) => { section.hidden = position !== index; });
}
panel.addEventListener('lesson-tab-change', event => showLesson(Number(event.detail.slice(4))));
showLesson(0);
