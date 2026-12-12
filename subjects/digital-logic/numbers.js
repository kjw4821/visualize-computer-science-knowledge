'use strict';

lesson(0,'각 비트의 자릿값은 오른쪽부터 1, 2, 4, 8 순으로 두 배씩 증가해요. 비트를 눌러 1인 자리의 합을 확인해 보세요',
  '8비트 진법 변환',number('v','10진수',45,0,255)+choice('group','비트 묶음',['없음','8진수','16진수']),f=>{
    const v=+f.v.value, size=[8,3,4][f.group.selectedIndex];
    const weights=[];
    const cells=[...bits(v,8)].map((b,i)=>{
      const weight=1<<(7-i);
      if(+b) weights.push(weight);
      return `<div class="bit ${+b?'on':''} ${i&&(8-i)%size===0?'split':''}">${weight}
        ${action(i,b,weight+' 자리 '+b,+b?'one':'')}</div>`;
    });
    return '<div class="digits">'+cells.join('')+'</div>'+result((weights.join(' + ')||'0')+' = '+v)+
      table(['2진수','8진수','10진수','16진수'],[row([bits(v,8),v.toString(8),v,v.toString(16).toUpperCase()])]);
  },null,(f,i)=>f.v.value=+f.v.value^(1<<(7-i)));

const signedBits = v => {
  const s=bits(v,8);
  return '<b class="sign">'+s[0]+'</b>'+s.slice(1);
};
lesson(1,'부호 있는 8비트 정수의 맨 왼쪽은 부호 비트예요. 음수의 2의 보수 표현은 절댓값의 비트를 모두 뒤집고 1을 더해 구해요',
  '8비트 정수 표현 비교',number('v','정수',-13,-128,127), (f,step)=>{
    const v=+f.v.value, a=Math.abs(v), neg=v<0;
    const show=(stage,value)=>!step||step.stage>=stage?value:'· · · · · · · ·';
    return table(['표현','비트','범위','0의 표현'],[
      row(['부호 없는 절댓값',bits(a,8),'0 ~ 255','한 가지']),
      row(['부호와 절댓값',v===-128?'표현 불가':signedBits(a+(neg?128:0)),'−127 ~ 127','+0, −0']),
      row(['1의 보수',show(1,v===-128?'표현 불가':signedBits(neg?~a:a)),'−127 ~ 127','+0, −0']),
      row(['2의 보수',show(2,signedBits(v)),'−128 ~ 127','한 가지'])
    ])+result(step?.code??(v+' → '+bits(v,8)))+
      (v===-128?'<p>128은 부호 없는 크기로만 사용하며 8비트 부호 표현 중 2의 보수만 −128을 나타낼 수 있어요</p>':'');
  },f=>{
    const v=+f.v.value,a=Math.abs(v);
    const frames=[{stage:0,code:a+' → '+bits(a,8),message:'절댓값을 8비트로 표현'}];
    if(v<0) frames.push({stage:1,code:'NOT '+bits(a,8)+' = '+bits(~a,8),message:'8개 비트를 모두 반전'},
      {stage:2,code:bits(~a,8)+' + 1 = '+bits(v,8),message:'반전한 값에 1을 더함'});
    frames.push({stage:2,code:bits(v,8)+' = '+v,message:v<0?'2의 보수 표현 완성':'0과 양수는 반전 없이 그대로 표현'});
    return frames;
  });

function bounds(f) {
  const n=+f.width.value, signed=f.kind.selectedIndex===0, limit=2**n;
  const min=signed?-limit/2:0, max=signed?limit/2-1:limit-1;
  return {n,signed,limit,min,max};
}
function addition(f) {
  const {n,signed,limit,min,max}=bounds(f);
  const a=+f.a.value,b=+f.b.value;
  const sum=(a+b)&(limit-1), value=signed&&sum>=limit/2?sum-limit:sum;
  const carry=[0], frames=[];
  for(let i=0;i<n;i++){
    const x=(a>>i)&1,y=(b>>i)&1,total=x+y+carry[i];
    carry.push(total>>1);
    frames.push({i,code:x+' + '+y+' + '+carry[i]+' = '+bits(total,2)+'₂',
      message:(i+1)+'번째 자리의 합 '+(total&1)+' · 왼쪽으로 올림 '+carry[i+1]});
  }
  frames.push({i:n,code:a+' + '+b+' = '+(a+b)+' → '+value,message:(a+b>max||a+b<min)?'표현 범위를 벗어나 오버플로 발생':'표현 범위 안에서 덧셈 완료'});
  return {n,a,b,signed,carry,sum,value,frames,min,max};
}
lesson(2,'오른쪽부터 두 비트와 이전 자리의 올림을 더해요. 부호 없는 덧셈은 마지막 올림으로, 부호 있는 덧셈은 부호 자리로 들어오는 올림과 나가는 올림의 차이로 범위 초과를 판정해요',
  '이진 세로셈',choice('width','비트 수',[4,8])+choice('kind','해석',['부호 있음','부호 없음'])+number('a','A',5,-8,7)+number('b','B',6,-8,7), (f,step)=>{
    const {n,a,b,signed,carry,sum,value,min,max}=addition(f);
    const pos=step?.i??-1;
    const line=(label,fn)=>row([label,...range(n).reverse().map(i=>`<span class="${pos===i?'here':''}">${fn(i)}</span>`)]);
    const overflow=carry[n]!==carry[n-1];
    return table(['자리',...range(n).reverse().map(i=>i===n-1&&signed?-(2**i):2**i)],[
      line('올림 입력',i=>i<=pos+1?'<span class="'+(i===pos+1&&carry[i]?'carry':'')+'">'+carry[i]+'</span>':'·'),line('A',i=>(a>>i)&1),line('+ B',i=>(b>>i)&1),line('합',i=>i<=pos?(sum>>i)&1:'·')
    ])+result(pos===n?'결과 '+value+' · Carry-out = '+carry[n]+' · 부호 있는 Overflow = '+Number(overflow):'표현 범위 '+min+' ~ '+max)+
    (pos===n?'<p>같은 비트 '+bits(sum,n)+'의 해석 · 부호 없음 '+sum+' / 부호 있음 '+(sum>=2**(n-1)?sum-2**n:sum)+'</p>':'');
  },f=>addition(f).frames,null,null,f=>{
    const {min,max}=bounds(f);
    for(const input of [f.a,f.b]) {input.min=min;input.max=max}
  });
