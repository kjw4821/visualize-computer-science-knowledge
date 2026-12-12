'use strict';

function pair(parent,child) {
  return [[['부모 · PID 100','head'],['자식 · PID 101','head']], [parent,child]];
}

systemLesson(0, 'fork는 부모에게 자식 PID를, 자식에게 0을 반환합니다. 두 프로세스의 변수는 독립적이지만 상속된 fd는 같은 열린 파일 항목을 참조합니다. 실제 실행 순서는 정해져 있지 않습니다',
  '프로세스 분기',choice('order','실행 순서',['부모 우선','자식 우선']), ({order}) => {
    const s = scenario(`int x = 10;
pid_t pid = fork();
if (pid == 0) {
    x += 5;
} else if (pid > 0) {
    x += 10;
}`);
    let parent = 10, child = 10;
    function show(line,msg) {
      if (line<1) {
        s.add(line,msg,[['PID 100 · x = '+(line<0?'?':10)],['fd 3 → A.txt']]);
        return;
      }
      s.add(line,msg,[
        [['PID 100 · fork()','head']],
        ['↙ 부모 유지','↘ 자식 생성'],
        ...pair(['pid = 101\nx = '+parent,line===5?'active':''],['PPID = 100 · pid = 0\nx = '+child,line===3?'ok':'']),
        ['fd 3 ↘','↙ fd 3'],['A.txt · 열린 파일 항목 1개']
      ]);
    }
    show(-1,'');
    show(0,'지역 변수 x에 10 저장');
    show(1,'두 프로세스가 각각 x = 10에서 시작');
    for (const who of order==='부모 우선' ? ['부모','자식'] : ['자식','부모']) {
      if (who==='부모') {
        parent += 10;
        show(5,'부모의 x만 20으로 변경');
      } else {
        child += 5;
        show(3,'자식의 x만 15로 변경');
      }
    }
    return s;
  });

systemLesson(1, 'exec 계열 호출은 현재 프로세스의 프로그램을 교체합니다. 성공하면 PID가 유지되고 기존 코드로 돌아오지 않습니다. 실패하면 기존 프로그램에서 다음 줄을 실행합니다',
  '프로그램 이미지 교체',choice('result','exec 결과',['성공','실패']), ({result}) => {
    const success = result==='성공';
    const path = success ? '/bin/ls' : '/missing/ls';
    const s = scenario(`pid_t pid = fork();
if (pid == 0) {
    execl("${path}", "ls", "-l", (char *)NULL);
    perror("exec");
    _exit(1);
}`);
    function show(line,msg,replaced=false) {
      const state = replaced ? 'ok' : line>=2 ? 'bad' : '';
      s.add(line,msg,[
        ...pair('main',line<0?['생성 전','off']:[replaced?'ls':'main',state]),
        ...['Stack','Heap','Data','Text'].map(region => [region,line<0?'—':[(replaced?'ls':'main')+' · '+region,state]])
      ]);
    }
    show(-1,'');
    show(0,'자식 PID 101 생성 · main 프로그램 복제');
    show(1,'fork 반환값이 0인 자식만 분기 진입');
    show(2,success?'PID 101 유지 · ls로 교체, perror는 실행되지 않음':'execl 반환값 -1 · 실행 파일을 찾지 못해 main 유지',success);
    if (!success) {
      show(3,'표준 오류 출력 · exec: No such file or directory');
      s.add(4,'자식 종료 · 종료 코드 1',pair('main',['종료 · 상태 1','bad']));
    }
    return s;
  });

systemLesson(2, 'wait는 자식이 종료될 때까지 기다리고 종료 상태를 회수합니다. 먼저 종료한 자식은 회수 전까지 좀비로 남습니다. 정상 종료 코드는 WEXITSTATUS로 꺼냅니다',
  '종료와 상태 회수', choice('timing','호출 순서',['부모 wait 먼저','자식 exit 먼저']) +
  integer('status','종료 코드',0,255,3), ({timing,status}) => {
    const s = scenario(`pid_t pid = fork();
if (pid == 0) {
    exit(${status});
} else if (pid > 0) {
    int status;
    wait(&status);
    if (WIFEXITED(status))
        printf("%d", WEXITSTATUS(status));
}`);
    const waiting = timing==='부모 wait 먼저';
    s.add(-1,'',pair('실행',['생성 전','off']));
    s.add(0,'자식 프로세스 생성',pair('실행','실행'));
    if (waiting) s.add(5,'종료한 자식이 없어 부모 대기',pair(['wait 대기','wait'],'실행'));
    s.add(2,'자식 메모리 해제 · 종료 상태 보존',pair(waiting?'대기 해제':'실행',[(waiting?'종료':'좀비')+' · 코드 '+status,'bad']));
    const done = ['회수 완료','off'];
    s.add(5,'wait 반환값 101 · 부모가 종료 상태 회수',pair(['상태 회수','ok'],done));
    s.add(6,'WIFEXITED(status) 참 · 정상 종료 확인',pair('정상 종료 확인',done));
    s.add(7,'WEXITSTATUS(status) 출력 · '+status,pair(['출력 '+status,'ok'],done));
    return s;
  });
