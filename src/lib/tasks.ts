import type {AppState,Period} from "./domain";
export type Task={id:string;title:string;label:string;kind:"activity"|"edit"|"review"};
export function worklist(d:AppState,p:Period,ids:Set<string>,today:string):Task[]{
 if(p.locked||d.me.role==="viewer")return [];
 const tasks:Task[]=[];
 for(const a of d.activities??[]){
  if(a.period_id!==p.id||!ids.has(a.ambassador_id)||!["admin","reviewer"].includes(d.me.role))continue;
  const label=a.stage==="submitted"?"مراجعة طلب النشاط":a.stage==="referred"&&d.me.role==="admin"?"البت في الطلب المحال":a.stage==="approved"&&a.ends_on<=today?"تقييم التنفيذ وتسجيل الحضور":"";
  if(label)tasks.push({kind:"activity",id:a.id,title:a.title,label});
 }
 for(const a of d.achievements){
  if(a.period_id!==p.id||!ids.has(a.ambassador_id))continue;
  if(d.me.role==="ambassador"&&a.ambassador_id===d.me.ambassador_id&&["draft","returned"].includes(a.status))tasks.push({kind:"edit",id:a.id,title:a.title,label:a.status==="returned"?"تعديل الإنجاز المعاد":"استكمال المسودة والأدلة"});
  if(d.me.role!=="ambassador"&&a.status==="submitted")tasks.push({kind:"review",id:a.id,title:a.title,label:"مراجعة أدلة الإنجاز"});
 }
 return tasks;
}
