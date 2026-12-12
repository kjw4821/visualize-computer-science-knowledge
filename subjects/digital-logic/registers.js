'use strict';

const widthChoice=choice('width','비트 수',[4,8]);
const widthOf=c=>c.width?8:4;
function bankDiagram(q,n){
  const w=n*78+60;
  return diagram(w,126,'공통 클록에 연결된 레지스터',caption(28,14,'CLK')+trace('M54 14H'+(w-40),1)+
    [...bits(q,n)].map((v,i)=>{
      const x=55+i*78;
      return trace('M'+(x+10)+' 14V40',1)+block(x,40,62,42,'D FF')+trace('M'+(x+31)+' 82V99',+v)+caption(x+31,111,'Q'+(n-i-1)+'='+v);
    }).join(''));
}
function registerFrames(c,at){
  let q=0;
  return range(9).map(i=>{
    const input=at(i),prev=q,source=at(Math.max(0,i-1));
    if(i) q=source.Clear?0:source.Load?source.data:q;
    return {q,input,code:'Q: '+bits(prev,widthOf(c))+' → '+bits(q,widthOf(c)),
      message:!i?'초기 상태 · 다음 상승 에지 전에 입력 설정':source.Clear?'동기식 Clear로 모든 비트 초기화':source.Load?'상승 에지에서 모든 비트를 동시에 저장':'Load가 0이므로 기존 값 유지'};
  });
}
sequence(0,'D 플립플롭 여러 개가 한 클록을 공유해요. 다음 상승 에지에서 Clear가 Load보다 우선해요. 수동 진행 중에도 입력 비트를 누를 수 있어요',
  '병렬 입력과 병렬 출력',widthChoice+number('data','입력값',11,0,15)+bitInput('Load',true)+bitInput('Clear'),
  registerFrames,(frame,c,history)=>{
    const n=widthOf(c);
    return '<div class="strip">'+[...bits(c.data,n)].map((v,i)=>action(n-i-1,v,'입력 '+(n-i-1)+'번 비트 '+v,+v?'one':'')).join('')+'</div>'+
      bankDiagram(frame.q,n)+result('입력 '+bits(c.data,n)+' → 저장값 '+bits(frame.q,n)+'₂ = '+frame.q)+
      table(['상승 에지','저장값'],history.slice(-4).map((s,i)=>row([Math.max(0,history.length-4)+i,bits(s.q,n)])));
  },['data','Load','Clear'],f=>f.data.max=f.width.selectedIndex?255:15,(f,i)=>{
    f.data.value=+f.data.value^(1<<i);
    f.data.dispatchEvent(new Event('input',{bubbles:true}));
  });

function shiftFrames(c){
  const n=widthOf(c),mask=(1<<n)-1,parallel=c.kind>=2;
  let q=c.initial,out='';
  const count=parallel?c.kind===3?1:n+1:c.stream.length;
  return range(count+1).map(i=>{
    const prev=q,load=parallel&&i===1;
    const bit=parallel?0:+c.stream[i-1];
    if(load) q=c.data;
    else if(i){
      out+=c.dir?(q>>(n-1)):(q&1);
      q=c.dir?((q<<1)&mask)|bit:(q>>1)|(bit<<(n-1));
    }
    return {q,out,load,i,code:bits(prev,n)+' → '+bits(q,n),
      message:!i?'초기 저장값 확인':load?'병렬 입력을 한 번에 저장':(c.dir?'왼쪽':'오른쪽')+'으로 한 칸 이동 · 입력 '+bit+' · 밀려난 비트 '+out.at(-1)};
  });
}
sequence(1,'S는 직렬, P는 병렬을 뜻해요. SISO와 SIPO는 비트열의 왼쪽부터 입력하고 PISO는 병렬 저장 후 빈 자리를 0으로 채워요. PIPO는 이동 없이 병렬로 저장해요',
  '클록마다 데이터 이동',choice('kind','방식',['SISO','SIPO','PISO','PIPO'])+widthChoice+choice('dir','방향',['오른쪽','왼쪽'])+
  number('initial','초깃값',10,0,15)+series('stream','직렬 입력','1100')+number('data','병렬 입력',11,0,15),
  shiftFrames,(frame,c)=>{
    const n=widthOf(c),move=frame.i&&!frame.load;
    return (c.kind<2?'직렬 입력'+strip(c.stream,frame.i-1):'병렬 입력'+strip(bits(c.data,n)))+
      '<p>'+(c.kind===3?'동시 저장':c.dir?'← 왼쪽 이동':'오른쪽 이동 →')+'</p>'+
      '<div class="shift" data-step="'+frame.i+'">'+strip(bits(frame.q,n)).replace('class="strip"','class="strip '+(move?(c.dir?'left':'right')+(frame.i%2?'Odd':'Even'):'')+'"')+'</div>'+
      result(c.kind%2?'병렬 출력 '+bits(frame.q,n):'누적 직렬 출력 '+(frame.out||'—'));
  },[],f=>{
    const mode=f.kind.selectedIndex;
    for(const el of [f.initial,f.data]) el.max=f.width.selectedIndex?255:15;
    f.dir.parentElement.hidden=mode===3;
    f.stream.parentElement.hidden=mode>=2;
    f.data.parentElement.hidden=mode<2;
    if(mode>=2) f.stream.value=f.stream.defaultValue;
    else f.data.value=f.data.defaultValue;
  });

function counterFrames(c){
  const n=c.sizeChoice?4:3,mod=c.decimal?10:2**n;
  let q=c.initial;
  const frames=[{a:q,b:q,t:0,code:bits(q,n),message:'초기 카운트'}];
  for(let t=1;t<=8;t++){
    const old=q;
    q=(q+1)%mod;
    let temp=old;
    const ripple=[];
    for(let j=0;j<n;j++){
      temp^=1<<j;
      ripple.push(temp);
      if(temp>>j&1) break;
    }
    if(temp===10&&mod===10) ripple.push(0);
    const steps=c.detail?ripple:[q];
    steps.forEach((a,j)=>frames.push({a,b:q,t,old,j,code:'CLK '+t+' · '+bits(a,n)+' / '+bits(q,n),
      message:j===steps.length-1?'전파 완료 · 두 카운터 모두 '+q:'전파 지연 '+(j+1)+'단계 · 비동기식의 일시적인 값 '+a}));
  }
  return frames;
}
function counterDiagram(q,n,sync){
  return diagram(n*110+68,106,sync?'공통 클록':'직렬 클록',caption(29,20,'CLK')+
    trace('M52 20H'+(sync?n*110+4:80),1)+range(n).map(i=>{
      const x=66+i*110,v=q>>i&1;
      return block(x,42,78,40,'T FF '+i)+caption(x+39,97,'Q'+i+'='+v)+
        (sync||!i?trace('M'+(x+14)+' 20V42',1):'')+
        (!sync&&i<n-1?trace('M'+(x+78)+' 62h32',v)+caption(x+94,47,'→'):'');
    }).join(''));
}
sequence(2,'비동기식은 앞단 Q의 하강 에지가 다음 단을 구동해요. 동기식은 공통 에지에서 하위 비트가 모두 1인 자리만 반전해요. 비교를 위해 1단의 지연을 확대하고 동기식 지연은 같다고 가정해요',
  '비동기식과 동기식의 전파 지연',choice('sizeChoice','비트 수',[3,4],1)+number('initial','초기 카운트',7,0,15)+toggle('detail','전파 지연 상세 보기',true)+toggle('decimal','MOD-10'),
  counterFrames,(frame,c)=>{
    const n=c.sizeChoice?4:3;
    return ['비동기식','동기식'].map((name,i)=>{
      const q=i?frame.b:frame.a;
      return result(name+' · '+bits(q,n)+'₂ = '+q)+counterDiagram(q,n,i);
    }).join('')+'<p>'+(c.decimal?'MOD-10은 동기식에서 9 다음에 0을 저장하고 비동기식은 1010을 감지해 초기화해요':'비동기식 T = 1 · 동기식 '+range(n).map(i=>'T'+i+' = '+(i?range(i).map(j=>'Q'+j).join('·'):'1')).join('　'))+'</p>';
  },[],f=>{
    if(!f.sizeChoice.selectedIndex) f.decimal.checked=false;
    f.decimal.parentElement.hidden=!f.sizeChoice.selectedIndex;
    f.initial.max=f.sizeChoice.selectedIndex?f.decimal.checked?9:15:7;
  });
