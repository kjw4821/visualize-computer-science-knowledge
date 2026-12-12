'use strict';

const bank=(prefix,count,initial)=>range(count).map(i=>bitInput(prefix+i,initial.includes(i))).join('');
function readBank(f,prefix,count,max){
  return range(max).map(i=>readBit(f,prefix+i,i<count)).slice(0,count);
}
const binaryValue=arr=>arr.reduce((v,b,i)=>v+(b<<i),0);
const literal=(key,positive)=>positive?key:'<span class="bar">'+key+'</span>';
function product(i,n,key){
  return [...bits(i,n)].map((b,j)=>literal(key+(n-j-1),+b)).join('');
}

function selectorDiagram(values,sel,index,data,demux){
  const height=values.length*38+92,mid=height/2;
  const x=demux?218:118;
  const points=demux?'118,48 218,10 218,'+(height-10)+' 118,'+(height-48):
    '118,10 218,48 218,'+(height-48)+' 118,'+(height-10);
  let svg='<polygon class="gate" points="'+points+'"/>';
  values.forEach((v,i)=>{
    const y=65+i*38;
    svg+=caption(demux?299:39,y,(demux?'Y':'I')+i+' = '+v)+trace('M'+x+' '+y+(demux?'h48':'h-48'),v,i===index);
    if(i===index) svg+=trace('M'+x+' '+y+' L'+(demux?118:218)+' '+mid,data,true);
  });
  svg+=trace(demux?'M70 '+mid+'H118':'M218 '+mid+'H266',data,true)+caption(demux?37:300,mid,(demux?'D':'Y')+' = '+data);
  sel.forEach((v,i)=>{
    const offset=(i-(sel.length-1)/2)*50;
    svg+=trace('M'+(168+offset)+' '+(height+6)+'V'+(height-29+(demux?1:-1)*offset*.38),v)+caption(168+offset,height+19,'S'+i+'='+v);
  });
  return diagram(340,height+36,'선택 번호 '+index,svg+
    caption(168,44,demux?'DEMUX':'MUX'));
}
function muxExpression(n){
  const combine=(op,items)=>items.reduce((a,b)=>[op,a,b]);
  return combine('OR',range(2**n).map(i=>combine('AND',['I'+i,...range(n).map(j=>i>>j&1?'S'+j:['NOT','S'+j])])));
}
function selector(f,demux){
  const count=2**(1+f.sizeChoice.selectedIndex),n=Math.log2(count);
  const sel=readBank(f,'S',n,3),index=binaryValue(sel);
  const inputs=demux?[]:readBank(f,'I',count,8);
  const data=demux?readBit(f,'D'):inputs[index];
  const values=demux?range(count).map(i=>i===index?data:0):inputs;
  let graph=selectorDiagram(values,sel,index,data,demux);
  if(!demux){
    f.expand.parentElement.hidden=count>4;
    if(f.expand.checked&&count<=4){
      const signals={};
      inputs.forEach((v,i)=>signals['I'+i]=v);
      sel.forEach((v,i)=>signals['S'+i]=v);
      graph=circuit(muxExpression(n),signals);
    }
  }
  const names=range(n).reverse().map(i=>'S'+i);
  const rows=range(count).map(i=>row([...bits(i,n),...(demux?range(count).map(j=>i===j?'D':0):['I'+i])],i===index?'selected':''));
  const formulaText=demux?'Y'+index+' = D · '+product(index,n,'S'):count<=4?'Y = '+range(count).map(i=>product(i,n,'S')+'I'+i).join(' + '):'';
  return layout(graph,table([...names,...(demux?range(count).map(i=>'Y'+i):['선택 입력'])],rows),
    bits(index,n)+'₂ → '+(demux?'Y'+index+' = D':'Y = I'+index)+' = '+data+(formulaText?'<br>'+formulaText:''))+legend;
}
lesson(0,'선택 신호 n개로 2ⁿ개 입력 중 하나를 골라 출력해요. 2:1과 4:1은 내부 논리 게이트도 볼 수 있어요',
  '입력 경로 선택',choice('sizeChoice','MUX',['2:1','4:1','8:1'],1)+bank('S',3,[1])+bank('I',8,[1,2])+toggle('expand','논리 게이트로 보기'),f=>selector(f,false));
lesson(1,'입력 D를 선택한 출력으로 보내고 나머지 출력은 0으로 유지해요. D가 0이어도 선택한 경로는 유지돼요',
  '출력 경로 선택',choice('sizeChoice','DEMUX',['1:2','1:4','1:8'],1)+bank('S',3,[1])+bitInput('D',true),f=>selector(f,true));

function encode(inputs,priority){
  const high=inputs.lastIndexOf(1);
  return high>=0&&(priority||inputs.indexOf(1)===high)?high:-1;
}
function converter(f){
  const mode=f.modeChoice.selectedIndex,decode=mode===2,priority=mode===1;
  const inputs=readBank(f,'I',decode?0:4,4);
  const addr=readBank(f,'A',decode?2:0,2);
  const en=readBit(f,'Enable',decode);
  const index=decode?binaryValue(addr):encode(inputs,priority);
  const code=index<0?'XX':bits(index,2);
  const outputs=decode?range(4).map(i=>Number(en&&i===index)):[...code].reverse();
  const left=decode?addr:inputs;
  let svg=block(108,25,144,160,decode?'2:4 DEC':priority?'Priority ENC':'4:2 ENC');
  function ports(arr,input,prefix){
    arr.forEach((v,i)=>{
      const y=105+((arr.length-1)/2-i)*38;
      const selected=input?!decode&&index===i:decode&&!!en&&index===i;
      svg+=caption(input?36:324,y,prefix+i+' = '+v)+trace(input?'M70 '+y+'H108':'M252 '+y+'H290',Number(v)||0,selected);
    });
  }
  ports(left,true,decode?'A':'I');
  ports(outputs,false,decode?'Y':'A');
  if(decode||priority) svg+=caption(180,222,decode?'Enable = '+en:'Valid = '+Number(index>=0))+trace('M180 185v20',decode?en:Number(index>=0));
  let grid,summary;
  if(decode){
    grid=table(['EN','A1','A0','Y0','Y1','Y2','Y3'],[row([0,'X','X',0,0,0,0],!en?'selected':''),
      ...range(4).map(i=>row([1,...bits(i,2),...range(4).map(j=>+(i===j))],en&&i===index?'selected':''))]);
    summary=(en?code+'₂ → Y'+index+' 활성화':'Enable = 0 → 모든 출력 0')+'<br>'+
      range(4).map(i=>'Y'+i+' = EN · '+product(i,2,'A')).join('　');
  } else {
    const rows=range(4).reverse().map(i=>row([...range(4).reverse().map(j=>priority&&j<i?'X':Number(i===j)),bits(i,2),...(priority?[1]:[])],i===index?'selected':''));
    if(priority) rows.push(row([0,0,0,0,'XX',0],index<0?'selected':''));
    grid=table(['I3','I2','I1','I0','A1A0',...(priority?['Valid']:[])],rows);
    summary=(index<0?(inputs.includes(1)?'여러 입력이 활성화되어 코드를 정할 수 없어요':'활성 입력 없음'):'I'+index+' → '+code+'₂')+
      '<br>'+(priority?'I3 > I2 > I1 > I0 · Valid = '+Number(index>=0):'단일 활성 입력에서 A1 = I2 + I3 · A0 = I1 + I3');
  }
  return layout(diagram(360,246,'변환 회로 '+code,svg),grid,summary)+legend+
    '<p>X는 입력에서 어느 값이든 허용하며 출력에서는 유효한 코드가 없음을 뜻해요</p>';
}
lesson(2,'인코더는 활성 입력 하나의 번호를 코드로 바꿔요. 우선순위 인코더는 가장 높은 번호를 선택하고 디코더는 코드에 해당하는 출력 하나를 켜요',
  '입력 번호와 이진 코드',choice('modeChoice','회로',['인코더','우선순위 인코더','디코더'])+bank('I',4,[2])+bank('A',2,[1])+bitInput('Enable',true),converter);
