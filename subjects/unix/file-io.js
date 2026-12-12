'use strict';

systemLesson(0, 'open은 사용 가능한 가장 작은 파일 디스크립터(fd)를 반환하고 close는 해당 번호를 해제합니다. 0·1·2는 표준 입력·출력·오류에 연결된 상태로 시작합니다',
  '파일 디스크립터와 inode', choice('mode', 'A.txt 접근 모드', ['O_RDONLY','O_WRONLY','O_RDWR']), ({mode}) => {
    const s = scenario(`int a = open("A.txt", ${mode});
int b = open("B.txt", O_RDWR);
close(a);
int c = open("C.txt", O_RDONLY);
close(b);
close(c);`);
    const slots = [null, null];
    function show(line, msg, selected) {
      s.add(line, msg, [
        [['0 stdin','off'],['1 stdout','off'],['2 stderr','off']],
        [['fd','head'],['열린 파일 →','head'],['inode','head']],
        ...slots.map((file,i) => [
          [i+3, selected === i ? 'active' : ''],
          file ? file.mode + '\nOffset 0' : ['비어 있음','off'],
          file ? file.name + '.txt\n' + file.ino : ['—','off']
        ])
      ]);
    }
    show(-1,'');
    function open(line,name,access) {
      const i = slots.indexOf(null);
      slots[i] = {name, mode:access, ino:101+'ABC'.indexOf(name)};
      show(line, `${name}.txt · ${({O_RDONLY:'읽기 전용',O_WRONLY:'쓰기 전용',O_RDWR:'읽기·쓰기'})[access]} · fd ${i+3} ${name==='C'?'재':''}할당`, i);
    }
    function close(line,i) {
      slots[i] = null;
      show(line, `close 반환값 0 · fd ${i+3} 해제, 파일은 유지`, i);
    }
    open(0,'A',mode);
    open(1,'B','O_RDWR');
    close(2,0);
    open(3,'C','O_RDONLY');
    close(4,1);
    close(5,0);
    return s;
  });

const original = 'HELLOWORLD';
function tape(data, offset, start = -1, end = -1, writing = false) {
  const positions = Array.from({length: data.length+1}, (_,i) => i);
  return [
    [[`A.txt · ${data.length} B   /   Offset = ${offset}`,'head']],
    positions.map(i => [i, i === offset ? 'active' : 'head']),
    positions.map(i => [data[i] ?? '끝', i >= start && i < end ? (writing ? 'ok outgoing' : 'ok') : ''])
  ];
}

systemLesson(1, 'ASCII 한 글자를 1바이트로 표시합니다. read와 write는 실제 처리한 바이트 수만큼 위치를 옮깁니다. 파일 끝에서 읽으면 0을 반환합니다',
  '파일과 사용자 버퍼', integer('size','읽을 바이트 수',1,10,5) +
  '<label>쓰기 문자열<input name="word" value="CS" required maxlength="4" pattern="[A-Za-z0-9]{1,4}"></label>', ({size,word}) => {
    const s = scenario(`char buf[10];
int fd = open("A.txt", O_RDWR);
read(fd, buf, ${size});
write(fd, "${word}", ${word.length});
read(fd, buf, ${size});
read(fd, buf, ${size});
close(fd);`);
    let data = original, pos = 0;
    const buffer = Array(10).fill('·');
    function show(line,msg,start = -1) {
      const writing = line === 3;
      s.add(line,msg,[
        ...tape(data,line === 6 ? '—' : pos,start,pos,writing),
        [[writing ? '↑ write · "'+word+'"' : start >= 0 ? '↓ read · '+(pos-start)+' B' : '버퍼 · buf[10]','head']],
        buffer.map((v,i) => [v,!writing && start >= 0 && i < pos-start ? 'ok incoming' : 'off'])
      ]);
    }
    function read(line) {
      const from = pos;
      const bytes = data.slice(pos,pos + Number(size));
      [...bytes].forEach((v,i) => buffer[i] = v);
      pos += bytes.length;
      show(line,bytes ? `read 반환값 ${bytes.length} · ${bytes} 복사, 나머지 버퍼 유지` : 'read 반환값 0 · 파일 끝(EOF)에 도달',from);
    }
    show(-1,'');
    show(1,'open 반환값 3 · 파일 시작 위치에서 읽기·쓰기 가능');
    read(2);
    const start = pos;
    data = data.slice(0,pos) + word + data.slice(pos+word.length);
    pos += word.length;
    show(3,`write 반환값 ${word.length} · 위치 ${start}부터 ${word} 기록`,start);
    read(4);
    read(5);
    show(6,'close 반환값 0 · fd 3 해제');
    return s;
  });

systemLesson(2, 'lseek는 파일 내용은 유지하고 위치만 변경합니다. dup으로 복제한 fd는 열린 파일 항목과 위치를 공유합니다. 별도로 open하면 같은 inode라도 위치는 독립적입니다',
  '파일 위치와 공유', choice('kind','실습',['lseek','dup','open 2회']) +
  choice('base','기준',['SEEK_SET','SEEK_CUR','SEEK_END']) + integer('delta','이동량',-10,10,5),
  ({kind,base,delta}) => {
    const seek = kind === 'lseek', shared = kind === 'dup';
    const s = scenario(`char buf[3];
int a = open("A.txt", O_RDONLY);
${seek ? `read(a, buf, 3);
lseek(a, ${delta}, ${base});` : `int b = ${shared ? 'dup(a)' : 'open("A.txt", O_RDONLY)'};
read(a, buf, 3);
read(b, buf, 2);`}`);
    const a = {pos:0}, b = shared ? a : {pos:0};
    function show(line,msg,offset=a.pos) {
      const rows = tape(original,offset);
      if (line >= 1) {
        rows.push([shared && line>=2 ? 'fd 3 · fd 4' : 'fd 3', '→ Offset '+a.pos, '→ inode 101']);
        if (!seek && !shared && line>=2) rows.push(['fd 4','→ Offset '+b.pos,'→ inode 101']);
      }
      s.add(line,msg,rows);
    }
    show(-1,'');
    show(1,'open 반환값 3 · Offset 0');
    if (!seek) show(2, shared ? 'dup 반환값 4 · fd 3과 위치 공유' : 'open 반환값 4 · 별도의 위치 사용');
    a.pos = 3;
    show(seek?2:3,'fd 3에서 HEL 읽기 · 반환값 3');
    if (seek) {
      const origin = {SEEK_SET:0, SEEK_CUR:a.pos, SEEK_END:original.length}[base];
      const target = origin + Number(delta);
      if (target >= 0) a.pos = target;
      show(3,target < 0 ? '반환값 -1 · 음수 위치로 이동할 수 없어 기존 위치 유지' :
        `${origin} + (${delta}) = ${target} · 새 위치 반환${target>original.length?' · 파일 끝을 넘어도 크기 유지':''}`);
    } else {
      const bytes = original.slice(b.pos,b.pos+2);
      b.pos += 2;
      show(4,`fd 4에서 ${bytes} 읽기 · 반환값 2`,b.pos);
    }
    return s;
  }, fields => {
    for (const input of [fields.base,fields.delta]) input.closest('label').hidden = fields.kind.value !== 'lseek';
  });
