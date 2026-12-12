'use strict';

function counterLesson(index) {
  const critical=index===1;
  interactive(index,critical?
    '임계 구역은 한 번에 한 프로세스만 실행할 수 있도록 보호하는 코드입니다. lock과 unlock은 상호 배제를 나타내는 의사 코드입니다. 체크를 해제해 같은 순서를 비교하세요':
    '공유 변수에 1을 더하는 과정을 읽기·수정·쓰기로 나눕니다. A를 세 번 연속 실행한 결과와 A·B를 번갈아 실행한 결과를 비교하세요',
    critical?'임계 구역과 상호 배제':'갱신 손실 재현',
    choice('first','자동 진행 시작',actors)+(critical?'<label><input type="checkbox" name="locked" checked> 상호 배제 적용</label>':''),
    {auto:'시작',A:'A 실행',B:'B 실행',prev:'이전',next:'다음'},
    ({form,buttons,show,controls,values})=>{
      const player=new StepPlayer(1000);
      const status=document.createElement('output');
      const progress=document.createElement('div');
      progress.className='step-progress';
      controls.append(status,progress);
      let history,cursor,running;
      function draw(){
        const s=history[cursor];
        const lines=['int temp = shared_count;','temp += 1;','shared_count = temp;'];
        if(s.locked){lines.unshift('lock();');lines.push('unlock();');}
        const rows=[heading('프로세스 A','프로세스 B'),
          actors.map(a=>{
            const completed=s.pc[a]===lines.length;
            const waiting=s.waiting===a;
            const op=waiting?'잠금 대기':completed?'완료':'다음 · '+(s.pc[a]+1)+'행';
            return [op+'\ntemp = '+(s.temp[a]??'—'),waiting?'wait':completed?'ok':s.owner===a?'active':''];
          }),
          [[s.locked?(s.owner?s.owner+'가 잠금 보유':'잠금 해제'):'상호 배제 없음',s.owner?'active':'off']],
          heading('공유 변수','기대 결과'),
          [[s.count,s.done?(s.count===2?'ok':'bad'):'active'],2]];
        show(lines.join('\n'),s.line,rows,s.message);
        for(const a of actors) buttons[a].disabled=s.waiting===a||s.pc[a]===lines.length;
        buttons.prev.disabled=!cursor;
        buttons.next.disabled=s.done;
        buttons.auto.textContent=running?'일시 정지':s.done?'다시 시작':cursor?'자동 재개':'시작';
        status.textContent=(s.done?'완료':running?'자동 진행':'수동 진행')+' · '+cursor+'단계';
        const fill=document.createElement('span');
        fill.className='step-progress-fill '+(s.done?'complete':running?'running':'manual');
        fill.style.animationDuration=player.interval+'ms';
        if(!running&&!s.done)fill.style.transform='scaleX('+((s.pc.A+s.pc.B)/(2*lines.length))+')';
        progress.replaceChildren(fill);
      }
      function pause(){running=false;player.stop();}
      function reset(){
        pause();
        const {first,locked}=values();
        history=[counterStart(!!locked,first)];
        cursor=0;
        draw();
      }
      function advance(actor){
        if(actor||!history[cursor+1]){
          history.length=cursor+1;
          history.push(counterStep(history[cursor],actor||history[cursor].next));
        }
        if(history[++cursor].done)running=false;
        draw();
        return running;
      }
      form.oninput=reset;
      return { reset, leave(){ if(!history[cursor].done)reset(); },
        act(id){
          if(id==='auto'){
            if(running){pause();draw();return;}
            if(history[cursor].done)reset();
            running=true;
            if(!cursor)advance();
            else draw();
            player.play(()=>advance());
          } else {
            pause();
            if(id==='prev'){cursor--;draw();}
            else advance(id==='next'?null:id);
          }
        }
      };
    });
}
counterLesson(0);
counterLesson(1);

interactive(2,'8바이트 파일의 협조적 잠금입니다. 다른 프로세스의 읽기끼리는 겹칠 수 있습니다. 길이 0은 이후 확장 영역까지 포함합니다. 대기 중에는 상대 프로세스로 잠금을 해제하세요',
  '바이트별 잠금 소유자',actorField+choice('kind','종류',['쓰기 W','읽기 R','해제'])+integer('start','시작',0,7,0)+integer('length','길이',0,8,3)+choice('method','호출',['F_SETLK','F_SETLKW','F_GETLK']),
  {apply:'잠금 요청'},({form,show,buttons,values})=>{
    let locks,conflicts;
    function draw(message,ran=false){
      const {actor,kind,method,start,length}=values();
      const unlock=kind==='해제';
      form.elements.method.disabled=unlock;
      const call=unlock?'F_SETLK':method;
      const type=unlock?'F_UNLCK':kind==='쓰기 W'?'F_WRLCK':'F_RDLCK';
      const end=+length?+start + +length:9;
      const waiting=locks.pending;
      buttons.apply.disabled=waiting?.actor===actor;
      buttons.apply.textContent=buttons.apply.disabled?'대기 중':unlock?'잠금 해제':call==='F_GETLK'?'충돌 조회':'잠금 요청';
      const rows=[heading(...[0,1,2,3,4,5,6,7,'8+']),
        [...'ABCDEFGH·'].map((v,i)=>[v,conflicts.includes(i)?'bad':i>=+start&&i<end?'active':'off'])];
      for(const a of actors){
        rows.push(heading('프로세스 '+a+(waiting?.actor===a?' · '+waiting.kind+' 대기 중':'')),
          locks[a].map((v,i)=>{
            const pending=waiting?.actor===a&&i>=waiting.start&&(!waiting.length||i<waiting.start+waiting.length);
            return [pending?(v||'')+'…':v||'·',pending?'wait':v==='W'?'active':v==='R'?'ok':'off'];
          }));
      }
      if(conflicts.length)rows.push([['충돌 위치 · '+conflicts.map(i=>i===8?'8+':i).join(', '),'bad']]);
      show(`struct flock lk = {0};
lk.l_type = ${type};
lk.l_whence = SEEK_SET;
lk.l_start = ${+start};
lk.l_len = ${+length};
fcntl(fd, ${call}, &lk);`,ran?5:-1,rows,message);
    }
    form.oninput=()=>{
      conflicts=[];
      draw('선택 범위는 파일 행에 표시 · F_SETLK 즉시 반환, F_SETLKW 대기, F_GETLK 조회');
    };
    return {
      reset(){locks=emptyLocks();conflicts=[];draw('A가 0~2번을 잠근 후 B로 같은 위치를 요청해 보세요');},
      act(id,{actor,kind,start,length,method}){
        if(!form.reportValidity())return;
        if(+length && +start + +length>8)return draw('길이를 줄이거나 파일 끝까지 잠그려면 0을 입력하세요');
        const result=requestLock(locks,{actor,kind:kind==='해제'?'':kind.at(-1),start:+start,length:+length,method:kind==='해제'?'F_SETLK':method});
        locks=result.state;
        conflicts=result.conflicts||[];
        draw(result.message,true);
      }
    };
  });
