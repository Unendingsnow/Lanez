import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSchedule,getSchedule } from '../schedule.mjs';
import { assignment } from '../public/assignment.mjs';
import handler from '../api/schedule.js';
const fixture=readFileSync(new URL('./fixtures/dec-08.html',import.meta.url),'utf8');
const now=new Date('2026-12-05T05:00:00Z');
const expected={1:['17–18','Travelers'],2:['13–14','Bum Rush'],3:['17–18','Illegal Lane Cha'],4:['21–22','Cools Refridgera'],5:['19–20','Man On'],6:['23–24','Knuckles Deep'],7:['15–16','Y So Serious?'],8:['19–20','Lets Carry'],9:['13–14','Death To Ten Pin'],10:['21–22','Cardinal Lanes'],11:['23–24','Bi-Polar Rollers'],12:['15–16','On Time']};
const actualBlock=fixture.slice(fixture.indexOf('<div class="bs-la-week">'));
const future=actualBlock.replace('Week 15','Week 16').replace('Dec 8, 2026','Dec 15, 2026').replace('<td>13-14</td>','<td>25-26</td>');
test('published one-week fixture resolves all 12 teams and both home/away roles',()=>{
  const weeks=parseSchedule(fixture,now); assert.equal(weeks.length,1);
  assert.equal(weeks[0].iso,'2026-12-08');assert.equal(weeks[0].games.length,6);
  for(const [id,expectedPair] of Object.entries(expected)){
    const a=assignment(weeks[0],id);assert.deepEqual([a.lanes,a.opponent],expectedPair,'team '+id);
  }
  assert.equal(assignment(weeks[0],99),null);
});
test('two weeks are independently resolved and sorted by actual dates',()=>{
  const weeks=parseSchedule('<div data-panel-id="lanes">'+future+actualBlock,now);
  assert.deepEqual(weeks.map(w=>w.iso),['2026-12-08','2026-12-15']);
  assert.deepEqual(weeks.map(w=>assignment(w,9).lanes),['13–14','25–26']);
});
test('an incomplete or duplicate schedule does not suppress a good week',()=>{
  const broken=fixture.replace('data-team="12"','data-team="2"');
  assert.deepEqual(parseSchedule(broken,now),[]);
  assert.equal(parseSchedule(broken+future,now)[0].week,16);
  assert.deepEqual(parseSchedule(fixture.replace('<td>15-16</td>','<td>14-15</td>'),now),[]);
  assert.deepEqual(parseSchedule(fixture+future.replace('Dec 15, 2026','Dec 8, 2026'),now),[]);
});
test('Eastern league date survives UTC midnight and does not carry stale lanes',()=>{
  assert.equal(parseSchedule(fixture,new Date('2026-12-09T04:59:00Z')).length,1);
  assert.equal(parseSchedule(fixture,new Date('2026-12-09T05:00:00Z')).length,0);
});
test('source outage and no schedule are distinct',async()=>{
  assert.deepEqual((await getSchedule({now,fetcher:async()=>new Response('<p>No upcoming schedule</p>')})).weeks,[]);
  await assert.rejects(getSchedule({now,fetcher:async()=>new Response('',{status:503})}));
});
test('API returns one week, honest zero weeks, and an explicit outage',async()=>{
  const prev=globalThis.fetch;
  function call(method){
    const result={headers:{}};
    const response={setHeader(k,v){result.headers[k]=v;},status(s){result.status=s;return response;},json(b){result.body=b;return result;}};
    return handler({method},response);
  }
  try{
    globalThis.fetch=async()=>new Response(fixture.replace('Dec 8, 2026','Dec 8, 2099'));
    assert.equal((await call('GET')).body.weeks.length,1);
    globalThis.fetch=async()=>new Response('<p>No upcoming schedule</p>');
    assert.deepEqual((await call('GET')).body.weeks,[]);
    globalThis.fetch=async()=>new Response('',{status:503});
    assert.equal((await call('GET')).status,503);
    assert.equal((await call('POST')).status,405);
  }finally{globalThis.fetch=prev;}
});
