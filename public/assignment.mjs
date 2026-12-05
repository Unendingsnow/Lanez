export function assignment(week,id){
  if(!week||!Number(id))return null;
  const n=Number(id), game=week.games.find(g=>g[1]===n||g[3]===n);
  if(!game)return null;
  const home=game[1]===n;
  return { lanes:game[0],name:game[home?2:4],opponent:game[home?4:2] };
}
