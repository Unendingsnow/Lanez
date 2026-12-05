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
  const entities={amp:'&',apos:"'",quot:'"',nbsp:' ',lt:'<',gt:'>',ndash:'–',mdash:'—'};
  return html.replace(/<[^>]*>/g,' ').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(full,v)=>{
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
export async function getSchedule({fetcher=fetch, now=new Date()}={}){
  const upstream=await fetcher(SOURCE,{signal:AbortSignal.timeout(10000),headers:{Accept:'text/html'}});
  if(!upstream.ok)throw Error('Official site unavailable');
  return {weeks:parseSchedule(await upstream.text(),now),checkedAt:now.toISOString()};
}
