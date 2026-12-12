'use strict';

const defaults = {
  SIGTERM:'종료 요청', SIGINT:'인터럽트', SIGKILL:'강제 종료', SIGSTOP:'중지',
  SIGCONT:'재개', SIGUSR1:'사용자 정의', SIGCHLD:'자식 상태 변경 알림'
};
systemLesson(0, 'kill은 대상 PID에 시그널을 보냅니다. 반환값 0은 전송 요청의 성공을 뜻합니다. 여기서는 차단 없이 기본 동작을 적용하며 SIGSTOP 뒤에는 SIGCONT를 이어서 보냅니다',
  '시그널 전달 경로',choice('target','대상 PID',['101','102']) + choice('signal','시그널',Object.keys(defaults)),
  ({target,signal}) => {
    const sequence = signal==='SIGSTOP' ? ['SIGSTOP','SIGCONT'] : [signal];
    const s = scenario(sequence.map(sig => `kill(${target}, ${sig});`).join('\n'));
    let state = signal==='SIGCONT' ? '중지' : '실행';
    function show(line,msg,stage) {
      const sig = sequence[line];
      s.add(line,msg,[
        [['송신자','head'],['커널','head'],['대상','head']],
        ...['101','102'].map(pid => pid===target ?
          [['PID 100',stage===0?'active':''],[sig?'→ '+sig+' →':'→',stage===1?'active':''],
           ['PID '+pid+'\n'+state,stage!==2?'':state==='종료'?'bad':state==='중지'?'wait':'ok']] :
          [['','head'],['','head'],['PID '+pid+'\n실행','off']])
      ]);
    }
    show(-1,'');
    sequence.forEach((sig,i) => {
      show(i,sig+' · '+defaults[sig]+' 시그널 송신',0);
      show(i,'kill 반환값 0 · 커널이 대상에 전달',1);
      state = sig==='SIGSTOP'?'중지':sig==='SIGCONT'||sig==='SIGCHLD'?'실행':'종료';
      show(i,sig==='SIGCHLD'?'기본 동작은 무시 · 실행 유지':'PID '+target+' · '+state,2);
    });
    return s;
  });

systemLesson(1, 'SIGUSR1은 기본적으로 프로세스를 종료합니다. 무시하거나 처리기를 등록할 수 있습니다. SIGKILL과 SIGSTOP은 무시하거나 처리기를 등록하거나 차단할 수 없습니다',
  'SIGUSR1 처리 방식',choice('action','처리 방식',['사용자 정의 처리기','기본 동작','무시']), ({action}) => {
    const handler = action==='사용자 정의 처리기', ignore = action==='무시';
    const s = scenario(`volatile sig_atomic_t received = 0;
void handler(int sig) {
    received = 1;
}
int main(void) {
    signal(SIGUSR1, ${handler?'handler':ignore?'SIG_IGN':'SIG_DFL'});
    raise(SIGUSR1);
    return 0;
}`);
    function show(line,msg,state,value,style) {
      s.add(line,msg,[
        [['PID 101 · '+(line<0?'설정 전':action),'head']],
        [[state,style]],
        ['received',value]
      ]);
    }
    show(-1,'','실행',0);
    show(5,'SIGUSR1 동작 설정',action,0);
    show(6,'자기 자신에게 SIGUSR1 발생','raise → SIGUSR1',0,'active');
    if (handler) {
      show(2,'처리기에서 플래그 변경','handler 실행',1,'active');
      show(6,'처리기 종료 후 raise로 복귀','main 복귀',1,'ok');
    }
    if (handler||ignore) show(7,ignore?'시그널 무시 · 다음 줄 실행':'다음 줄 실행 · 변경된 플래그 유지','main · return 0',handler?1:0,'ok');
    else show(6,'기본 동작으로 종료 · return 실행 안 함','시그널로 종료','—','bad');
    return s;
  });

systemLesson(2, '차단된 일반 시그널은 미결(Pending) 상태로 남습니다. Linux에서는 같은 일반 시그널이 여러 번 발생해도 하나만 남습니다. 차단을 해제하면 등록된 처리기가 실행됩니다',
  '시그널 마스크와 미결 상태',choice('sig','차단 대상',['SIGUSR1','SIGUSR2']), ({sig}) => {
    const s = scenario(`void handler(int sig) { }
int main(void) {
    sigset_t set;
    sigemptyset(&set);
    sigaddset(&set, ${sig});
    signal(${sig}, handler);
    sigprocmask(SIG_BLOCK, &set, NULL);
    raise(${sig});
    raise(${sig});
    sigprocmask(SIG_UNBLOCK, &set, NULL);
    return 0;
}`);
    function show(line,msg,mask,pending,count) {
      s.add(line,msg,[
        [['시그널','head'],['차단','head'],['Pending','head']],
        ...['SIGINT','SIGTERM','SIGUSR1','SIGUSR2'].map(name => name===sig ?
          [[name,'active'],[mask?'차단':'허용',mask?'wait':''],[pending,pending?'wait':'']] : [[name,'off'],'허용',0]),
        [['처리기 실행 횟수 · '+count,count?'ok':'head']]
      ]);
    }
    show(-1,'',0,0,0);
    show(3,'빈 시그널 집합 준비',0,0,0);
    show(4,sig+'를 집합에 추가 · 아직 차단 전',0,0,0);
    show(5,'처리기 등록',0,0,0);
    show(6,sig+' 차단',1,0,0);
    show(7,'첫 번째 발생 · 전달 보류',1,1,0);
    show(8,'두 번째 발생 · Pending은 1 유지',1,1,0);
    show(9,'차단 해제 · 미결 시그널 전달',0,0,0);
    show(0,'처리기 한 번 실행',0,0,1);
    show(10,'main으로 복귀 후 정상 종료',0,0,1);
    return s;
  });
