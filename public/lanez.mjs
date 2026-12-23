import { assignment } from './assignment.mjs';
const $=id=>document.getElementById(id);
const official='https://www.cardinalbeachbowl.com/leagues/mens-textile/';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let saved=null;
try{saved=localStorage.getItem('lanez-team')}catch{}
let selected=new URLSearchParams(location.search).get('team')??saved??'2';
let weeks=[],board=0,prompt=null,checkedAt='',standings=null,lastAttempt=0,lastPayload='',loaded=false;
const REFRESH_INTERVAL=30000;
const team=$('team'), cards=$('cards'), status=$('status'), refresh=$('refresh');
const dateFormat=new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
function shortDate(week){return dateFormat.format(new Date(week.iso+'T12:00:00Z'))}
function setStatus(message,error=false,link=false){
  status.textContent=message;
  status.dataset.error=String(error);
  if(link){const a=document.createElement('a');a.href=official;a.textContent='Official schedule';status.append(' ',a);}
}
function teamOptions(){
  const list=new Map();
  if(Array.isArray(standings?.teams))for(const entry of standings.teams){if(Number.isSafeInteger(entry?.id)&&typeof entry.name==='string')list.set(entry.id,entry.name);}
  for(const w of weeks)for(const [_,a,an,b,bn] of w.games){if(!list.has(a))list.set(a,an);if(!list.has(b))list.set(b,bn);}
  team.replaceChildren(new Option('All teams','all'),...[...list].sort((a,b)=>a[1].localeCompare(b[1])).map(([id,name])=>new Option('#'+id+' · '+name,String(id))));
  if(!list.has(Number(selected)))selected='all';
  team.value=selected;
  team.disabled=false;
}
function showPosition(){
  const el=$('league-position');
  if(!el)return;
  const list=Array.isArray(standings?.teams)?standings.teams:[];
  const valid=list.length===12&&list.every(t=>Number.isInteger(t?.place)&&t.place>=1&&t.place<=12)&&typeof standings?.date==='string';
  if(!valid){el.hidden=true;el.replaceChildren();return;}
  const rank=list.find(t=>t.id===Number(selected));
  const open=el.querySelector('details')?.open??false;
  const sorted=[...list].sort((a,b)=>a.place-b.place);
  const record=t=>Number.isFinite(t?.won)&&Number.isFinite(t?.lost)?t.won+'–'+t.lost:'';
  const suffix=n=>n===1?'st':n===2?'nd':n===3?'rd':'th';
  const ladder=rank?'<div class="position-ladder" aria-label="Rank '+rank.place+' of '+list.length+'">'+sorted.map(t=>'<span'+(t.id===rank.id?' class="current"':'')+' aria-hidden="true">'+t.place+'</span>').join('')+'</div>':'';
  const rows=sorted.map(t=>'<li'+(rank&&t.id===rank.id?' class="selected-standing" aria-current="true"':'')+'><span class="standing-number">'+t.place+'</span><span class="standing-team">'+escape(t.name)+(record(t)?'<small>'+escape(record(t))+' W–L</small>':'')+'</span>'+(rank&&t.id===rank.id?'<span class="standing-you">Your selection</span>':'')+'</li>').join('');
  el.innerHTML=rank
    ? '<div class="position-main"><div class="position-rank"><strong>'+rank.place+'<sup>'+suffix(rank.place)+'</sup></strong><span>OF '+list.length+' TEAMS</span></div><div class="position-copy"><div class="position-eyebrow"><span class="position-dot"></span> Official league standing</div><h2>'+escape(rank.name)+'</h2><p>Standings as of <time datetime="'+escape(standings.iso??'')+'">'+escape(standings.date)+'</time></p>'+(record(rank)?'<div class="position-record"><span><b>'+rank.won+'</b> won</span><span><b>'+rank.lost+'</b> lost</span></div>':'')+'</div></div>'+ladder
    : '<div class="position-all"><div class="position-eyebrow"><span class="position-dot"></span> Official league standings</div><h2>All '+list.length+' teams</h2><p>Standings as of '+escape(standings.date)+'</p></div>';
  el.insertAdjacentHTML('beforeend','<details class="position-details"'+((open||!rank)?' open':'')+'><summary><span>Full league standings</span><span class="details-chevron" aria-hidden="true"></span></summary><ol class="standings-list">'+rows+'</ol></details>');
  el.hidden=false;
}
function render(){
  showPosition();
  if(!weeks.length)return;
  $('share').hidden=selected==='all';
  const a=assignment(weeks[0],selected), b=assignment(weeks[1],selected);
  const first=weeks[0], second=weeks[1];
  cards.innerHTML=(a
    ? '<article class="ticket" aria-label="Your next lane assignment"><div class="ticket-top"><span class="tag">Next up · Week '+first.week+'</span><time datetime="'+first.iso+'">'+shortDate(first)+' · 6:30 p.m.</time></div><div class="lanes"><strong>'+escape(a.lanes)+'</strong><span>Lanes</span></div><div class="teams">'+escape(a.name)+' <span>vs.</span> '+escape(a.opponent)+'</div></article>'
    : '<article class="ticket-small"><div class="kicker">Next up · Week '+first.week+'</div><strong>'+shortDate(first)+' · 6:30 p.m.</strong><p>'+(selected==='all'?'Choose a team for your lane card, or see all six matchups below.':'No verified assignment for this team on that date.')+'</p></article>')
    + (second
      ? '<article class="ticket-small"><div class="kicker">Following date · Week '+second.week+'</div><strong>'+shortDate(second)+(b?' · Lanes '+escape(b.lanes):'')+'</strong><p>'+(b?'vs. '+escape(b.opponent):selected==='all'?'Select the date below to see its matchups.':'No verified assignment for this team on that date.')+'</p></article>'
      : '<article class="ticket-small"><div class="kicker">Following date</div><strong>Not posted yet</strong><p>The published assignment above is still available.</p></article>');
  renderBoard();
}
function renderBoard(){
  const w=weeks[board]??weeks[0]; if(!w)return;
  const buttons=$('week-buttons');
  if(buttons.children.length!==weeks.length||[...buttons.children].some((e,i)=>e.dataset.date!==weeks[i].iso)){
    buttons.replaceChildren(...weeks.map((week,i)=>{
      const btn=document.createElement('button');
      btn.type='button';btn.className='ghost';btn.dataset.date=week.iso;btn.textContent=shortDate(week);
      btn.addEventListener('click',()=>{board=i;renderBoard();});return btn;
    }));
  }
  [...buttons.children].forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===board)));
  $('board-count').textContent=w.games.length+' matchups';
  $('matchups').innerHTML=w.games.map(([lanes,hi,hn,ai,an])=>{
    const mine=Number(selected)===hi||Number(selected)===ai;
    const label=(id,name)=>'<span'+(id===Number(selected)?' class="chosen"':'')+'><small>#'+id+'</small><strong>'+escape(name)+'</strong></span>';
    return '<article class="match'+(mine?' mine':'')+'" aria-label="Lanes '+escape(lanes)+'"><div class="pair"><small>Lanes</small>'+escape(lanes)+'</div><div class="match-teams">'+label(hi,hn)+label(ai,an)+'</div></article>';
  }).join('');
}
function noSchedule(unavailable){
  weeks=[]; board=0;
  if(unavailable)standings=null;
  if(standings?.teams?.length)teamOptions();
  else{team.replaceChildren(new Option('No teams loaded','all'));team.disabled=true;}
  showPosition();$('share').hidden=true;
  $('week-buttons').replaceChildren();$('board-count').textContent='';
  cards.innerHTML='<div class="placeholder"><strong>'+(unavailable?'Schedule unavailable':'No upcoming assignments posted')+'</strong><p>'+(unavailable?'We couldn’t check the official source. No old lanes are shown.':'Check the official schedule for announcements.')+'</p></div>';
  $('matchups').innerHTML='<p class="empty">No verified matchups to show.</p>';
}
async function load({manual=false}={}){
  if(refresh.disabled)return;
  lastAttempt=Date.now();
  refresh.disabled=true;
  if(manual||!loaded)setStatus('Checking the official schedule and standings…');
  try{
    const res=await fetch('/api/schedule'+(manual?'?refresh='+Date.now():''),{cache:'no-store',signal:AbortSignal.timeout(13000)});
    if(!res.ok)throw Error('Unavailable');
    const p=await res.json();
    if(!Array.isArray(p.weeks)||!Number.isFinite(Date.parse(p.checkedAt)))throw Error('Unexpected response');
    const previous=weeks[board]?.iso;
    const signature=JSON.stringify([p.weeks,p.standings??null]);
    if(!loaded||signature!==lastPayload){
      standings=p.standings??null;weeks=p.weeks;board=Math.max(0,weeks.findIndex(w=>w.iso===previous));
      if(weeks.length){teamOptions();render();}
      else noSchedule(false);
    }
    lastPayload=signature;
    loaded=true;
    checkedAt=p.checkedAt;
    const checkTime=new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit',timeZone:'America/New_York',timeZoneName:'short'}).format(new Date(checkedAt));
    const freshness='Checked '+checkTime+' · auto-refresh every 30s';
    setStatus(weeks.length?'Official source · '+freshness:'No upcoming league dates posted · '+freshness,false,!weeks.length);
  }catch{
    lastPayload='';loaded=false;noSchedule(true);setStatus('Could not check the latest assignments and standings.',true,true);
  }finally{refresh.disabled=false;}
}
function maybeRefresh(){
  if(document.visibilityState==='visible'&&Date.now()-lastAttempt>=15000)load();
}
team.addEventListener('change',()=>{
  selected=team.value;
  try{localStorage.setItem('lanez-team',selected)}catch{}
  const url=new URL(location.href);url.searchParams.set('team',selected);history.replaceState(null,'',url);render();
});
refresh.addEventListener('click',()=>load({manual:true}));
setInterval(()=>{if(document.visibilityState==='visible')load();},REFRESH_INTERVAL);
document.addEventListener('visibilitychange',maybeRefresh);
window.addEventListener('focus',maybeRefresh);
window.addEventListener('online',maybeRefresh);
$('share').addEventListener('click',async()=>{
  if(!assignment(weeks[0],selected)&&!assignment(weeks[1],selected))return;
  const url=new URL(location.href);url.searchParams.set('team',selected);
  try{
    if(navigator.share){await navigator.share({title:'Lanez team assignment',url:url.href});return;}
    if(navigator.clipboard){await navigator.clipboard.writeText(url.href);setStatus('Team link copied.');return;}
  }catch(e){if(e.name==='AbortError')return;}
  $('share-url').value=url.href;$('share-help').showModal();$('share-url').select();
});
const standalone=matchMedia('(display-mode: standalone)');
const syncInstall=()=>{$('install').hidden=standalone.matches||navigator.standalone===true;};
standalone.addEventListener?.('change',syncInstall);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;});
window.addEventListener('appinstalled',()=>{prompt=null;if($('install-help').open)$('install-help').close();syncInstall();});
$('install').addEventListener('click',async()=>{
  if(prompt){const native=prompt;prompt=null;try{await native.prompt();return;}catch{}}
  const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  $('install-steps').textContent=ios?'In Safari, tap Share, then Add to Home Screen. If prompted, turn on Open as Web App.':/Android/i.test(navigator.userAgent)?'Open the browser menu, then tap Install app or Add to Home screen.':'Open your browser’s menu and look for Install app. In macOS Safari, use File → Add to Dock if available.';
  $('install-help').showModal();
});
syncInstall();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
load();
