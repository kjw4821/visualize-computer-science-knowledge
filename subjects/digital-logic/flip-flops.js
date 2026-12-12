'use strict';

let memory=0,lastType=0;
function latchView(f){
  const dMode=f.kind.selectedIndex;
  if(lastType!==dMode) memory=0;
  lastType=dMode;
  const d=readBit(f,'D',dMode),en=readBit(f,'Enable',dMode);
  const s=readBit(f,'S',!dMode),r=readBit(f,'R',!dMode);
  const set=dMode?en&d:s,reset=dMode?en&(1-d):r;
  f.inside.parentElement.hidden=!dMode;
  const prev=memory,invalid=set&&reset;
  memory=invalid?'X':set?1:reset?0:prev;
  const q=invalid?0:memory,qb=invalid?0:q==='X'?'X':1-q;
  const rows=dMode?[[0,'X','Q','유지'],[1,0,0,'초기화'],[1,1,1,'설정']]:
    [[0,0,'Q','유지'],[0,1,0,'Reset'],[1,0,1,'Set'],[1,1,'금지','Invalid']];
  const selected=dMode?(en?1+d:0):2*s+r;
  const grid=table(dMode?['E','D','다음 Q','동작']:['S','R','다음 Q','동작'],rows.map((v,i)=>row(v,i===selected?invalid?'bad':'selected':'')));
  let graph;
  if(dMode&&!f.inside.checked){
    graph=block(110,30,100,100,'D 래치')+caption(36,54,'D='+d)+caption(36,106,'E='+en)+trace('M64 54H110',d)+trace('M64 106H110',en)+
      trace('M210 54H250',q)+trace('M210 106H250',qb)+caption(280,54,'Q='+q)+caption(280,106,'Q̅='+qb);
  }else{
    graph=[0,1].map(i=>{
      const y=i?151:51,v=i?set:reset;
      return (dMode?caption(33,y-10,i?'D='+d:'D̅='+(1-d))+caption(33,y+10,'E='+en)+
        trace('M58 '+(y-10)+'H79',i?d:1-d)+trace('M58 '+(y+10)+'H79',en)+symbol(79,y,'AND'):
        caption(92,y,(i?'S=':'R=')+v))+
        trace('M127 '+y+'H144V'+(y+(i?10:-10))+'H180',v)+symbol(174,y,'OR')+
        '<circle class="gate" cx="227" cy="'+y+'" r="5"/>'+trace('M232 '+y+'H285',i?qb:q)+caption(315,y,(i?'Q̅=':'Q=')+(i?qb:q));
    }).join('')+trace('M250 51V72L156 126V141H180',q)+trace('M250 151V130L156 76V61H180',qb);
  }
  return layout(diagram(350,192,'래치 출력 '+q,graph),grid,'이전 Q = '+prev+' → 현재 Q = '+q+' · '+rows[selected][3])+
    (dMode?'<p>S = E · D　 R = E · D̅</p>':'<p>두 입력이 모두 1이면 Q와 Q̅가 모두 0이에요. 동시에 해제하면 상태가 불확정해질 수 있어요</p>'+action('release','동시 해제','S와 R 동시에 0으로 변경'));
}
lesson(0,'NOR 게이트의 출력을 서로의 입력으로 되돌리면 한 비트를 기억해요. D 래치는 Enable이 1인 동안 입력을 따라가고 0이면 값을 유지해요',
  '피드백과 상태 유지',choice('kind','회로',['SR 래치','D 래치'])+['S','R','D','Enable'].map(k=>bitInput(k)).join('')+toggle('inside','내부 게이트로 보기'),
  latchView,null,f=>{f.S.checked=f.R.checked=false},()=>memory=0);

function clockFrames(config,at){
  let q=0,latch=0;
  return range(13).map(i=>{
    const input=at(i),clk=i%2,edge=i>0&&clk===1-config.edge,previous=q;
    const {D,J,K,T}=at(Math.max(0,i-1));
    if(edge) q=D!==undefined?D:config.kind?q^T:(J&(1-q))|((1-K)&q);
    if(clk) latch=input.D;
    else if(i) latch=D;
    return {input,CLK:clk,Q:q,'Q̅':1-q,래치:latch,...input,previous,edge,
      code:'CLK '+(i?clk?'↑':'↓':'0')+' · Q: '+previous+' → '+q,
      message:i?edge?'유효 에지에서 직전 입력을 저장':'유효 에지가 아니므로 출력 유지':'초기 상태 · 수동 진행에서는 다음 에지 전에 입력을 변경할 수 있어요'};
  });
}
function flipView(frame,c,history){
  const d=c.D!==undefined,name=d?'D':c.kind?'T':'JK',keys=[...name];
  const rows=d?[[0,0],[1,1]]:c.kind?[[0,'Q'],[1,'Q̅']]:[[0,0,'Q'],[0,1,0],[1,0,1],[1,1,'Q̅']];
  const pos=d?c.D:c.kind?c.T:c.J*2+c.K;
  const graph=block(104,20,110,116,name+' FF',frame.edge)+keys.map((k,i)=>caption(40,44+30*i,k+'='+c[k])+trace('M64 '+(44+30*i)+'H104',c[k])).join('')+
    caption(37,112,'CLK')+trace('M64 112H104',frame.CLK)+caption(112,112,'▷')+
    trace('M214 50H254',frame.Q)+caption(282,50,'Q='+frame.Q)+trace('M214 106H254',1-frame.Q)+caption(282,106,'Q̅='+(1-frame.Q));
  return layout(diagram(318,156,name+' 플립플롭',graph),table([...keys,'다음 Q'],rows.map((r,i)=>row(r,i===pos?'selected':''))),
    (c.edge?'하강':'상승')+' 에지 · Q(t+1) = '+(d?'D':c.kind?'T ⊕ Q(t)':'JQ̅ + K̅Q')+' · '+Math.floor((history.length-1)/2)+'주기 경과')+
    waves(history,['CLK',...keys,'Q','Q̅',...(c.compare?['래치']:[])],1-c.edge)+
    '<p>점선은 유효 에지, 실선은 현재 시점 · 입력 변경은 해당 구간부터 반영되며 플립플롭은 에지 직전 값을 읽어요</p>';
}
sequence(1,'한 주기는 클록이 0 → 1 → 0으로 변하는 시간이에요. 수동 진행에서 CLK가 1일 때 D를 바꿔 래치와 플립플롭을 비교해 보세요',
  '클록과 저장 시점',choice('edge','저장 시점',['상승 에지','하강 에지'])+bitInput('D',true)+toggle('compare','D 래치와 비교',true),clockFrames,flipView,['D']);
sequence(2,'JK는 00에서 유지, 01에서 초기화, 10에서 설정, 11에서 반전해요. T가 1이면 매 상승 에지마다 반전되어 출력 주파수가 클록의 절반이 돼요',
  '상태 반전과 주파수 분할',choice('kind','회로',['JK','T'])+['J','K','T'].map(k=>bitInput(k,true)).join(''),
  (c,at)=>clockFrames({...c,edge:0},at),flipView,['J','K','T'],f=>{
    f.J.parentElement.hidden=f.K.parentElement.hidden=!!f.kind.selectedIndex;
    f.T.parentElement.hidden=!f.kind.selectedIndex;
  });
