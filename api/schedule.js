import { getSchedule,scheduleCacheControl } from '../schedule.mjs';
export default async function handler(req,res){
  if(req.method!=='GET'){
    res.setHeader('Allow','GET');
    return res.status(405).json({error:'Method not allowed'});
  }
  try{
    const data=await getSchedule();
    res.setHeader('Cache-Control',scheduleCacheControl(req.url));
    return res.status(200).json(data);
  }catch{
    res.setHeader('Cache-Control','no-store');
    return res.status(503).json({error:'The official league schedule is temporarily unavailable.',weeks:[]});
  }
}
