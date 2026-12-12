'use strict';

// A state records the longest suffix that is also a prefix of the target.
function transition(pattern,state,bit,overlap,moore){
  const prefix=state===pattern.length&&!overlap?'':pattern.slice(0,state);
  const word=prefix+bit;
  const hit=word.endsWith(pattern);
  let next=hit&&!overlap?0:Math.min(pattern.length-1,word.length);
  while(next&&!word.endsWith(pattern.slice(0,next))) next--;
  return {next:hit&&moore?pattern.length:next,hit:+hit};
}
function stateGraph(labels,current,edges){
  const width=labels.length*92+24,x=i=>58+92*i;
  let svg='';
  edges.forEach(({next,label,chosen},i)=>{
    const a=x(current),b=x(next),sign=i?1:-1;
    const y=98+sign*25;
    const d=next===current?'M'+(a-17)+' '+y+'c-36 '+(sign*57)+' 70 '+(sign*57)+' 34 0':
      'M'+a+' '+y+' Q'+(a+b)/2+' '+(y+sign*76)+' '+b+' '+y;
    svg+='<path class="transition '+(chosen?'chosen':'')+'" d="'+d+'"/>'+
      caption((a+b)/2,98+sign*82,label)+
      caption(b+(a===b?17:0),y+sign*10,sign===1?'↑':'↓');
  });
  labels.forEach((label,i)=>{
    const cls=i===current?'active':edges.some(e=>e.chosen&&e.next===i)?'pending':'';
    svg+='<circle class="state '+cls+'" cx="'+x(i)+'" cy="98" r="30"/>'+caption(x(i),98,label);
  });
  return diagram(width,196,'현재 상태 S'+current+'에서 출발하는 전이',svg);
}
function machine(pattern,state,input,overlap,moore){
  const states=range(pattern.length+Number(moore));
  const edges=[0,1].map(bit=>{
    const t=transition(pattern,state,bit,overlap,moore);
    return {...t,label:moore?String(bit):bit+' / '+t.hit,chosen:input===bit};
  });
  return stateGraph(states.map(i=>'S'+i+(moore?' / '+Number(i===pattern.length):'')),state,edges)+
    table(['상태','일치 접두사','입력 0','입력 1'],states.map(i=>row(['S'+i,pattern.slice(0,i)||'∅',...[0,1].map(bit=>{
      const t=transition(pattern,i,bit,overlap,moore);
      return 'S'+t.next+(moore?'':' / '+t.hit);
    })],i===state?'selected':'')));
}

const lights=['빨간불','초록불','노란불'];
function trafficFrames(c,at){
  let q=0;
  return range(10).map(i=>{
    const input=at(i),old=q;
    if(i&&at(i-1).timeout) q=(q+1)%3;
    return {q,input,code:'S'+old+' → S'+q+' · '+lights[q],message:i&&old!==q?'타이머가 완료되어 다음 신호로 전환':'현재 신호 유지'};
  });
}
sequence(0,'타이머 완료 여부가 입력이고 신호등 색이 출력이에요. 수동 진행 중에 입력을 바꿔 다음 클록의 전이를 확인해 보세요',
  '신호등 제어기',toggle('timeout','타이머 완료',true),trafficFrames,({q},c)=>{
    const graph=stateGraph(['S0','S1','S2'],q,[{next:q,label:'0',chosen:!c.timeout},{next:(q+1)%3,label:'1',chosen:c.timeout}]);
    return pair(graph,'<div class="lights">'+[0,2,1].map(i=>'<i class="'+(i===q?'lit lamp'+i:'')+'"></i>').join('')+'</div>'+result(lights[q]))+
      table(['현재','미완료 (0)','완료 (1)','출력'],lights.map((l,i)=>row(['S'+i,'S'+i,'S'+(i+1)%3,l],i===q?'selected':'')))+
      '<p>상태도는 현재 상태에서 나가는 두 경로를 표시해요. 진한 선은 다음 클록에 따라갈 경로예요</p>';
  },['timeout']);

function comparison(c){
  let a=0,b=0;
  const frames=[{a,b,CLK:1,X:0,Moore:0,Mealy:0,i:-1,code:'S0 / S0',message:'두 회로 모두 초기 상태'}];
  [...c.stream].forEach((v,i)=>{
    const X=+v,m=transition('10',a,X,true,true),t=transition('10',b,X,true,false);
    frames.push({a,b,X,i,CLK:0,Moore:+(a===2),Mealy:t.hit,code:'X = '+X+' · CLK ↓',message:'입력 변경 · 밀리는 현재 상태와 입력으로 즉시 출력 결정'});
    a=m.next;b=t.next;
    frames.push({a,b,X,i,CLK:1,Moore:+(a===2),Mealy:transition('10',b,X,true,false).hit,
      code:'CLK ↑ · Moore S'+a+' / Mealy S'+b,message:'상승 에지에서 상태 전이 · 무어는 새 상태에 따라 출력 결정'});
  });
  return frames;
}
sequence(1,'두 회로가 같은 패턴 10을 검출해요. 무어는 상태 안에 상태 / 출력을, 밀리는 전이 위에 입력 / 출력을 표시해요',
  '입력 변화와 클록 에지 비교',series('stream','입력 비트열','10110'),comparison,(frame,c,history)=>
    strip(c.stream,frame.i)+pair('<strong>Moore · Z = '+frame.Moore+'</strong>'+machine('10',frame.a,frame.CLK?null:frame.X,true,true),
      '<strong>Mealy · Z = '+frame.Mealy+'</strong>'+machine('10',frame.b,frame.CLK?null:frame.X,true,false))+
    waves(history,['CLK','X','Moore','Mealy'])+'<p>점선은 상승 에지 · 각 상태도에는 현재 상태에서 나가는 전이만 표시해요</p>');

function detect(c){
  let state=0,output='';
  const matches=[];
  const frames=[{state,i:-1,output,matches:[],code:'S0 · 일치 없음',message:'입력 비트를 왼쪽부터 읽어요'}];
  [...c.stream].forEach((bit,i)=>{
    const {next,hit}=transition(c.pattern,state,+bit,c.overlap,c.model);
    if(hit) matches.push(i+2-c.pattern.length);
    output+=hit;
    frames.push({state:next,i,output,matches:[...matches],code:'S'+state+' → S'+next+' · 출력 '+hit,
      message:hit?'패턴 검출 · '+matches.at(-1)+'~'+(i+1)+'번째 비트':'입력 '+bit+' 처리 · 일치하는 접두사 길이 '+next});
    state=next;
  });
  return frames;
}
sequence(2,'왼쪽부터 한 비트씩 읽으며 패턴과 일치하는 접두사를 기억해요. 중첩을 허용하면 검출된 구간의 끝부분을 다음 검출에 다시 사용해요',
  '비트 패턴 검출',series('pattern','검출 패턴','101',6)+series('stream','입력 비트열','10110101')+
  choice('model','모델',['Mealy','Moore'])+toggle('overlap','중첩 검출',true),detect,(frame,c)=>{
    const marked=[...c.stream].map((v,i)=>{
      const covered=frame.matches.some(start=>i>=start-1&&i<start-1+c.pattern.length);
      return '<b class="'+(covered?'match ':'')+(i===frame.i?'now':'')+'">'+v+'</b>';
    }).join('');
    return '<div class="strip">'+marked+'</div>'+strip(frame.output.padEnd(c.stream.length,'·'))+
      result('검출 '+frame.matches.length+'회 · '+(frame.matches.map(start=>start+'~'+(start+c.pattern.length-1)).join(', ')||'일치 구간 없음'))+
      machine(c.pattern,frame.state,frame.i+1<c.stream.length?+c.stream[frame.i+1]:null,c.overlap,c.model)+
      '<p>위는 입력, 아래는 출력 · 진한 선은 다음 비트의 경로예요. 밀리는 전이 순간, 무어는 전이 직후의 출력을 기록해요</p>';
  });
