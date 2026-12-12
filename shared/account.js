'use strict';

(async function mountAccount() {
  const base = new URL('../', document.currentScript.src);
  if (!['http:', 'https:'].includes(base.protocol)) return;

  const page = document.querySelector('.account-page');
  const heading = document.querySelector('main h1');
  const home = new URL('index.html', base);
  const myLearning = new URL('my-learning', base);
  const mode = location.pathname.toLowerCase().replace(/\/$/, '').split('/').pop();
  const registering = mode === 'register';
  const adminPage = page && mode === 'learning-records';
  const personalPage = page && mode === 'my-learning';
  const status = element('p', '', 'account-status');
  status.setAttribute('role', 'status');

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function sitePath(url) {
    const target = new URL(url, location.href);
    if (target.origin !== base.origin || !target.pathname.startsWith(base.pathname)) return '';
    return '/' + target.pathname.slice(base.pathname.length);
  }

  async function request(endpoint, body) {
    const options = body === undefined ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    };
    const response = await fetch(new URL('api/' + endpoint, base), options);
    if (!response.headers.get('Content-Type')?.includes('application/json')) {
      throw new Error('학습 기록 서버에 연결할 수 없습니다');
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }

  function link(label, url, current = false) {
    const anchor = element('a', label);
    anchor.href = url;
    if (current) anchor.setAttribute('aria-current', 'page');
    return anchor;
  }

  function authUrl(endpoint, destination) {
    const url = new URL(endpoint, base);
    if (destination) url.searchParams.set('next', destination);
    return url;
  }

  function button(label) {
    const control = element('button', label);
    control.type = 'button';
    return control;
  }

  function action(control, handler) {
    return async event => {
      event.preventDefault();
      if (control.disabled) return;
      control.disabled = true;
      status.textContent = '';
      try {
        await handler();
      } catch (error) {
        status.textContent = error.message;
      } finally {
        control.disabled = false;
      }
    };
  }

  function authForm(destination) {
    const form = element('form', '', 'account-controls account-form');
    for (const [caption, name, type, autocomplete] of [
      ['아이디', 'username', 'text', 'username'],
      ['비밀번호', 'password', 'password', registering ? 'new-password' : 'current-password'],
    ]) {
      const label = element('label', caption);
      const field = element('input');
      Object.assign(field, { name, type, autocomplete, required: true });
      if (name === 'username') {
        field.maxLength = registering ? 20 : 64;
        if (registering) field.pattern = '[A-Za-z0-9_]{3,20}';
      } else if (registering) {
        field.minLength = 5;
      }
      label.append(field);
      form.append(label);
    }
    const submit = button(registering ? '가입하기' : '로그인');
    submit.type = 'submit';
    form.append(submit);
    form.addEventListener('submit', action(submit, async () => {
      await request(registering ? 'register' : 'login', Object.fromEntries(new FormData(form)));
      location.replace(destination || myLearning);
    }));
    return form;
  }

  async function showAdmin(panel) {
    const { accounts, total } = await request('admin/progress');
    const table = element('table');
    const header = table.createTHead().insertRow();
    for (const title of ['아이디', '권한', '완료 단원']) {
      const cell = element('th', title);
      cell.scope = 'col';
      header.append(cell);
    }
    const rows = table.createTBody();
    for (const summary of accounts) {
      const row = rows.insertRow();
      row.insertCell().textContent = summary.username;
      row.insertCell().textContent = summary.role === 'admin' ? '관리자' : '학습자';
      row.insertCell().textContent = summary.completed + ' / ' + total;
    }
    panel.prepend(table);
  }

  async function showPersonalProgress(panel, lessons) {
    const completed = new Set(await request('progress'));
    const subjects = new Map();
    for (const lesson of lessons) {
      const subject = lesson.id.split('/')[0];
      if (!subjects.has(subject)) subjects.set(subject, []);
      subjects.get(subject).push(lesson);
    }

    const overall = element('section', '', 'learning-overall');
    const count = lessons.filter(lesson => completed.has(lesson.id)).length;
    overall.append(element('h2', '전체 학습 진행률'), progressMeter(count, lessons.length));
    panel.before(overall);

    for (const units of subjects.values()) {
      const count = units.filter(unit => completed.has(unit.id)).length;
      const finished = count === units.length;
      const card = element('section', '', 'learning-subject');
      if (finished) card.classList.add('learning-subject-complete');
      const details = element('details');
      const summary = element('summary', units[0].subjectName);
      summary.append(element('span', finished ? '이수 완료' : count ? '학습 중' : '미학습', 'learning-state'));
      const list = element('ul');
      for (const unit of units) {
        const item = element('li');
        const done = completed.has(unit.id);
        item.append(link(unit.title, new URL(unit.path.slice(1), base)),
          element('span', done ? '완료 ✓' : '미완료', done ? 'account-completed' : ''));
        list.append(item);
      }
      details.append(summary, list);
      card.append(details, progressMeter(count, units.length));
      panel.append(card);
    }
  }

  function progressMeter(count, total) {
    const meter = element('label', '', 'learning-meter');
    const percent = total ? Number((count / total * 100).toFixed(1)) : 0;
    const bar = element('progress');
    bar.max = total || 1;
    bar.value = count;
    meter.append(element('span', count + ' / ' + total + '단원 (' + percent + '%)'), bar);
    return meter;
  }

  if (page) {
    const title = personalPage ? '내 학습 현황' : adminPage ? '사용자별 학습 기록' : registering ? '회원가입' : '로그인';
    heading.textContent = title;
    document.title = title + ' | CS Visual Lab';
    page.querySelector('.account-panel').append(status);
  }

  let session;
  let lessons;
  try {
    [session, lessons] = await Promise.all([request('session'), request('lessons')]);
  } catch (error) {
    if (page) status.textContent = error.message;
    return;
  }

  const { account } = session;
  const idsByPath = new Map(lessons.map(lesson => [lesson.path, lesson.id]));
  const currentPath = sitePath(location.href);
  const currentLesson = idsByPath.get(currentPath);
  const requestedNext = new URLSearchParams(location.search).get('next');
  // Accept only exact catalog paths, never a user-supplied origin or arbitrary route.
  const destination = idsByPath.has(requestedNext) ? new URL(requestedNext.slice(1), base) : null;

  const stylesheet = element('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('shared/account.css', base);
  if (!page) document.head.append(stylesheet);

  const header = document.querySelector('body > header');
  header.classList.add('site-account-header');
  header.querySelector('.brand').textContent = 'CS Visual Lab';
  const nav = element('nav', '', 'account-nav');
  nav.setAttribute('aria-label', '주 메뉴');
  nav.append(link('과목 목록', home, currentPath === '/' || currentPath === '/index.html'));
  if (account) {
    nav.append(link('내 학습 현황', myLearning, Boolean(personalPage)));
    nav.append(element('span', account.username + ' 님', 'account-username'));
    if (account.role === 'admin') {
      nav.append(link('학습 기록', new URL('learning-records', base), Boolean(adminPage)));
    }
    const logout = button('로그아웃');
    logout.addEventListener('click', action(logout, async () => {
      await request('logout', {});
      if (page) location.replace(home);
      else location.reload();
    }));
    nav.append(logout);
  } else {
    const next = currentLesson ? currentPath : destination ? requestedNext : null;
    nav.append(
      link('로그인', authUrl('login', next), Boolean(page && !adminPage && !personalPage && !registering)),
      link('회원가입', authUrl('register', next), Boolean(page && registering))
    );
  }
  header.append(nav);

  if (page) {
    const panel = page.querySelector('.account-panel');
    if (personalPage) {
      if (!account) {
        panel.prepend(link('로그인하고 내 학습 현황 보기', authUrl('login')));
        return;
      }
      page.classList.add('learning-page');
      try {
        await showPersonalProgress(panel, lessons);
      } catch (error) {
        status.textContent = error.message;
      }
    } else if (adminPage) {
      if (account?.role === 'admin') {
        try {
          await showAdmin(panel);
        } catch (error) {
          status.textContent = error.message;
        }
      } else {
        status.textContent = '관리자 계정으로 로그인해 주세요';
      }
    } else if (account) {
      location.replace(destination || myLearning);
    } else {
      if (registering) {
        panel.insertBefore(element('p', '아이디는 영문·숫자·밑줄 3~20자, 비밀번호는 5자 이상'), status);
      }
      panel.insertBefore(authForm(destination), status);
      panel.append(link(
        registering ? '로그인으로 돌아가기' : '회원가입',
        authUrl(registering ? 'login' : 'register', destination ? requestedNext : null)
      ));
    }
    return;
  }

  let lessonControls;
  if (currentLesson) {
    lessonControls = element('div', '', 'account-controls lesson-account-controls');
    heading.after(lessonControls, status);
    if (!account) {
      lessonControls.append(link('학습 완료', authUrl('login', currentPath)));
      return;
    }
  } else {
    heading.after(status);
  }
  if (!account) return;

  try {
    const cards = document.querySelectorAll('.concept-card-link');
    if (!currentLesson && !cards.length) return;
    const completed = new Set(await request('progress'));
    cards.forEach(card => {
      if (!completed.has(idsByPath.get(sitePath(card.href)))) return;
      const badge = card.querySelector('.lesson-ready');
      if (!badge) return;
      badge.classList.add('account-completed');
      badge.textContent = '학습 완료 ✓';
    });
    if (!currentLesson) return;
    function renderCompletion(isComplete) {
      const control = button(isComplete ? '완료 취소' : '학습 완료');
      lessonControls.replaceChildren();
      if (isComplete) {
        lessonControls.append(element('strong', '학습 완료 ✓', 'account-completed'));
        control.classList.add('account-cancel-completion');
      }
      control.addEventListener('click', action(control, async () => {
        await request('progress', { lessonId: currentLesson, completed: !isComplete });
        renderCompletion(!isComplete).focus();
        status.textContent = isComplete ? '학습 완료를 취소했어요' : '학습 기록을 저장했습니다';
      }));
      lessonControls.append(control);
      return control;
    }
    renderCompletion(completed.has(currentLesson));
  } catch (error) {
    status.textContent = error.message;
  }
})();
