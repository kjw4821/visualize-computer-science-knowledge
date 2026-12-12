'use strict';

function adder(a,b,c=0){
  const s1=a^b,c1=a&b,c2=s1&c;
  return {s1,c1,c2,sum:s1^c,carry:c1|c2};
}

function halfStage(x,y,a,b,expanded,name){
  if(!expanded) return block(x,y-20,96,100,name);
  const fork=(dx,dy,v)=>trace(`M${x} ${y+dy}h${dx} V${y+dy-10} H${x+54} M${x+dx} ${y+dy} V${y+dy+50} H${x+48}`,v)+
    `<circle cx="${x+dx}" cy="${y+dy}" r="3" fill="${v?'#319168':'#ad9fbf'}"/>`;
  return fork(10,0,a)+fork(26,20,b)+symbol(x+48,y,'XOR')+symbol(x+48,y+60,'AND');
}

function adderView(f,full){
  const a=readBit(f,'A'),b=readBit(f,'B'),c=full?readBit(f,'Cin'):0;
  const {s1,c1,c2,sum,carry}=adder(a,b,c);
  const expanded=!full||f.expand.checked;
  let svg=caption(24,40,'A='+a)+caption(24,60,'B='+b)+trace('M46 40H64',a)+trace('M46 60H64',b)+
    halfStage(64,40,a,b,expanded,'HA 1');
  if(full){
    svg+=trace('M160 40H260',s1)+caption(207,24,'S₁='+s1)+
      caption(175,83,'Cin='+c)+trace('M201 83H226V60H260',c)+
      halfStage(260,40,s1,c,expanded,'HA 2')+
      trace('M160 100H210V166H392',c1)+caption(246,180,'C₁='+c1)+
      trace('M356 100H370V146H392',c2)+caption(319,124,'C₂='+c2)+symbol(386,156,'OR');
  }
  const x=full?356:160,y=full?156:100,end=full?470:198;
  svg+=trace('M'+x+' 40H'+end,sum)+caption(end+29,40,'S='+sum)+
    trace('M'+(full?434:160)+' '+y+'H'+end,carry)+caption(end+32,y,'Cout='+carry);
  const n=full?3:2;
  const rows=range(2**n).map(i=>{
    const input=[...bits(i,n)].map(Number),r=adder(...input);
    return row([...input,r.sum,r.carry],i===(full?4*a+2*b+c:2*a+b)?'selected':'');
  });
  return layout(diagram(end+70,full?202:142,'합 '+sum+' 올림 '+carry,svg),
    table(['A','B',...(full?['Cin']:[]),'S','Cout'],rows),
    (full?'S = A ⊕ B ⊕ Cin · Cout = AB + (A ⊕ B)Cin':'S = A ⊕ B · Cout = AB')+
    '<br>'+[a,b,...(full?[c]:[])].join(' + ')+' = '+carry+sum+'₂ = '+(a+b+c)+'₁₀');
}
lesson(0,'반가산기는 두 비트의 합을 XOR로, 자리올림을 AND로 구해요. 이전 자리의 올림을 받는 입력은 없어요',
  '합과 자리올림',bitInput('A',true)+bitInput('B',true),f=>adderView(f,false));
lesson(1,'첫 반가산기에서 A와 B를 더하고 두 번째 반가산기에서 Cin을 더해요. 두 올림을 OR로 합치면 Cout이 돼요',
  '반가산기 두 개로 만든 전가산기',bitInput('A',true)+bitInput('B')+bitInput('Cin',true)+toggle('expand','논리 게이트로 보기'),f=>adderView(f,true));

function ripple(f){
  const n=+f.width.value,m=f.op.selectedIndex,signed=f.kind.selectedIndex===1;
  const a=+f.a.value,b=+f.b.value;
  let carry=m,raw=0;
  const stages=range(n).map(i=>{
    const x=(a>>i)&1,y=(b>>i)&1,cin=carry;
    const r=adder(x,y^m,cin);
    carry=r.carry;
    raw|=r.sum<<i;
    return {x,y,cin,...r};
  });
  const overflow=stages.at(-1).cin^carry;
  const value=signed&&raw>=2**(n-1)?raw-2**n:raw;
  return {n,m,signed,a,b,stages,raw,value,carry,overflow};
}
function rippleSteps(f){
  const {n,m,a,b,stages,value}=ripple(f);
  const frames=[{pos:-1,code:'A = '+bits(a,n)+' · B = '+bits(b,n)+' · M = '+m,
    message:m?'B의 모든 비트를 반전하고 최초 올림을 1로 설정':'B를 유지하고 최초 올림을 0으로 설정'}];
  stages.forEach(({x,y,cin,sum,carry},i)=>{
    frames.push({pos:i,code:x+' + '+(y^m)+' + '+cin+' = '+carry+sum+'₂',message:'FA '+i+'에서 합 '+sum+'과 올림 '+carry+' 계산'});
    if(i<n-1) frames.push({pos:i,move:true,code:'C'+(i+1)+' = '+carry,message:'FA '+(i+1)+'의 입력으로 올림 전달'});
  });
  frames.push({pos:n,code:a+(m?' − ':' + ')+b+' = '+(m?a-b:a+b)+' → '+value,message:'저장된 결과와 범위 초과 여부 확인'});
  return frames;
}
function rippleView(f,step){
  const {n,m,signed,stages,raw,value,carry,overflow}=ripple(f);
  const pos=step?.pos??-1;
  const svg=stages.map(({x,y,cin,sum},i)=>{
    const p=64+(n-1-i)*120;
    const ready=i===0||i<=pos||i===pos+1&&step?.move;
    return caption(p+13,15,'A='+x)+caption(p+67,15,'B='+y)+trace('M'+(p+13)+' 26V115',x)+
      trace('M'+(p+67)+' 26V46',y)+caption(p+67,60,'⊕ M='+m)+trace('M'+(p+67)+' 74V115',y^m,!!m)+
      caption(p+50,92,y^m)+block(p,115,86,48,'FA '+i,i===pos)+
      trace('M'+(p+120)+' 139h-34',ready?cin:0,!!step?.move&&i===pos+1)+
      caption(p+103,124,ready?cin:'·')+caption(p+103,157,'←')+
      trace('M'+(p+43)+' 163v20',i<=pos?sum:0)+caption(p+43,199,i<=pos?sum:'·');
  }).join('');
  const status=signed?'Overflow = '+overflow+(overflow?' · 범위 초과':''):m?'Borrow = '+(1-carry):'Carry-out = '+carry;
  return '<div class="ripple">'+diagram(n*120+100,218,'오른쪽부터 자리올림 전달',svg+caption(31,139,pos>=n-1?'C='+carry:'Cout')+trace('M64 139H53',pos>=n-1?carry:0))+'</div>'+
    result(pos===n?bits(raw,n)+'₂ → '+value+' · '+status+((signed||m)?' · Carry-out = '+carry:''):'M = '+m+' · 각 B 비트 ⊕ M · 최초 Cin = '+m)+
    '<p>부호 있는 연산은 최상위 자리의 입력 올림과 출력 올림이 다르면 오버플로예요. 부호 없는 뺄셈은 Carry-out이 0이면 빌림이 발생해요</p>';
}
lesson(2,'전가산기를 연결해 오른쪽부터 올림이 전달되는 과정을 단계별로 살펴봐요. 뺄셈은 B의 비트를 뒤집고 1을 더하는 2의 보수를 이용해요',
  '리플 캐리 가감산기',choice('width','비트 수',[4,8])+choice('op','연산',['덧셈','뺄셈'])+choice('kind','해석',['부호 없음','부호 있음'])+
  number('a','A',5,0,15)+number('b','B',3,0,15),rippleView,rippleSteps,null,null,f=>{
    const size=2**(+f.width.value),offset=f.kind.selectedIndex*size/2;
    for(const input of [f.a,f.b]){input.min=-offset;input.max=size-offset-1}
  });
