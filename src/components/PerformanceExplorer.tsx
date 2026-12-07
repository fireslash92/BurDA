import {useState} from "react";
import {makeCsv,type AppState,type Achievement,type Period} from "../lib/domain";
const fmt=new Intl.NumberFormat("ar-OM");
export function PerformanceExplorer({data,period,ids,open}:{data:AppState;period:Period;ids:Set<string>;open:(a:Achievement)=>void}){
 const [axis,setAxis]=useState(""),[chosen,setChosen]=useState<string|undefined>(),[expanded,setExpanded]=useState<string|null>(null);
 const options=data.periods.filter(p=>p.id!==period.id);
 const previous=chosen===undefined?options.filter(p=>p.ends_on<period.starts_on).sort((a,b)=>b.ends_on.localeCompare(a.ends_on))[0]?.id??"":chosen;
 const axes=data.indicators.filter(i=>i.period_id===period.id).sort((a,b)=>a.position-b.position);
 const people=data.ambassadors.filter(a=>ids.has(a.id));
 function group(pid:string,wilaya:string){
  const members=new Set(people.filter(a=>a.wilaya===wilaya).map(a=>a.id));
  const measures=data.indicators.filter(i=>i.period_id===pid&&(!axis||String(i.position)===axis));
  const allowed=new Set(measures.map(i=>i.id));
  const rows=data.achievements.filter(a=>a.period_id===pid&&a.status==="approved"&&allowed.has(a.indicator_id)&&members.has(a.ambassador_id));
  return {rows,attendance:rows.reduce((s,a)=>s+a.beneficiaries,0),available:!!measures.length};
 }
 const rows=[...new Set(people.map(a=>a.wilaya))].sort().map(w=>({w,current:group(period.id,w),other:group(previous,w)}));
 const compare=data.periods.find(p=>p.id===previous);
 function download(){const content=makeCsv([["الفترة",period.label,"فترة المقارنة",compare?.label??"بدون مقارنة"],["المؤشر",axes.find(i=>String(i.position)===axis)?.label??"جميع المؤشرات"],["الولاية","سجلات معتمدة","مشاركات مستفيدة","سجلات فترة المقارنة","الفرق"],...rows.map(({w,current,other})=>[w,current.rows.length,current.attendance,compare&&other.available?other.rows.length:"",compare&&other.available?current.rows.length-other.rows.length:""])]);const url=URL.createObjectURL(new Blob([content],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="BurDA-comparison-"+period.id+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 return <section className="panel"><div className="panel-head"><div><h2>مقارنة الأداء حسب الولاية</h2><p>اختر مؤشراً وفترة مقارنة، ثم افتح الولاية للاطلاع على السجلات المعتمدة.</p></div></div><div className="form-body"><div className="form-grid"><label className="form-field">المؤشر<select value={axis} onChange={e=>setAxis(e.target.value)}><option value="">جميع المؤشرات</option>{axes.map(i=><option key={i.id} value={i.position}>{i.label}</option>)}</select></label><label className="form-field">قارن بفترة<select value={previous} onChange={e=>setChosen(e.target.value)}><option value="">بدون مقارنة</option>{options.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</select></label></div>
 {!options.length&&<p>تتاح المقارنة الزمنية عند إضافة فترة رصد ثانية.</p>}
 {!rows.length&&<p role="status">لا يوجد سفراء ضمن التصفية الحالية.</p>}
 {rows.map(({w,current,other})=>{const delta=current.rows.length-other.rows.length;return <div key={w} className="record-card" style={{display:"block"}}><h3>{w}</h3><p>{period.label}: <b>{fmt.format(current.rows.length)}</b> سجل معتمد · <b>{fmt.format(current.attendance)}</b> مشاركة مستفيدة</p>{compare&&<p>{compare.label}: {other.available?fmt.format(other.rows.length)+" سجل • "+(delta===0?"دون تغيّر":(delta>0?"زيادة ":"انخفاض ")+fmt.format(Math.abs(delta))):"لا يوجد مؤشر مقابل"}</p>}<button className="btn small" aria-expanded={expanded===w} onClick={()=>setExpanded(expanded===w?null:w)}>{expanded===w?"إغلاق التفاصيل":"تفاصيل الفترة الحالية"}</button>{expanded===w&&<div>{!current.rows.length?<p>لا توجد سجلات معتمدة مطابقة.</p>:current.rows.map(a=><p key={a.id}><button className="name-link" onClick={()=>open(a)}>{a.title}</button> · {a.date}</p>)}</div>}</div>})}
 <p className="muted">كل إنجاز معتمد يُعدّ سجلاً واحداً مهما كانت كميته. المشاركات المستفيدة قد تشمل الشخص نفسه أكثر من مرة.</p><button className="btn" disabled={!rows.length} onClick={download}>تنزيل المقارنة (CSV)</button></div></section>
}
