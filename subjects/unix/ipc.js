'use strict';

function messageIndex(queue,type) {
  if (!type) return queue.length ? 0 : -1;
  if (type>0) return queue.findIndex(m=>m.type===type);
  const lowest = Math.min(...queue.filter(m=>m.type<=-type).map(m=>m.type));
  return queue.findIndex(m=>m.type===lowest);
}

interactive(0,'System V 큐에서 수신 타입 0은 맨 앞, 양수는 일치하는 첫 메시지, 음수는 절댓값 이하 중 가장 작은 타입의 첫 메시지를 선택합니다. 학습 한도는 8개이며 C가 수신합니다',
  '타입별 메시지 전달',choice('actor','송신자',actors)+integer('type','송신 타입',1,9,1)+wordField('text','내용','JOIN',8)+integer('filter','수신 타입',-9,9,2),
  {send:'송신',receive:'수신',remove:'큐 제거',create:'큐 생성'},({form,show,buttons,values})=>{
    let queue,last,line,message;
    function draw() {
      const {filter,type,text}=values();
      const target=queue ? messageIndex(queue,+filter) : -1;
      const code=`int id = msgget(key, IPC_CREAT | 0600);
struct { long type; char text[9]; } m;
m.type = ${+type};
strcpy(m.text, "${text.replace(/[^a-zA-Z0-9]/g,'')}");
msgsnd(id, &m, 9, IPC_NOWAIT);
msgrcv(id, &m, 9, ${+filter}, IPC_NOWAIT);
msgctl(id, IPC_RMID, NULL);`;
      buttons.create.disabled=!!queue;
      for (const id of ['send','receive','remove']) buttons[id].disabled=!queue;
      const rows=[heading('순서','송신자','타입','내용')];
      if (!queue?.length) rows.push([[queue?'빈 큐':'큐 없음','off']]);
      else queue.forEach((m,i)=>rows.push([i+1,m.actor,m.type,m.text].map(v=>[v,i===target?'active':''])));
      rows.push(heading('다음 수신 대상','C · 최근 수신'),[target<0?'없음':queue[target].text,[last||'—',last?'ok':'off']]);
      show(code,line,rows,message);
    }
    form.oninput=()=>{line=-1;message='보라색 행이 다음 수신 대상';draw();};
    return {
      reset(){
        queue=['HELLO','WORLD','UNIX','SYSTEM'].map((text,i)=>({text,type:[1,2,1,3][i],actor:actors[i%2]}));
        last=''; line=0; message='큐 생성 후 예시 메시지 4개 저장 · 보라색 행이 다음 수신 대상'; draw();
      },
      act(id,{type,text,actor,filter}){
        if (id==='send' && (!form.elements.type.reportValidity()||!form.elements.text.reportValidity())) return;
        if (id==='receive' && !form.elements.filter.reportValidity()) return;
        line={create:0,send:4,receive:5,remove:6}[id];
        if(id==='remove'){ queue=null; message='msgctl 반환값 0 · 대기 메시지와 큐 제거'; }
        if(id==='create'){ queue=[]; message='빈 메시지 큐 생성'; }
        if(id==='send'){
          if(queue.length>=8) message='학습 한도 8개 도달 · 먼저 메시지를 수신하세요';
          else {queue.push({actor,type:+type,text});message=actor+' → 큐 · '+text+' 저장, 반환값 0';}
        }
        if(id==='receive'){
          const i=messageIndex(queue,+filter);
          if(i<0) message='반환값 -1 · ENOMSG · 조건에 맞는 메시지 없음';
          else {
            const m=queue.splice(i,1)[0];
            last=m.text;
            message=`${m.actor} → C · 타입 ${m.type}의 ${last} 수신 · 고정 데이터 영역 9바이트 반환`;
          }
        }
        draw();
      }
    };
  });

interactive(1,'A와 B는 각각 지역 변수 x를 갖습니다. shmat으로 연결한 영역은 두 프로세스가 공유하며 한쪽에서 분리해도 다른 쪽의 연결은 유지됩니다',
  '지역 변수와 공유 영역',actorField+choice('area','대상',['공유 메모리','지역 변수'])+integer('value','값',-999,999,100),
  {write:'쓰기',read:'읽기',detach:'분리',attach:'연결'},({form,buttons,values,show})=>{
    let attached,local,shared;
    function draw(line,msg){
      const {actor,area,value}=values();
      const ref=area==='지역 변수'?'x':'*ptr';
      buttons.detach.disabled=!attached[actor];
      buttons.attach.disabled=attached[actor];
      show(`int id = shmget(key, sizeof(int), IPC_CREAT | 0600);
int *ptr = shmat(id, NULL, 0);
${ref} = ${+value};
int result = ${ref};
shmdt(ptr);`,line,[
        actors.map(a=>['프로세스 '+a,a===actor?'active':'']),
        actors.map(a=>'지역 변수 x = '+local[a]),
        actors.map(a=>attached[a]?['*ptr = '+shared,'ok']:['분리됨','off']),
        actors.map((a,i)=>[attached[a]?(i?'↙':'↘'):'—','head']),
        ['공유 메모리 · '+shared]
      ],msg);
    }
    form.oninput=()=>draw(-1,'프로세스와 대상을 선택한 후 읽기 또는 쓰기');
    return {
      reset(){attached={A:true,B:true};local={A:10,B:20};shared=0;draw(1,'두 프로세스가 같은 영역에 연결된 상태');},
      act(id,{actor,area,value}){
        if(id==='attach'||id==='detach'){
          attached[actor]=id==='attach';
          return draw(attached[actor]?1:4,actor+(attached[actor]?' 연결 · 공유 주소 반환':' 분리 · shmdt 반환값 0'));
        }
        const common=area==='공유 메모리';
        if(common&&!attached[actor]) return draw(-1,actor+'의 공유 메모리를 먼저 연결하세요');
        if(id==='write'){
          if(!form.reportValidity())return;
          if(common) shared=+value;
          else local[actor]=+value;
        }
        draw(id==='write'?2:3,actor+' · '+area+(id==='write'?'에 저장 · ':'에서 읽기 · ')+(common?shared:local[actor]));
      }
    };
  });

interactive(2,'두 프로세스가 파일 한 페이지를 매핑합니다. MAP_SHARED는 파일 페이지를 공유하고 MAP_PRIVATE는 첫 쓰기에서 개인 페이지를 복사합니다. 저장 장치 반영은 msync 시점으로 단순화합니다',
  '파일 매핑과 복사 시 쓰기',choice('mode','매핑 방식',['MAP_SHARED','MAP_PRIVATE'])+actorField+integer('pos','위치',0,4,0)+wordField('letter','값','X',1),
  {write:'쓰기',sync:'msync',detach:'munmap',attach:'mmap'},({form,buttons,values,show})=>{
    let file,disk,views;
    function draw(line,msg){
      const {actor,mode,pos,letter}=values();
      const rows=[heading(...[0,1,2,3,4])];
      function page(label,data){
        rows.push(heading(label),data?data.map((v,i)=>[v,i===+pos?'active':'']):[['매핑 해제','off']]);
      }
      for(const a of actors)page(a+(views[a]?(views[a]===file?' · 파일 페이지 참조':' · 개인 복사본'):''),views[a]);
      page('파일 페이지 · data.txt',file);
      page('저장 장치 · '+(file.join('')===disk.join('')?'동기화됨':'반영 대기'),disk);
      buttons.detach.disabled=buttons.write.disabled=!views[actor];
      buttons.attach.disabled=!!views[actor];
      buttons.sync.disabled=!views[actor]||mode==='MAP_PRIVATE';
      show(`char *p = mmap(NULL, 5, PROT_READ | PROT_WRITE, ${mode}, fd, 0);
p[${+pos}] = '${letter.replace(/[^A-Za-z0-9]/g,'')}';
msync(p, 5, MS_SYNC);
munmap(p, 5);`,line,rows,msg);
    }
    function reset(){
      file=[...'ABCDE'];disk=file.slice();views={A:file,B:file};
      draw(0,'두 프로세스 매핑 완료 · 방식 변경 시 예시 초기화');
    }
    form.oninput=e=>e.target.name==='mode'?reset():draw(-1,'위치와 값을 선택한 뒤 쓰기');
    return {reset,act(id,{actor,mode,pos,letter}){
      if(id==='detach'){views[actor]=null;return draw(3,actor+' 매핑 해제 · 개인 복사본이 있었다면 폐기');}
      if(id==='attach'){views[actor]=file;return draw(0,actor+'가 현재 파일 페이지를 다시 참조');}
      if(id==='sync'){disk=file.slice();return draw(2,'msync 반환값 0 · 파일 변경 내용 저장 완료');}
      if(!form.reportValidity())return;
      const copy=mode==='MAP_PRIVATE'&&views[actor]===file;
      if(copy) views[actor]=file.slice();
      views[actor][+pos]=letter;
      draw(1,actor+' · '+(copy?'페이지 복사 후 ':mode==='MAP_SHARED'?'공유 페이지에 ':'개인 페이지에 ')+pos+'번 위치에 '+letter+' 기록');
    }};
  });
