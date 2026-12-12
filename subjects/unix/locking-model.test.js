'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {counterStart,counterStep,emptyLocks,requestLock}=require('./locking-model');

test('순차 실행, 교차 실행, 상호 배제',()=>{
  for(const [locked,order,count] of [[false,'AAABBB',2],[false,'ABABAB',1],[true,'',2]]){
    const initial=counterStart(locked,'A');
    let state=initial;
    for(let i=0;i<12&&!state.done;i++)state=counterStep(state,order[i]||state.next);
    assert.ok(state.done);
    assert.equal(state.count,count);
    assert.equal(initial.count,0);
    assert.equal(state.owner,null);
  }
});

const request=(state,actor,kind,start,length,method='F_SETLK')=>requestLock(state,{actor,kind,start,length,method});
test('읽기 공유, 쓰기 충돌, 비중첩 구간 및 조회',()=>{
  const a=request(emptyLocks(),'A','R',0,3).state;
  const both=request(a,'B','R',2,2).state;
  assert.equal(both.B[2],'R');
  assert.equal(a.B[2],'');
  assert.deepEqual(request(both,'A','W',2,1).conflicts,[2]);
  assert.deepEqual(request(both,'B','W',4,1,'F_GETLK').state,both);
  assert.equal(request(both,'B','W',4,1).state.B[4],'W');
  assert.throws(()=>request(a,'A','R',7,2),RangeError);
});
test('길이 0, 일부 해제 및 대기 요청 재개',()=>{
  const a=request(emptyLocks(),'A','W',1,0).state;
  const b=request(a,'B','W',2,2,'F_SETLKW').state;
  const partial=request(b,'A','',2,1).state;
  assert.ok(partial.pending);
  const done=request(partial,'A','',3,1).state;
  assert.equal(done.pending,null);
  assert.deepEqual(done.B.slice(2,4),['W','W']);
  assert.equal(done.A[8],'W');
});
