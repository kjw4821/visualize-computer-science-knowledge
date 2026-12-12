'use strict';

const streams = ['표준 입력', '표준 출력', '표준 오류'];
const devices = ['키보드', '터미널', '터미널'];
function routes(targets, active) {
  return [heading('프로세스', '방향', '연결 대상'), ...targets.map((target,i) =>
    ['fd '+i+' · '+(streams[i] || '임시'), [i===0?'← read':i===3?'↔ open':'write →',active===i?'active':'head'],[target,active===i?'ok':'']])];
}

systemLesson(0,'0은 입력, 1은 출력, 2는 오류 전용 번호입니다. 기본적으로 출력과 오류는 같은 터미널에 표시됩니다. 입력은 줄바꿈을 생략한 영문·숫자 1~4자로 가정합니다',
  '표준 스트림의 흐름',wordField('text','키보드 입력','UNIX'),({text})=>{
    const s = scenario(`char buf[32];
int n = read(0, buf, 32);
write(1, buf, n);
write(2, "Error!", 6);`);
    function add(i,msg) {
      s.add(i,msg,[...routes(devices,i-1),heading('키보드','버퍼','터미널'),
        [text,[i>0?text:'—',i===1?'incoming ok':''],[i<2?'—':text+(i===3?'Error!':''),i===3?'bad':i===2?'ok':'']]]);
    }
    add(-1,'');
    add(1,'read 반환값 '+text.length+' · 입력을 버퍼에 복사');
    add(2,'write 반환값 '+text.length+' · fd 1로 출력');
    add(3,'write 반환값 6 · fd 2로 같은 터미널에 오류 출력');
    return s;
  });

const commands = ['cat < input.txt','echo Hello > output.txt','echo Hello >> output.txt','ls missing 2> error.txt','cmd > output.txt 2>&1'];
systemLesson(1,'셸은 프로그램을 실행하기 전에 dup2로 연결을 바꿉니다. >는 파일을 비우고 >>는 끝에 추가합니다. 예시에서는 출력의 줄바꿈과 오류 문구를 단순화합니다',
  '파일 디스크립터 연결 변경',choice('cmd','명령',commands),({cmd})=>{
    const mode = commands.indexOf(cmd);
    const input = mode===0, append = mode===2, both = mode===4;
    const fd = input?0:mode===3?2:1;
    const file = input?'input.txt':fd===2?'error.txt':'output.txt';
    const flags = input?'O_RDONLY':'O_WRONLY | O_CREAT | '+(append?'O_APPEND':'O_TRUNC')+', 0644';
    const s = scenario([`int f = open("${file}", ${flags});`,`dup2(f, ${fd});`,'close(f);',
      ...(both?['dup2(1, 2);']:[]),
      ...(input?['char buf[8];','int n = read(0, buf, 8);','write(1, buf, n);']:fd===2?['write(2, "Error", 5);']:['write(1, "Hello", 5);']),
      ...(both?['write(2, "Error", 5);']:[])].join('\n'));
    const targets = [...devices];
    let content = input?'UNIX':'OLD', terminal='—';
    function show(i,msg,active) {
      s.add(i,msg,[...routes(targets,active),heading(file,'터미널 출력'),[content||'빈 파일',terminal]]);
    }
    show(-1,'');
    targets.push(file);
    if (!input && !append) content='';
    show(0,'open 반환값 3 · '+(input?'읽기 전용':append?'기존 내용 유지':'기존 내용 삭제'),3);
    targets[fd]=file;
    show(1,'dup2 반환값 '+fd+' · fd 3과 같은 열린 파일 항목 참조',fd);
    targets.pop();
    show(2,'close 반환값 0 · 임시 fd 3만 해제',fd);
    if (both) {
      targets[2]=file;
      show(3,'dup2 반환값 2 · 표준 출력과 오류가 위치까지 공유',2);
    }
    if (input) {
      show(4,'read 반환값 4 · 버퍼에 UNIX 저장',0);
      terminal=content;
      show(5,'write 반환값 4 · 터미널에 UNIX 출력',1);
    } else {
      content+=fd===2?'Error':'Hello';
      show(both?4:3,'write 반환값 5 · '+file+'에 기록',fd);
      if (both) {
        content+='Error';
        show(5,'write 반환값 5 · 표준 출력 뒤에 오류 기록',2);
      }
    }
    return s;
  });

systemLesson(2,'pipe는 여기서 부모와 자식이 사용하고 FIFO는 독립된 두 프로세스가 같은 경로로 엽니다. 읽기를 먼저 요청합니다. 학습용 버퍼는 8칸이며 가득 차면 추가 쓰기가 대기합니다',
  '파이프 버퍼와 EOF',choice('kind','방식',['pipe','FIFO'])+wordField('word','전송 문자열','DATA')+
  integer('size','읽을 바이트 수',1,8,2)+choice('fill','전송량',['한 번 전송','버퍼 채운 뒤 추가 쓰기']),({kind,word,size,fill})=>{
    const fifo = kind==='FIFO', full=fill!=='한 번 전송';
    const first = full ? word.repeat(8).slice(0,8) : word;
    const sender=fifo?'A':'부모', receiver=fifo?'B':'자식';
    const s = scenario([...(fifo?['mkfifo("channel", 0600);','// A와 B가 각각 열기','int w = open("channel", O_WRONLY);','int r = open("channel", O_RDONLY);']:
      ['int fd[2]; pipe(fd);','pid_t pid = fork();','if (pid) close(fd[0]);','else close(fd[1]);']),
      '// 수신 측','char buf[8];',`while (read(${fifo?'r':'fd[0]'}, buf, ${size}) > 0) { }`,
      '// 송신 측',`write(${fifo?'w':'fd[1]'}, "${first}", ${first.length});`,
      ...(full?[`write(${fifo?'w':'fd[1]'}, "X", 1);`]:[]),`close(${fifo?'w':'fd[1]'});`].join('\n'));
    let buffer='', received='', closed=false;
    function show(i,msg,waiting='') {
      s.add(i,msg,[heading(sender+' · 송신',fifo?'FIFO · channel':'익명 파이프',receiver+' · 수신'),
        [[closed?'닫힘':waiting==='w'?'쓰기 대기':i<2?'—':'쓰기 →',waiting==='w'?'wait':''],
          [buffer.length+' / 8',buffer.length===8?'wait':''],
          [waiting==='r'?'읽기 대기':i<3?'—':msg.includes('EOF')?'EOF':'→ 읽기',waiting==='r'?'wait':'']],
        Array.from({length:8},(_,j)=>[buffer[j]||'·',buffer[j]?'active':'off']),
        heading('전송 데이터','누적 수신'),[first+(full?'X':''),[received||'—',received?'ok':'']]]);
    }
    show(-1,'');
    show(0,fifo?'mkfifo 반환값 0 · 경로 생성':'pipe 반환값 0 · 읽기 끝 3, 쓰기 끝 4 생성');
    if (!fifo) show(1,'fork · 부모와 자식이 양쪽 끝을 상속');
    show(2,fifo?'A의 open은 읽기 쪽이 열릴 때까지 대기':'부모가 읽기 끝 해제',fifo?'w':'');
    show(3,fifo?'B가 읽기 쪽을 열어 양쪽 open 완료':'자식이 쓰기 끝 해제 · 부모만 쓰기 가능');
    show(6,'쓰기 끝이 열려 있고 버퍼가 비어 있어 read 대기','r');
    buffer=first;
    show(8,'write 반환값 '+first.length+' · 대기 중인 읽기 진행 가능');
    function read() {
      const part=buffer.slice(0,+size);
      received+=part;
      buffer=buffer.slice(+size);
      show(6,`read 반환값 ${part.length} · ${part} 수신`);
    }
    if (full) {
      show(9,'빈칸이 없어 추가 1바이트 쓰기 대기','w');
      read();
      buffer+='X';
      show(9,'공간 확보 · 대기 중인 write가 1 반환');
    }
    closed=true;
    show(full?10:9,'close 반환값 0 · 남은 데이터는 계속 읽기 가능');
    while (buffer) read();
    show(6,'쓰기 끝이 모두 닫히고 버퍼가 비어 read 반환값 0 · EOF');
    return s;
  });
