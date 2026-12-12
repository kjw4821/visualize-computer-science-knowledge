'use strict';

const and=(a,b)=>['AND',a,b], or=(a,b)=>['OR',a,b], not=a=>['NOT',a];
const laws=[
  ['항등 법칙',1,or('A',0),'A'],
  ['지배 법칙',1,or('A',1),1],
  ['멱등 법칙',1,and('A','A'),'A'],
  ['보수 법칙',1,or('A',not('A')),1],
  ['이중 부정',1,not(not('A')),'A'],
  ['교환 법칙',2,or('A','B'),or('B','A')],
  ['결합 법칙',3,or(or('A','B'),'C'),or('A',or('B','C'))],
  ['분배 법칙',3,and('A',or('B','C')),or(and('A','B'),and('A','C'))],
  ['흡수 법칙',2,or('A',and('A','B')),'A'],
  ['드모르간 법칙 · AND',2,not(and('A','B')),or(not('A'),not('B'))],
  ['드모르간 법칙 · OR',2,not(or('A','B')),and(not('A'),not('B'))]
];
lesson(0,'부울 대수에서 +는 OR, ·는 AND, 윗줄은 NOT을 뜻해요. 두 식이 모든 입력에서 같은 출력을 내는지 확인해 보세요',
  '논리식과 회로 비교',choice('law','법칙',laws.map(x=>x[0]),9)+switches+toggle('C','C'),f=>{
    const [,n,left,right]=laws[f.law.selectedIndex],values=signals(f,n);
    return '<div class="pair">'+[left,right].map((e,i)=>'<div>'+result((i?'우변':'좌변')+' · '+formula(e))+circuit(e,values)+'</div>').join('')+'</div>'+
      truth(n,{좌변:left,우변:right},values,true)+result('모든 입력 조합에서 출력이 같으므로 두 식은 논리적 동치');
  });

function term(pattern,pos=false){
  const literals=[...pattern].map((b,i)=>{
    const x='ABCD'[i];
    if(b==='-') return '';
    return b===(pos?'1':'0')?'<span class="bar">'+x+'</span>':x;
  }).filter(Boolean);
  return pos?'('+literals.join(' + ')+')':literals.join('')||'1';
}
function editor(map) {
  let cells=[];
  function sync(f) {
    const n=+f.count.value;
    if(cells.length!==2**n) cells=range(2**n).map(i=>i%2);
    return n;
  }
  function click(f,key){
    const i=Number(key.slice(1));
    if(key==='zeros'||key==='ones') cells.fill(Number(key==='ones'));
    else cells[i]=cells[i]===0?1:cells[i]===1&&map?'X':0;
  }
  function render(f,step) {
    const n=sync(f),pos=!map&&!!f.format.selectedIndex;
    const button=(i,prefix)=>action(prefix+i,cells[i],bits(i,n)+' 출력 '+cells[i],cells[i]===1?'one':cells[i]==='X'?'dont':'');
    const rows=range(cells.length).map(i=>row([i,...bits(i,n),button(i,'t')],'line line-'+i));
    const grid=table(['번호',...vars(n),'F'],rows);
    const chosen=range(cells.length).filter(i=>cells[i]===(pos?0:1));
    const terms=chosen.map(i=>`<span data-term="${i}">${term(bits(i,n),pos)}</span>`);
    const notation=(pos?'Π M':'Σ m')+'('+chosen.join(', ')+')';
    const display=map?mapView(n,cells,button,step):result('F = '+notation)+
      result('F = '+(terms.join(pos?' · ':' + ')||(pos?'1':'0')));
    return '<div class="pair editor"><div>'+grid+'</div><div>'+display+'</div></div>';
  }
  const common=choice('count','변수 수',[2,3,4],map?2:1);
  const rootIndex=map?2:1;
  lesson(rootIndex,map?'행과 열은 한 비트만 달라지는 그레이 코드 순서예요. 셀을 눌러 0 → 1 → X로 바꾸세요. X는 간소화에 유리할 때만 1로 포함할 수 있어요':
    '출력 F를 눌러 함수를 바꿔 보세요. SOP는 출력이 1인 행의 최소항을 더하고, POS는 출력이 0인 행의 최대항을 곱해요',
    map?'카르노 맵 간소화':'진리표와 표준형',common+(map?'':choice('format','표준형',['SOP · 최소항의 합','POS · 최대항의 곱'])+
    action('zeros','전체 0','전체 0')+action('ones','전체 1','전체 1')),
    render,map?f=>mapSteps(sync(f),cells):null,click,()=>cells=[]);
  const root=panel.lastElementChild;
  root.querySelector('.array-controls').addEventListener('click',e=>{
    if(!e.target.dataset.action) return;
    click(null,e.target.dataset.action);
    root.querySelector('form').dispatchEvent(new Event('input'));
  });
  function highlight(e){
    const line=e.target.closest('.line');
    root.querySelectorAll('[data-term]').forEach(el=>el.classList.toggle('here',!!line?.classList.contains('line-'+el.dataset.term)));
  }
  for(const event of ['mouseover','focusin']) root.addEventListener(event,highlight);
  root.addEventListener('mouseleave',highlight);
}
function mapSteps(n,cells) {
  const {primes,groups,cost,ones}=minimize(cells,n);
  const frames=[{groups:[],code:'Σ m('+ones.join(', ')+')',message:'진리표의 출력을 그레이 코드 순서로 배치'},
    {groups:primes.slice(0,1),code:'최대 묶음 '+(primes[0]?.indices.length??0)+'칸',message:'0을 포함하지 않고 1을 포함하는 가장 큰 묶음 탐색'}];
  groups.forEach((g,i)=>{
    const selected=groups.slice(0,i+1);
    frames.push({groups:selected,code:'G'+(i+1)+' = {'+g.indices.join(', ')+'}',message:'모든 1을 덮는 최소 곱항 조합에서 묶음 선택'},
      {groups:selected,code:vars(n).join('')+' = '+g.pattern,message:'고정된 비트는 유지하고 바뀌는 자리는 −로 표시'},
      {groups:selected,simplify:true,code:g.pattern+' → '+term(g.pattern).replaceAll('<span class="bar">','¬').replaceAll('</span>',''),message:'바뀌는 변수를 제거해 곱항 생성'});
  });
  frames.push({groups,cost,ones,code:'곱항 '+groups.length+'개 · 리터럴 '+cost+'개',message:'곱항 수를 최소화하고 동률이면 리터럴 수가 적은 식 선택'});
  return frames;
}
function mapView(n,cells,button,step) {
  const r=Math.floor(n/2);
  const gray=k=>range(2**k).map(i=>bits(i^(i>>1),k));
  const cols=gray(n-r), rows=gray(r);
  const groups=step?.groups??[];
  const indices=rows.map(a=>cols.map(b=>parseInt(a+b,2)));
  const grid=indices.map((line,y)=>row([rows[y],...line.map((i,x)=>{
    const outlines=groups.map((g,j)=>{
      if(!g.indices.includes(i)) return '';
      const edges=[[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dy])=>g.indices.includes(indices[y+dy]?.[x+dx])?'0':'2px');
      return `<i class="outline" style="--h:${(260+137*j)%360};inset:${2+j%3*3}px;border-width:${edges.join(' ')}"></i>`;
    }).join('');
    return '<div class="cell">'+outlines+button(i,'m')+'</div>';
  })]));
  let html='<div class="map">'+table([vars(n).slice(0,r).join('')+' / '+vars(n).slice(r).join(''),...cols],grid)+'</div>'+
    '<p>상하 끝과 좌우 끝도 서로 이웃해요. 1, 2, 4, 8, 16칸의 직사각형으로 묶고 필요하면 겹쳐요</p>';
  html+=groups.map((g,j)=>`<p class="legend" style="--h:${(260+137*j)%360}">G${j+1} · ${g.indices.join(', ')} → ${g.pattern} ${step.simplify||step.complete?' → '+term(g.pattern):''}</p>`).join('');
  if(step?.complete) html+=result('F = '+(groups.map(g=>term(g.pattern)).join(' + ')||'0'))+
    table(['비교','간소화 전','간소화 후'],[row(['곱항',step.ones.length,groups.length]),row(['리터럴',step.ones.length*n,step.cost])]);
  return html;
}
editor(false);
editor(true);
