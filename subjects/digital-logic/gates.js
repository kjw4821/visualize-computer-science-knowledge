'use strict';

function universal(op,target) {
  const invert=x=>[op,x,x];
  if(target==='NOT') return invert('A');
  if(target===(op==='NAND'?'AND':'OR')) return invert([op,'A','B']);
  return [op,invert('A'),invert('B')];
}
function gateView(expr,f,n,outputs){
  const values=signals(f,n);
  return '<div class="pair">'+circuit(expr,values)+truth(n,outputs,values)+'</div>'+
    result('Y = '+formula(expr)+' = '+evaluate(expr,values))+
    '<p>초록색 선은 1, 회보라색 선은 0 · 게이트 안의 숫자는 반전까지 반영한 출력</p>';
}
lesson(0,'AND는 두 입력이 모두 1일 때, OR는 하나 이상이 1일 때 1을 출력해요. NOT은 입력 하나를 반전해요',
  '기본 게이트와 진리표',choice('op','게이트',['AND','OR','NOT'])+switches,f=>{
    const op=f.op.value,n=op==='NOT'?1:2,expr=[op,...vars(n)];
    return gateView(expr,f,n,{[op]:expr});
  });

lesson(1,'출력의 작은 원은 반전을 뜻해요. NAND와 NOR는 각각 한 종류만으로 모든 논리 함수를 만들 수 있는 범용 게이트예요',
  '반전과 범용 게이트',choice('op','사용 게이트',['NAND','NOR'])+choice('target','구성',['기본 동작','NOT','AND','OR'])+switches,f=>{
    const op=f.op.value,target=f.target.value;
    if(!f.target.selectedIndex){
      const outputs=Object.fromEntries(['AND','NAND','OR','NOR'].map(x=>[x,[x,'A','B']]));
      return gateView(outputs[op],f,2,outputs);
    }
    const expr=universal(op,target);
    return gateView(expr,f,target==='NOT'?1:2,{[target]:expr});
  });

lesson(2,'두 입력이 다르면 XOR가, 같으면 XNOR가 1을 출력해요. 반가산기는 XOR로 두 비트의 합을 구해요',
  '두 입력의 일치 여부',choice('op','게이트',['XOR','XNOR'])+switches+toggle('expand','기본 게이트로 보기'),f=>{
    const op=f.op.value;
    const outputs={XOR:['XOR','A','B'],XNOR:['XNOR','A','B']};
    const xor=['OR',['AND',['NOT','A'],'B'],['AND','A',['NOT','B']]];
    return gateView(f.expand.checked?(op==='XOR'?xor:['NOT',xor]):outputs[op],f,2,outputs);
  });
