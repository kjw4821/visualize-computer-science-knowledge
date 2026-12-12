'use strict';

function diagram(width,height,title,body){
  return `<div class="network"><svg viewBox="0 0 ${width} ${height}" style="width:${width}px;min-width:${Math.round(width*.76)}px" role="img" aria-label="${title}">${body}</svg></div>`;
}
const caption=(x,y,text)=>`<text x="${x}" y="${y+5}">${text}</text>`;
function trace(d,value,chosen=false){
  return (chosen?`<path class="route" d="${d}"/>`:'')+
    `<path class="wire s${value}" d="${d}"/>`;
}
function block(x,y,w,h,name,active=false){
  return `<rect class="gate ${active?'current':''}" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`+caption(x+w/2,y+h/2,name);
}
function symbol(x,y,op){
  const shape=op==='AND'?'M0 -20H28A20 20 0 0 1 28 20H0Z':'M0 -20Q34 -22 48 0Q34 22 0 20Q14 0 0 -20Z';
  return `<g transform="translate(${x} ${y})"><path class="gate" d="${shape}"/>${op==='XOR'?'<path class="arc" d="M-6 -20Q8 0 -6 20"/>':''}</g>`;
}
function layout(graph,grid,summary){
  return '<div class="pair combo">'+graph+'<div>'+grid+'</div></div>'+result(summary);
}
const bitInput=(key,on=false)=>toggle(key,key,on);
function readBit(f,key,visible=true){
  const field=f[key];
  field.parentElement.hidden=!visible;
  field.nextSibling.textContent=key+' = '+Number(field.checked);
  return +field.checked;
}
const legend='<p>초록색은 1, 회보라색은 0 · 보라색 테두리는 선택된 경로</p>';
