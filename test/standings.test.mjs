import test from 'node:test';
import a from 'node:assert/strict';
import {parseStandings,getSchedule} from '../schedule.mjs';
const asOf=new Date('2026-12-22T17:00:00Z'),ids=[9,3,5,1,4,10,7,2,8,11,12,6];
const sample=(rows=ids.map((id,n)=>'<tr><td class="bs-col-place">'+(n<3?'<span aria-label="'+['1st','2nd','3rd'][n]+' place"><svg></svg></span>':(n+1))+'</td><td class="bs-col-num">'+id+'</td><td class="bs-col-team"><a href="#" class="bs-team-link" data-team="'+id+'">Team '+id+'</a></td></tr>').join(''))=>'<span class="bs-week-date">Dec 15, 2026</span><div data-panel-id="standings"><table class="bs-table bs-standings-table"><tbody>'+rows+'</tbody></table></div><div data-panel-id="scores"></div>';
test('uses explicit trophy places and official identifiers, including team 2 in eighth',()=>{const x=parseStandings(sample(),asOf);a.equal(x.iso,'2026-12-15');a.deepEqual(x.teams.map(t=>t.id),ids);a.deepEqual(x.teams[7],{place:8,id:2,name:'Team 2'});});
test('requires one complete published table: duplicate IDs/ranks, wrong data-team, absent ranks, future or ambiguous dates denied',()=>{const s=sample();for(const bad of [s.replace('>8</td>','>7</td>'),s.replace('data-team="2"','data-team="12"'),s.replace('>8</td>','></td>'),s.replace('Dec 15, 2026','Dec 24, 2026'),s.replace('data-panel-id="scores"','data-panel-id="standings"'),s.replace('class="bs-team-link" data-team="2"','class="bs-team-link" data-team="99"'),sample('')])a.equal(parseStandings(bad,asOf),null);});
test('API can preserve official standings separately from posted lane dates',async()=>{const p=await getSchedule({now:asOf,fetcher:async()=>new Response(sample())});a.deepEqual(p.weeks,[]);a.equal(p.standings.teams[7].place,8);});

test('supplemental official records decode half-points and grouped pins, never replace official ranks',()=>{
  const html=sample().replace('</a></td></tr>','</a></td><td class="bs-col-won">40&frac12;</td><td class="bs-col-lost">23&#189;</td><td class="bs-col-pins">51,942</td></tr>')
    .replace('Team 2</a></td></tr>','Team 2</a></td><td class="bs-col-won">30</td><td class="bs-col-lost">34</td><td class="bs-col-pins">51,563</td></tr>');
  const p=parseStandings(html,asOf);
  a.deepEqual(p.teams[0],{place:1,id:9,name:'Team 9',won:40.5,lost:23.5,pins:51942});
  a.deepEqual(p.teams[7],{place:8,id:2,name:'Team 2',won:30,lost:34,pins:51563});
  const bad=html.replace('40&frac12;','4 0').replace('51,942','5,1942').replace('23&#189;','unknown');
  a.deepEqual(parseStandings(bad,asOf).teams[0],{place:1,id:9,name:'Team 9'});
});
