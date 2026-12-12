'use strict';

const series=(name,label,value,max=16)=>`<label>${label}<input name="${name}" type="text" inputmode="numeric" pattern="[01]{1,${max}}" maxlength="${max}" required value="${value}"></label>`;
const strip=(s,index=-1)=>'<div class="strip">'+[...s].map((v,i)=>`<b class="${i===index?'now':''}">${v}</b>`).join('')+'</div>';
const pair=(a,b)=>'<div class="pair"><div>'+a+'</div><div>'+b+'</div></div>';

function waves(samples,labels,edge=1){
  const dx=Math.min(46,560/Math.max(12,samples.length)),end=88+dx*samples.length,h=labels.length*40+28;
  let svg=samples.map((s,i)=>{
    const x=88+i*dx;
    const valid=i&&s.CLK===edge&&samples[i-1].CLK!==edge;
    return `<path class="tick ${valid?'edge':''}" d="M${x} 4V${h-22}"/>`+(samples.length<=18||i%2===0?caption(x+dx/2,h-12,i):'');
  }).join('');
  labels.forEach((name,j)=>{
    const y=j*40+12;
    svg+=caption(35,y+10,name)+caption(75,y,1)+caption(75,y+20,0);
    const path=samples.map((s,i)=>(i?'V':'M88 ')+(y+(s[name]?0:20))+'h'+dx).join('');
    svg+='<path class="wave" d="'+path+'"/>';
  });
  return diagram(666,h,'시간에 따른 '+labels.join(', ')+' 신호',svg+`<path class="cursor" d="M${end} 4V${h-22}"/>`);
}

// Freeze the inputs at each step. Manual edits replace the remaining timeline.
function sequence(index,intro,title,controls,build,view,live=[],prepare=()=>{},click){
  const root=document.createElement('div');
  root.className='digital seq';
  root.hidden=index!==0;
  panel.append(root);
  root.innerHTML=`<p class="intro">${intro}</p><form novalidate><div class="array-controls">${controls}</div>
    <p role="alert" hidden></p><div class="array-visual"><div class="visual-heading"><h3>${title}</h3>
    <button class="reset-button">시작</button></div><div class="board"></div></div></form>${playbackMarkup}`;
  const form=root.querySelector('form'),fields=form.elements,board=root.querySelector('.board'),error=root.querySelector('[role=alert]');
  const get=id=>root.querySelector('[data-id="'+id+'"]'),auto=get('auto'),start=form.querySelector('.reset-button');
  const inputs=[...form.querySelectorAll('input,select')],timer=new StepPlayer(1000);
  let cursor=-1,frames=[],history=[];
  function read(){
    return Object.fromEntries(inputs.map(el=>[el.name,el.type==='checkbox'?+el.checked:el.tagName==='SELECT'?el.selectedIndex:el.type==='number'?+el.value:el.value]));
  }
  function rebuild(){
    prepare(fields);
    const bad=inputs.find(el=>!el.disabled&&!el.validity.valid);
    start.disabled=!!bad;
    error.hidden=!bad;
    if(bad){
      error.textContent=bad.type==='number'?bad.min+'~'+bad.max+' 사이의 정수를 입력하세요':'0과 1로 이루어진 1~'+bad.maxLength+'자리 비트열을 입력하세요';
      if(cursor>=0){ timer.stop(); cursor=-1; history=[]; inputs.forEach(el=>el.disabled=false); get('controls').hidden=get('feedback').hidden=true; start.textContent='시작'; }
      board.replaceChildren();
      return;
    }
    const current=read();
    frames=build(current,i=>history[i]??current);
    paint();
  }
  function paint(){
    const active=cursor>=0,done=cursor===frames.length-1,frame=frames[Math.max(cursor,0)];
    const config=history[cursor]??frame.input??read();
    for(const el of inputs){
      if(live.includes(el.name)){
        if(el.type==='checkbox') el.checked=!!config[el.name];
        else el.value=config[el.name];
      }
      el.disabled=active&&!done&&(auto.checked||!live.includes(el.name));
    }
    const template=document.createElement('template');
    template.innerHTML=view(frame,config,frames.slice(0,Math.max(cursor,0)+1));
    patchBoard(board,template.content);
    board.querySelectorAll('[data-action]').forEach(b=>b.disabled=active&&!done&&auto.checked);
    start.textContent=!active?'시작':done?'다시 시작':'↺ 초기화';
    get('feedback').hidden=get('controls').hidden=!active;
    get('code').textContent=frame.code;
    get('description').textContent=frame.message;
    get('step').textContent=(cursor+1)+' / '+frames.length;
    get('mode').textContent=done?'완료':auto.checked?'자동 진행':'수동 진행';
    get('prev').disabled=cursor<=0;
    get('next').disabled=done;
    const fill=document.createElement('span');
    fill.className='step-progress-fill '+(done?'complete':auto.checked?'running':'manual');
    fill.style.animationDuration='1s';
    if(!auto.checked) fill.style.transform='scaleX('+((cursor+1)/frames.length)+')';
    get('progress').replaceChildren(fill);
  }
  function play(){
    timer.stop();
    if(auto.checked&&cursor>=0&&cursor<frames.length-1) timer.play(()=>{
      cursor++;paint();return cursor<frames.length-1;
    });
  }
  function clear(){
    timer.stop();cursor=-1;history=[];
    inputs.forEach(el=>el.disabled=false);
    get('feedback').hidden=get('controls').hidden=true;
    start.textContent='시작';
    rebuild();
  }
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(cursor>=0&&cursor<frames.length-1){form.reset();clear();return}
    history=[];cursor=0;rebuild();play();
  });
  form.addEventListener('input',e=>{
    if(cursor<0||cursor===frames.length-1||!live.includes(e.target.name)){clear();return}
    const before=history[cursor]??frames[cursor].input??read();
    history=range(cursor+1).map(i=>history[i]??frames[i].input??before);
    history[cursor]=read();
    rebuild();
  });
  board.addEventListener('click',e=>{
    const b=e.target.closest('[data-action]');
    if(b&&click) click(fields,+b.dataset.action);
  });
  auto.onchange=()=>{paint();play()};
  for(const [key,delta] of [['prev',-1],['next',1]]) get(key).onclick=()=>{
    const old=read();
    cursor+=delta;
    if(!history[cursor]) history[cursor]=frames[cursor].input??old;
    paint();play();
  };
  panel.addEventListener('lesson-tab-change',e=>{
    root.hidden=e.detail!=='tab-'+index;
    if(root.hidden&&cursor>=0&&cursor<frames.length-1) clear();
  });
  clear();
}
