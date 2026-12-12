'use strict';

// An expression is a signal name, a constant or [gate, ...inputs].
function evaluate(expr,values) {
  if(!Array.isArray(expr)) return Number(values[expr]??expr);
  const [op,...children]=expr;
  const [a,b]=children.map(x=>evaluate(x,values));
  return {AND:a&b,OR:a|b,NOT:1-a,NAND:1-(a&b),NOR:1-(a|b),XOR:a^b,XNOR:1-(a^b)}[op];
}
function formula(expr) {
  if(!Array.isArray(expr)) return String(expr);
  const [op,a,b]=expr;
  const wrap=x=>Array.isArray(x)&&x[0]!=='NOT'?'('+formula(x)+')':formula(x);
  const bin={AND:'·',OR:' + ',XOR:' ⊕ ',NAND:'·',NOR:' + ',XNOR:' ⊕ '};
  const inner=op==='NOT'?formula(a):wrap(a)+bin[op]+wrap(b);
  return ['NOT','NOR','NAND','XNOR'].includes(op)?'<span class="bar">'+inner+'</span>':inner;
}
function circuit(expr,values) {
  const depth=e=>Array.isArray(e)?1+Math.max(...e.slice(1).map(depth)):0;
  let out='',count=0;
  function wire(path,v){
    out+='<path class="wire s'+v+'" d="'+path+'"/>';
  }
  function label(x,y,t){out+='<text x="'+x+'" y="'+(y+5)+'">'+t+'</text>'}
  function node(e){
    const v=evaluate(e,values);
    if(!Array.isArray(e)){
      const y=24+count++*46;
      label(26,y,typeof e==='number'?e:e+'='+v);
      return {x:50,y,v};
    }
    const [op,...children]=e;
    // Tied inputs share one source instead of duplicating the entire subtree.
    const tied=children.length===2&&children[0]===children[1];
    const sources=(tied?children.slice(0,1):children).map(node);
    if(tied) sources.push(sources[0]);
    const x=110+(depth(e)-1)*140,y=(sources[0].y+sources.at(-1).y)/2;
    const or=op.includes('OR'), invert=op.startsWith('N')||op==='XNOR';
    sources.forEach((s,i)=>{
      const end=y+(sources.length===1?0:i?10:-10);
      wire('M'+s.x+' '+s.y+' H'+(x-24)+' V'+end+' H'+(x+(or?7:0)),s.v);
    });
    const path=op==='NOT'?'M0 -21L48 0L0 21Z':or?'M0 -21Q35 -22 50 0Q35 22 0 21Q16 0 0 -21Z':'M0 -21H28A21 21 0 0 1 28 21H0Z';
    out+=`<g transform="translate(${x} ${y})"><path class="gate" d="${path}"/>
      ${op.includes('X')?'<path class="arc" d="M-6 -21Q10 0 -6 21"/>':''}
      ${invert?'<circle class="gate" cx="55" r="5"/>':''}</g>`;
    label(x+23,y,v);
    return {x:x+(invert?60:49),y,v};
  }
  const end=node(expr);
  wire('M'+end.x+' '+end.y+' h36',end.v);
  label(end.x+61,end.y,'Y='+end.v);
  const w=end.x+90,h=Math.max(60,count*46+4);
  return `<div class="diagram"><svg role="img" aria-label="출력 ${end.v}" style="width:${w}px" viewBox="0 0 ${w} ${h}">${out}</svg></div>`;
}
const vars = n=>'ABCD'.slice(0,n).split('');
const assignment = (n,i)=>Object.fromEntries(vars(n).map((x,j)=>[x,+bits(i,n)[j]]));
function truth(n,expressions,values,compare=false){
  const names=vars(n);
  return '<div class="truth '+(compare?'compare':'')+'">'+table([...names,...Object.keys(expressions)],range(2**n).map(i=>{
    const inputs=assignment(n,i);
    return row([...Object.values(inputs),...Object.values(expressions).map(e=>evaluate(e,inputs))],names.every(x=>inputs[x]===values[x])?'selected':'');
  }))+'</div>';
}
function signals(f,n) {
  return Object.fromEntries(vars(3).map((x,i)=>{
    const input=f[x];
    if(input) {
      input.parentElement.hidden=i>=n;
      input.nextSibling.textContent=x+' = '+Number(input.checked);
    }
    return [x,Number(input?.checked)];
  }));
}
const switches=toggle('A','A',true)+toggle('B','B');
