import { getSchedule,scheduleCacheControl } from './schedule.mjs';
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname!=='/api/schedule')return env.ASSETS.fetch(request);
    if(request.method!=='GET')return Response.json({error:'Method not allowed'},{status:405,headers:{Allow:'GET'}});
    try{
      return Response.json(await getSchedule(),{headers:{'Cache-Control':scheduleCacheControl(url.href)}});
    }catch{
      return Response.json({error:'The official league schedule is temporarily unavailable.',weeks:[]},{status:503,headers:{'Cache-Control':'no-store'}});
    }
  }
};
