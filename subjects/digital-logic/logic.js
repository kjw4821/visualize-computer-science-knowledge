'use strict';

const range = n => Array.from({length:n}, (_,i) => i);
const bits = (v,n) => (v & ((1<<n)-1)).toString(2).padStart(n,'0');
const table = (heads,rows) => `<table><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
const row = (values,cls='') => `<tr class="${cls}">${values.map(v=>`<td>${v}</td>`).join('')}</tr>`;
const result = text => `<div class="answer">${text}</div>`;
const choice = (key,label,items,index=0) => `<label>${label}<select name="${key}">${items.map((x,i)=>`<option ${i===index?'selected':''}>${x}</option>`).join('')}</select></label>`;
const number = (key,label,value,min,max) => `<label>${label}<input name="${key}" type="number" required min="${min}" max="${max}" value="${value}"></label>`;
const toggle = (key,label,on=false) => `<label><input type="checkbox" name="${key}" ${on?'checked':''}>${label}</label>`;
const action = (id,value,label,cls='') => `<button type="button" data-action="${id}" aria-label="${label}" class="tile ${cls}">${value}</button>`;

// Preserve focus, scroll positions and SVG paths when only signal values change.
function patchBoard(parent, next) {
  const nodes = [...next.childNodes];
  nodes.forEach((source,index)=>{
    const current = parent.childNodes[index];
    if (!current) parent.append(source);
    else if (current.nodeName !== source.nodeName) current.replaceWith(source);
    else if (source.nodeType === Node.TEXT_NODE) {
      if (current.data !== source.data) current.data = source.data;
    } else {
      for (const key of current.getAttributeNames()) {
        if (key !== 'disabled' && !source.hasAttribute(key)) current.removeAttribute(key);
      }
      for (const {name,value} of source.attributes) {
        if (current.getAttribute(name) !== value) current.setAttribute(name,value);
      }
      patchBoard(current,source);
    }
  });
  while (parent.childNodes.length > nodes.length) parent.lastChild.remove();
}

function lesson(i, explanation, heading, inputs, render, build, click, reset, updateLimits) {
  const root = document.createElement('div');
  root.className = 'digital';
  root.hidden = i!==0;
  panel.append(root);
  root.innerHTML = `<p class="intro">${explanation}</p>
    <form novalidate data-id="form">
      <div class="array-controls">${inputs}</div>
      <p role="alert" data-id="error" hidden></p>
      <div class="array-visual">
        <div class="visual-heading"><h3>${heading}</h3><button class="reset-button" data-id="start">${build?'시작':'↺ 초기화'}</button></div>
        <div class="board" data-id="board" aria-live="polite"></div>
      </div>
    </form>${build ? playbackMarkup : ''}`;
  const get = key => key==='lesson'?root:root.querySelector('[data-id="'+key+'"]');
  const form = get('form'), fields = form.elements, board = get('board');
  const valid = () => {
    if(updateLimits) updateLimits(fields);
    const bad = [...fields].find(el=>el.type==='number' && !el.validity.valid);
    get('error').textContent = bad ? bad.min+'~'+bad.max+' 사이의 정수를 입력하세요' : '';
    get('error').hidden = !bad;
    return !bad;
  };
  function draw(frame,active) {
    const focus = document.activeElement?.dataset.action;
    const html = render(fields,frame);
    const template = document.createElement('template');
    template.innerHTML = valid()?html:'';
    patchBoard(board,template.content);
    root.querySelectorAll('.array-controls input,.array-controls select,.tile').forEach(el=>el.disabled=!!active);
    if(focus) board.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true});
  }
  board.addEventListener('click',e=>{
    const button = e.target.closest('[data-action]');
    if(!button || !click) return;
    click(fields,button.dataset.action);
    form.dispatchEvent(new Event('input'));
  });
  if(reset) form.addEventListener('reset',reset);
  if(build) {
    mountDpPlayback({get,tabId:'tab-'+i,validInput:valid,draw,buildSteps:()=> {
      const frames = build(fields);
      frames.at(-1).complete=true;
      return frames;
    }});
  } else {
    panel.addEventListener('lesson-tab-change',e=>root.hidden=e.detail!=='tab-'+i);
    form.addEventListener('submit',e=>{e.preventDefault();form.reset();draw()});
    form.addEventListener('input',()=>draw());
    draw();
  }
}
const playbackMarkup = `
  <div class="array-feedback" data-id="feedback" aria-live="polite" hidden>
    <strong><code data-id="code"></code></strong><p><strong data-id="description"></strong></p>
  </div>
  <div class="step-controls" data-id="controls" hidden>
    <button data-id="prev" aria-label="이전 단계">←</button>
    <div class="step-playback">
      <div class="step-caption"><span data-id="step"></span><label class="step-mode"><span data-id="mode"></span><input type="checkbox" data-id="auto" checked aria-label="자동 진행"></label></div>
      <div data-id="progress" class="step-progress"></div>
    </div>
    <button data-id="next" aria-label="다음 단계">→</button>
  </div>`;
