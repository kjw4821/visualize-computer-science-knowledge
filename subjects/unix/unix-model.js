'use strict';

const unixHome = '/home/student';
function unixFiles() {
  return new Map([
    ['/', null], ['/etc', null], ['/usr', null], ['/home', null],
    [unixHome, null], [unixHome + '/docs', null], [unixHome + '/src', null],
    [unixHome + '/docs/memo.txt', 'Hello Unix'], [unixHome + '/src/main.c', 'int main(void) { return 0; }']
  ]);
}
function unixWalk(files, cwd, input) {
  const path = input.replace(/^~(?=\/|$)/, unixHome);
  let current = path.startsWith('/') ? '/' : cwd;
  const visited = [current];
  const parts = path.split('/').filter(Boolean);
  for (const [index, part] of parts.entries()) {
    if (part === '..') current = unixParent(current);
    else if (part !== '.') current = current.replace(/\/$/, '') + '/' + part;
    if ((index < parts.length - 1 || path.endsWith('/')) && files.get(current) !== null) {
      throw new Error('탐색할 수 없는 디렉터리 · ' + current);
    }
    visited.push(current);
  }
  return visited;
}
function unixParent(path) {
  return path.slice(0, path.lastIndexOf('/')) || '/';
}
function unixCommand(files, cwd, line) {
  const [command, ...args] = line.trim().split(/\s+/);
  const counts = { pwd: [0], ls: [0, 1], cd: [0, 1], cat: [1], mkdir: [1], touch: [1], cp: [2], mv: [2], rm: [1] };
  if (!Object.hasOwn(counts, command)) throw new Error('지원하지 않는 명령어');
  const long = command === 'ls' && args[0] === '-l';
  if (long) args.shift();
  if (!counts[command].includes(args.length) || args.some(arg => arg.startsWith('-'))) throw new Error('인자 또는 옵션을 확인하세요');
  const target = args.length ? unixWalk(files, cwd, args[0]).at(-1) : command === 'cd' ? unixHome : cwd;
  const exists = files.has(target);
  const content = files.get(target);
  if (command === 'pwd') return {cwd, target, output: cwd};
  if (command === 'cd' || command === 'ls') {
    if (content !== null) throw new Error('디렉터리를 찾을 수 없음 · ' + target);
    if (command === 'cd') return {cwd: target, target, output: ''};
    const children = [...files.keys()].filter(key => key !== target && unixParent(key) === target).sort();
    return {cwd, target, children, output: children.map(key => {
      const name = key.split('/').at(-1);
      return long ? (files.get(key) === null ? 'd  디렉터리  ' : '-  일반 파일  ') + name : name;
    }).join(long ? '\n' : '  ')};
  }
  if (command === 'mkdir' || command === 'touch') {
    if (files.get(unixParent(target)) !== null || args[0].endsWith('/')) throw new Error('생성할 파일 또는 디렉터리 경로를 확인하세요');
    if (exists && (command === 'mkdir' || content === null)) throw new Error('이미 존재하는 경로 · ' + target);
    if (!exists) files.set(target, command === 'mkdir' ? null : '');
    return {cwd, target, output: exists ? '파일 유지 · 시간 정보는 모형에서 생략' : '생성 · ' + target};
  }
  if (!exists || content === null) throw new Error('일반 파일을 찾을 수 없음 · ' + target);
  if (command === 'cat') return {cwd, target, output: content};
  if (command === 'rm') {
    files.delete(target);
    return {cwd, target: unixParent(target), output: '삭제 · ' + target};
  }
  let destination = unixWalk(files, cwd, args[1]).at(-1);
  if (files.get(destination) === null) destination = destination.replace(/\/$/, '') + '/' + target.split('/').at(-1);
  if (files.get(unixParent(destination)) !== null || files.has(destination)) throw new Error('대상 경로가 이미 존재하거나 상위 디렉터리가 없음');
  files.set(destination, content);
  if (command === 'mv') files.delete(target);
  return {cwd, target: destination, output: destination};
}

if (typeof module !== 'undefined') module.exports = { unixFiles, unixWalk, unixCommand };