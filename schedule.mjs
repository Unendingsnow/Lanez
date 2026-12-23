export const SOURCE = 'https://www.cardinalbeachbowl.com/leagues/mens-textile/';
const months = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const zone = new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
function localDay(now){
  const p=Object.fromEntries(zone.formatToParts(now).map(x=>[x.type,x.value]));
  return p.year+'-'+p.month+'-'+p.day;
}
function dateKey(value){
  const m=/^([a-z]+)\s+(\d{1,2}),?\s+(\d{4})$/i.exec(value);
  if(!m)return '';
  const month=months.indexOf(m[1].slice(0,3).toLowerCase());
  if(month<0)return '';
  const day=new Date(Date.UTC(+m[3],month,+m[2]));
  if(day.getUTCMonth()!==month || day.getUTCDate()!==+m[2])return '';
  return day.toISOString().slice(0,10);
}
function plain(html=''){
  const entities={amp:'&',apos:"'",quot:'"',nbsp:' ',frac12:'½',lt:'<',gt:'>',ndash:'–',mdash:'—'};
  return html.replace(/<[^>]*>/g,' ').replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi,(full,v)=>{
    if(v[0]!=='#')return entities[v.toLowerCase()]??full;
    const n=v[1].toLowerCase()==='x'?parseInt(v.slice(2),16):Number(v.slice(1));
    return n>0&&n<=0x10ffff?String.fromCodePoint(n):full;
  }).replace(/\s+/g,' ').trim();
}
export function parseSchedule(html, now=new Date()){
  const start=html.search(/data-panel-id\s*=\s*["']lanes["']/i);
  if(start<0)return [];
  const panel=html.slice(start+1).split(/data-panel-id\s*=\s*["']/i)[0];
  const today=localDay(now);
  const byDate=new Map();
  for(const chunk of panel.split(/<div\b[^>]*class=["']bs-la-week["'][^>]*>/i).slice(1)){
    const week=Number(chunk.match(/bs-week-badge["'][^>]*>\s*Week\s*(\d+)/i)?.[1]);
    const date=plain(chunk.match(/bs-la-date["'][^>]*>([\s\S]*?)<\/span>/i)?.[1]);
    const iso=dateKey(date);
    if(!week||!iso||iso<today)continue;
    const table=chunk.match(/<table\b[\s\S]*?<\/table>/i)?.[0];
    if(!table)continue;
    const games=[], ids=new Set(), lanes=new Set();
    let valid=true;
    const team=cell=>[Number(cell.match(/data-team=["'](\d+)["']/i)?.[1]),plain(cell.match(/class=["']bs-team-link["'][^>]*>([\s\S]*?)<\/a>/i)?.[1])];
    for(const row of table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
      const cells=[...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(x=>x[1]);
      if(!cells.length)continue;
      if(cells.length!==4){valid=false;break;}
      const pair=plain(cells[0]).match(/^(\d+)\s*[-–—]\s*(\d+)$/);
      const h=team(cells[1]), a=team(cells[3]);
      if(!pair || +pair[1]<1 || +pair[2]!==+pair[1]+1 || lanes.has(+pair[1]) || lanes.has(+pair[2]) ||
        !h[0] || !a[0] || h[0]===a[0] || ids.has(h[0]) || ids.has(a[0]) || !h[1] || !a[1]){
        valid=false;break;
      }
      ids.add(h[0]); ids.add(a[0]); lanes.add(+pair[1]); lanes.add(+pair[2]);
      games.push([Number(pair[1])+'–'+Number(pair[2]),...h,...a]);
    }
    if(valid && games.length===6 && ids.size===12){
      const next={week,date,iso,games:games.sort((a,b)=>parseInt(a[0])-parseInt(b[0]))};
      if(byDate.has(iso) && JSON.stringify(byDate.get(iso))!==JSON.stringify(next))byDate.set(iso,null);
      else if(!byDate.has(iso))byDate.set(iso,next);
    }
  }
  return [...byDate.values()].filter(Boolean).sort((a,b)=>a.iso.localeCompare(b.iso)).slice(0,2);
}
// Use the published rank as authority. The record and pin count are optional
// supplemental fields; a malformed statistic never changes a verified place.
function points(html){
  const value=plain(html).replace(/\s+½$/,'½');
  if(!/^(?:\d+(?:\.5|½)?|½)$/.test(value))return undefined;
  const result=value==='½'?0.5:value.endsWith('½')?Number(value.slice(0,-1))+0.5:Number(value);
  return Number.isSafeInteger(result*2)&&result>=0?result:undefined;
}
function pinCount(html){
  const value=plain(html);
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value))return undefined;
  const result=Number(value.replaceAll(',',''));
  return Number.isSafeInteger(result)&&result>=0?result:undefined;
}
export function parseStandings(html, now=new Date()){
  const panels=[...html.matchAll(/data-panel-id\s*=\s*["']standings["']/gi)];
  if(panels.length!==1)return null;
  const snapshot=html.slice(0,panels[0].index);
  const dates=[...snapshot.matchAll(/<span\b[^>]*class=["']bs-week-date["'][^>]*>([\s\S]*?)<\/span>/gi)];
  const date=dates.length===1?plain(dates[0][1]):'';
  const iso=dateKey(date);
  if(!iso||iso>localDay(now))return null;
  const panel=html.slice(panels[0].index+panels[0][0].length).split(/data-panel-id\s*=\s*["']/i)[0];
  const tables=[...panel.matchAll(/<table\b[^>]*class=["'][^"']*\bbs-standings-table\b[^"']*["'][^>]*>([\s\S]*?)<\/table>/gi)];
  if(tables.length!==1)return null;
  const body=tables[0][1].match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)?.[1];
  if(!body)return null;
  const positions=new Set(),teams=new Set(),result=[];
  const cell=(row,key)=>[...row.matchAll(/<td\b[^>]*class=["']bs-col-([a-z]+)["'][^>]*>([\s\S]*?)<\/td>/gi)].find(m=>m[1]===key)?.[2];
  for(const row of body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
    const pos=cell(row[1],'place'), num=cell(row[1],'num'), team=cell(row[1],'team');
    if(pos===undefined||num===undefined||team===undefined)return null;
    const literal=plain(pos), medal=pos.match(/aria-label=["']([123])(?:st|nd|rd)\s+place["']/i)?.[1];
    const place=Number(/^[1-9]\d*$/.test(literal)?literal:literal===''?medal:NaN), id=Number(plain(num));
    const link=team.match(/<a\b[^>]*class=["']bs-team-link["'][^>]*data-team=["'](\d+)["'][^>]*>([\s\S]*?)<\/a>/i);
    const name=plain(link?.[2]);
    if(!Number.isSafeInteger(place)||place<1||place>12||!Number.isSafeInteger(id)||id<1||id>12||Number(link?.[1])!==id||!name||positions.has(place)||teams.has(id))return null;
    const stats={};
    const won=points(cell(row[1],'won')),lost=points(cell(row[1],'lost')),pins=pinCount(cell(row[1],'pins'));
    if(won!==undefined)stats.won=won;
    if(lost!==undefined)stats.lost=lost;
    if(pins!==undefined)stats.pins=pins;
    positions.add(place);teams.add(id);result.push({id,place,name,...stats});
  }
  if(result.length!==12)return null;
  return {date,iso,teams:result.sort((a,b)=>a.place-b.place)};
}

// Cache normal checks for a short period across clients. A manual refresh asks
// for a new upstream check and must not be served a stale CDN response.
export function scheduleCacheControl(requestUrl=''){
  const manual=new URL(requestUrl||'/api/schedule','https://lanez.local').searchParams.has('refresh');
  return manual?'no-store':'public, max-age=0, s-maxage=30, must-revalidate';
}

export async function getSchedule({fetcher=fetch, now}={}){
  const upstream=await fetcher(SOURCE,{cache:'no-store',signal:AbortSignal.timeout(10000),headers:{Accept:'text/html','Cache-Control':'no-cache','Pragma':'no-cache'}});
  if(!upstream.ok)throw Error('Official site unavailable');
  const html=await upstream.text();
  const checked=now??new Date();
  return {weeks:parseSchedule(html,checked),standings:parseStandings(html,checked),checkedAt:checked.toISOString()};
}
