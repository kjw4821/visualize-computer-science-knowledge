'use strict';

function counterStart(locked, next) {
  return {locked, next, count:0, temp:{A:null,B:null}, pc:{A:0,B:0}, owner:null, waiting:null,
    line:-1, message:'A와 B가 각각 1을 더합니다 · 기대 결과 2', done:false};
}

function counterStep(previous, actor) {
  const s = structuredClone(previous);
  const other = actor==='A'?'B':'A';
  const last = s.locked?5:3;
  if (s.pc[actor]===last || s.waiting===actor) return previous;
  const op = s.pc[actor] - Number(s.locked);
  s.line = s.pc[actor];
  s.pc[actor]++;
  switch(op) {
    case -1:
      if (s.owner) {
        s.waiting=actor;
        s.pc[actor]--;
        s.message=actor+' 대기 · '+s.owner+'가 잠금 보유';
      } else {
        s.owner=actor;
        s.message=actor+' 잠금 획득';
      }
      break;
    case 0:
      s.temp[actor]=s.count;
      s.message=actor+' · 공유 값 '+s.count+' 읽기';
      break;
    case 1:
      s.temp[actor]++;
      s.message=actor+' · 지역 변수에 1 더하기';
      break;
    case 2:
      s.count=s.temp[actor];
      s.message=actor+' · 공유 변수에 '+s.count+' 쓰기';
      break;
    case 3:
      s.owner=null;
      s.message=actor+' 잠금 해제'+(s.waiting?' · '+s.waiting+' 실행 가능':'');
      s.waiting=null;
  }
  s.done=s.pc.A===last&&s.pc.B===last;
  s.next=s.pc[other]===last||s.waiting===other?actor:other;
  if(s.done)s.message+=' · '+(s.count===2?'정상 완료':'갱신 손실 발생');
  return s;
}

// 0~7과 그 뒤의 전체 구간을 별도 보관해 길이 0의 잠금도 부분 해제할 수 있다.
function emptyLocks() {
  return {A:Array(9).fill(''),B:Array(9).fill(''),pending:null};
}

function requestLock(previous, request) {
  const state=structuredClone(previous);
  const {actor,start,length,kind,method}=request;
  const other=actor==='A'?'B':'A';
  const end=length?start+length:9;
  if(!Number.isInteger(start)||!Number.isInteger(length)||start<0||start>7||length<0||(length&&end>8))
    throw new RangeError('선택한 범위가 파일을 벗어납니다');
  if(state.pending?.actor===actor) return {state,message:actor+'는 현재 대기 중'};
  const conflicts=[];
  for(let i=start;i<end;i++){
    const held=state[other][i];
    if(kind && held && (held==='W'||kind==='W'))conflicts.push(i);
  }
  if(conflicts.length){
    if(method==='F_SETLKW'){
      if(state.pending) return {state,conflicts,message:'상호 대기 방지 · 두 번째 대기 요청은 시연에서 거절'};
      state.pending={...request};
      return {state,conflicts,message:actor+' 대기 · '+other+'의 잠금 해제 필요'};
    }
    return {state,conflicts,message:method==='F_GETLK'?other+'의 '+state[other][conflicts[0]]+' 잠금과 충돌 · 조회만 수행':'반환값 -1 · 충돌로 요청 실패 (EAGAIN 또는 EACCES)'};
  }
  if(method==='F_GETLK')return {state,message:'충돌 없음 · F_UNLCK 반환, 잠금 변경 없음'};
  state[actor].fill(kind,start,end);
  const message=actor+' · '+(kind?'잠금 획득':'잠금 해제')+' · 반환값 0';
  if(state.pending){
    const pending=state.pending;
    state.pending=null;
    const result=requestLock(state,pending);
    return {...result,message:message+' · '+result.message};
  }
  return {state,message};
}

if(typeof module!=='undefined')module.exports={counterStart,counterStep,emptyLocks,requestLock};
