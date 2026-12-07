import {PlatformVision} from "./PlatformVision";
import {worklist,type Task} from "../lib/tasks";
import {PerformanceExplorer} from "./PerformanceExplorer";
import {ActivityRequests} from "./ActivityRequests";
import {office,auth,sendFile} from "../lib/cloud";
import {newId} from "../lib/id";
"use client";
import {useState,useEffect,useLayoutEffect,useRef,type ReactNode} from "react";
import {LayoutDashboard,Users,ClipboardList,CheckCheck,Target,FileBarChart2,Settings2,Network,ArrowUpLeft,Plus,Search,Download,Printer,ChevronLeft,Bell,Menu,X,Info,GraduationCap,Lightbulb,LifeBuoy,FileText,Handshake,ShieldCheck,RefreshCw,LockKeyhole,UnlockKeyhole,CheckCircle2,Clock3,ExternalLink,Paperclip,Eye,Pencil,Archive,LogOut,FlaskConical,Activity,ArrowRight} from "lucide-react";
import {type AppState,type Ambassador,type Achievement,type Indicator,type Member,type Period,STATUS_LABELS,ROLE_LABELS,scoreAmbassador,scoreLabel,canManage,canReview,canWriteFor,makeCsv,quarterPeriod} from "../lib/domain";
import {demoMutation,type ActionPayload} from "../lib/demo-actions";
import {EditorModal,type ModalValue} from "./Editors";

type Page="tasks"|"explore"|"activities"|"dashboard"|"ambassadors"|"achievements"|"review"|"indicators"|"reports"|"settings";
const titles:Record<Page,{title:string;description:string}>={
  tasks:{title:"الطلبات والمهام",description:"ما يتطلب إجراءً منك ضمن الفترة والتصفية المحددتين."},
  explore:{title:"مستكشف الأداء",description:"قارن فترات الرصد وتتبّع السجلات التي تكوّن كل نتيجة."},
  activities:{title:"استمارات الأنشطة",description:"طلبات التوعية والتدريب واعتمادات المكتب وتقييم التنفيذ."},
  dashboard:{title:"لوحة متابعة الأداء",description:"نظرة شاملة على إنجازات السفراء وتحقيق المستهدفات."},
  ambassadors:{title:"سفراء التحول الرقمي",description:"ملف لكل سفير، وقراءة واضحة لأدائه ومجالات دعمه."},
  achievements:{title:"سجل الإنجازات",description:"توثيق العمل المنفذ وربطه بمؤشرات الأداء والأدلة."},
  review:{title:"المراجعة والاعتماد",description:"تحقق من أدلة الإنجاز، واعتمد السجلات أو أعدها للتعديل."},
  indicators:{title:"المؤشرات والمستهدفات",description:"معايير قابلة للتعديل، وأهداف مستقلة لكل سفير وفترة."},
  reports:{title:"التقارير",description:"تقرير موحد يساعد مكتب المحافظ على المتابعة واتخاذ القرار."},
  settings:{title:"إدارة المنصة",description:"المستخدمون والصلاحيات وفترات الرصد وسجل التغييرات."},
};
const axisIcons=[GraduationCap,Lightbulb,LifeBuoy,FileText,Handshake];
const nf=new Intl.NumberFormat("ar-OM",{maximumFractionDigits:1});
export function number(v:number){return nf.format(v)}
export function dateLabel(v:string){return new Date(v.length===10?v+"T12:00:00Z":v).toLocaleDateString("ar-OM",{year:"numeric",month:"short",day:"numeric",timeZone:"Asia/Muscat"})}
function Initials({name,index=0}:{name:string;index?:number}){return <span className={"avatar avatar-"+index%5}>{name.trim().split(" ").slice(0,2).map(x=>x[0]).join("")}</span>}
function StatusTag({value}:{value:Achievement["status"]}){return <span className={"tag status-"+value}>{value==="approved"?<CheckCircle2 size={12}/>:value==="submitted"?<Clock3 size={12}/>:null}{STATUS_LABELS[value]}</span>}
function Score({value}:{value:number|null}){return <span className={"score-value "+(value!==null&&value>=65?"good":value!==null&&value>=40?"medium":"low")}>{value===null?"—":number(value)}<small>{value===null?"":"%"}</small></span>}
function Panel({title,subtitle,action,children,className=""}:{title:string;subtitle?:string;action?:ReactNode;children:ReactNode;className?:string}){return <section className={"panel "+className}><div className="panel-head"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>{children}</section>}
function Empty({title,description,children}:{title:string;description:string;children?:ReactNode}){return <div className="empty"><span><ClipboardList size={32}/></span><h3>{title}</h3><p>{description}</p>{children}</div>}

export default function DashboardApp() {
  const [real,setReal]=useState<AppState|null>(null);
  const demo=false;
  const [scopeTasks,setScopeTasks]=useState(false);
  const [activityFocus,setActivityFocus]=useState("");
  const [page,setPage]=useState<Page>("dashboard"),[periodId,setPeriodId]=useState("2026-Q4");
  const [wilaya,setWilaya]=useState(""),[organization,setOrganization]=useState(""),[query,setQuery]=useState(""),[status,setStatus]=useState(""),[showArchived,setShowArchived]=useState(false);
  const [modal,setModal]=useState<ModalValue|null>(null),[mobileNav,setMobileNav]=useState(false),[toast,setToast]=useState<{message:string;error?:boolean}|null>(null);
  const [error,setError]=useState(""),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);

  const menuRef=useRef<HTMLElement>(null),triggerRef=useRef<HTMLButtonElement>(null),headingRef=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{
    if(!mobileNav)return;
    const restore=document.body.style.overflow;document.body.style.overflow="hidden";
    const drawer=menuRef.current,screen=matchMedia("(max-width:760px), (orientation:landscape) and (max-width:940px) and (max-height:540px)");
    drawer?.querySelector<HTMLButtonElement>(".mobile-close")?.focus();
    function key(e:KeyboardEvent){
      if(e.key==="Escape"){e.preventDefault();closeMenu();return;}
      if(e.key!=="Tab"||!drawer)return;
      const items=[...drawer.querySelectorAll<HTMLElement>("button:not([disabled]),a[href]")].filter(el=>el.offsetHeight>0);
      if(!items.length)return;
      if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1)?.focus()}
      if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus()}
    }
    function resize(){if(!screen.matches)setMobileNav(false)}
    document.addEventListener("keydown",key);screen.addEventListener("change",resize);
    return()=>{document.body.style.overflow=restore;document.removeEventListener("keydown",key);screen.removeEventListener("change",resize);};
  },[mobileNav]);
  const opener=useRef<HTMLButtonElement|null>(null);
  function openMenu(el:HTMLButtonElement){opener.current=el;setMobileNav(true)}
  const returnToOpener=useRef(false);
  useLayoutEffect(()=>{if(!mobileNav&&returnToOpener.current){returnToOpener.current=false;(opener.current??triggerRef.current)?.focus({preventScroll:true})}},[mobileNav]);
  function closeMenu(){returnToOpener.current=true;setMobileNav(false)}
  async function reload() {
    const res=await office("state");
    const value=await res.json() as AppState & {error?:string};if(!res.ok)throw new Error(value.error??"تعذر تحميل البيانات.");
    setReal(value);
    return value as AppState;
  }
  useEffect(()=>{reload().catch(e=>setError(e.message)).finally(()=>setLoading(false))},[]);
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(null),6500);return()=>clearTimeout(timer)},[toast]);
  const data=real;
  useEffect(()=>{if(data&&!data.periods.find(p=>p.id===periodId))setPeriodId(data.periods[0]?.id??"")},[data,periodId]);
  const period=data?.periods.find(p=>p.id===periodId),axes=data?.indicators.filter(i=>i.period_id===periodId).sort((a,b)=>a.position-b.position)??[];
  const people=data?.ambassadors.filter(a=>(showArchived||a.active)&&(!wilaya||a.wilaya===wilaya)&&(!organization||a.organization===organization)&&(!query||[a.name,a.organization,a.wilaya].join(" ").includes(query)))??[];
  const ranked=people.map(a=>({...a,result:scoreAmbassador(a.id,axes,data?.targets??[],data?.achievements??[])})).sort((a,b)=>(b.result.score??-1)-(a.result.score??-1));
  const included=new Set(people.map(a=>a.id)),records=data?.achievements.filter(a=>a.period_id===periodId&&included.has(a.ambassador_id))??[];
  const approved=records.filter(a=>a.status==="approved"),pending=records.filter(a=>a.status==="submitted"),evaluated=ranked.filter(a=>a.result.score!==null);
  const average=evaluated.length?Math.round(evaluated.reduce((n,a)=>n+(a.result.score??0),0)/evaluated.length*10)/10:null;
  const beneficiaries=approved.reduce((n,a)=>n+a.beneficiaries,0),needsSupport=ranked.filter(a=>a.result.score!==null&&(a.result.score??0)<40);
  const managing=data?canManage(data.me.role):false,reviewing=data?canReview(data.me.role):false;
  async function requestAction(v:ActionPayload):Promise<{id?:string}> {
    const res=await office("action",v);
    const value=await res.json() as {id?:string;error?:string};if(!res.ok)throw new Error(value.error??"تعذر الحفظ.");return value;
  }
  async function upload(file:File,id:string) {
    if(file.size>10*1024*1024)throw new Error("أقصى حجم للملف 10 ميجابايت.");
    if(demo){await requestAction({action:"file",achievement_id:id,name:file.name,mime:file.type,size:file.size});return}
    await sendFile(id,file);
  }
  async function completed(message="تم الحفظ بنجاح.") {
    if(!demo){try{await reload()}catch{setModal(null);setToast({message:"تم الحفظ. تعذر تحديث العرض؛ اضغط تحديث البيانات.",error:true});return}}
    setModal(null);setToast({message:demo?"تم التحديث في العرض التجريبي فقط.":message});
  }
  async function quickAction(v:ActionPayload,message:string) {
    setBusy(true);
    try{await requestAction(v);if(!demo)await reload();setToast({message:demo?"تم التحديث في العرض التجريبي فقط.":message})}
    catch(e){setToast({message:e instanceof Error?e.message:"تعذر تنفيذ العملية.",error:true})}
    finally{setBusy(false)}
  }
  function exportCsv(detail=false) {
    if(!data||!period)return;
    const rows:unknown[][]=[[demo?"بيانات تجريبية — لا تمثل أداء فعلياً":"تقرير مؤشرات أداء سفراء التحول الرقمي"],["محافظة البريمي",period.label],["الولاية",wilaya||"الكل","الجهة",organization||"الكل"]];
    if(detail) {
      rows.push(["السفير","الجهة","الولاية","عنوان الإنجاز","المؤشر","التاريخ","الكمية","المشاركات المستفيدة","الحالة","رابط الدليل","ملاحظة المراجع"]);
      records.forEach(a=>{const person=data.ambassadors.find(x=>x.id===a.ambassador_id);rows.push([person?.name,person?.organization,person?.wilaya,a.title,axes.find(i=>i.id===a.indicator_id)?.label,a.date,a.quantity,a.beneficiaries,STATUS_LABELS[a.status],a.evidence_url,a.review_comment])});
    } else {
      rows.push(["السفير","الجهة","الولاية","النتيجة %","حالة التحقق",...axes.flatMap(i=>[i.label+" — المعتمد",i.label+" — المستهدف"])]);
      ranked.forEach(a=>rows.push([a.name,a.organization,a.wilaya,a.result.score??"غير مقيم",scoreLabel(a.result.score),...a.result.parts.flatMap(p=>[p.actual,p.target])]));
      rows.push([],["طريقة الحساب","مجموع (المنجز المعتمد ÷ المستهدف، بحد أقصى 100%) × وزن المؤشر."],["تنبيه","المعايير مقترحة. مجموع المستفيدين يمثل مشاركات وقد يتكرر الشخص."]);
    }
    const url=URL.createObjectURL(new Blob([makeCsv(rows)],{type:"text/csv;charset=utf-8;"})),anchor=document.createElement("a");
    anchor.href=url;anchor.download=(demo?"demo-":"")+"buraimi-"+period.id+(detail?"-achievements":"-performance")+".csv";anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function navigate(p:Page){setScopeTasks(false);setActivityFocus("");setPage(p);setMobileNav(false);setStatus("");setQuery("");requestAnimationFrame(()=>{window.scrollTo({top:0,left:0,behavior:"instant"});headingRef.current?.focus({preventScroll:true})})}
  if(loading||!data)return <main className="loading-state"><span className="brand-symbol"><Network size={30}/></span><h1>{error?"تعذر فتح المنصة":"سفراء"}</h1><p>{error||"جارٍ تجهيز لوحة المتابعة..."}</p>{error?<div className="button-row"><button className="btn primary" onClick={()=>{setError("");setLoading(true);reload().catch(e=>setError(e.message)).finally(()=>setLoading(false))}}><RefreshCw size={16}/>إعادة المحاولة</button><a className="btn" href="?office" onClick={async e=>{e.preventDefault();await (await auth()).logout();location.assign("?office")}}>تغيير الحساب</a></div>:<div className="loading-bar"/>}</main>;
  const today=new Date(Date.now()+14400000).toISOString().slice(0,10);
  const roster=new Set(data.ambassadors.map(a=>a.id));
  const tasks=data.periods.filter(p=>!p.locked).flatMap(p=>worklist(data,p,roster,today).map(t=>({...t,periodId:p.id,periodLabel:p.label})));
  const filteredKeys=new Set(period?worklist(data,period,included,today).map(t=>t.kind+":"+t.id):[]);
  const scoped=page==="tasks"&&scopeTasks;
  const inbox=scoped?tasks.filter(t=>t.periodId===periodId&&filteredKeys.has(t.kind+":"+t.id)):tasks;
  const role=data.me.role,homeTitle={ambassador:"مساحة السفير",reviewer:"مكتب المراجعة",admin:"لوحة إدارة المكتب",viewer:"لوحة الأداء للإدارة"}[role];
  function taskOpen(t:Task&{periodId:string}){setPeriodId(t.periodId);if(t.kind==="activity"){navigate("activities");setWilaya("");setOrganization("");setActivityFocus(t.id)}else{const a=data?.achievements.find(a=>a.id===t.id);if(a)setModal({type:t.kind==="edit"?"achievement":"record",item:a})}}
  const queue=(all:boolean)=><Panel title={role==="ambassador"?"مسوداتي وما يحتاج إلى تعديل":"بانتظار إجرائي"} subtitle={scoped?"تُعرض المهام المطابقة للفترة والولاية والجهة المحددة.":"جميع المهام المتاحة لك عبر الفترات المفتوحة."} action={!all&&<button className="text-btn" onClick={()=>navigate("tasks")}>كل المهام ({number(tasks.length)})</button>}>{(all?inbox:inbox.slice(0,4)).map(t=><button key={t.kind+t.id} className="attention-item" onClick={()=>taskOpen(t)}><ClipboardList size={19}/><div><b>{t.title}</b><p>{t.label} · {t.periodLabel}</p></div><ChevronLeft size={16}/></button>)}{!inbox.length&&<p className="form-body">{scoped?"لا توجد نتائج ضمن التصفية الحالية.":"لا توجد مهام معلّقة تتطلب إجراءً منك."}</p>}</Panel>;
  const organizations=Array.from(new Set(data.ambassadors.map(a=>a.organization)));
  const navItems:{id:Page;title:string;icon:typeof Users;badge?:number}[]=[
    ...(role!=="viewer"?[{id:"tasks" as Page,title:"مهامي",icon:ClipboardList,badge:tasks.length}]:[]),
    {id:"dashboard",title:"الرئيسية",icon:LayoutDashboard},{id:"ambassadors",title:"السفراء",icon:Users},
    ...(data.me.role!=="viewer"?[{id:"activities" as Page,title:"استمارات الأنشطة",icon:GraduationCap}]:[]),
    {id:"explore",title:"مستكشف الأداء",icon:FileBarChart2},
    {id:"achievements",title:"الإنجازات",icon:ClipboardList},
    ...(reviewing?[{id:"review" as Page,title:"المراجعة والاعتماد",icon:CheckCheck,badge:pending.length}]:[]),
    {id:"indicators",title:"المؤشرات والمستهدفات",icon:Target},{id:"reports",title:"التقارير",icon:FileBarChart2},
    ...(managing?[{id:"settings" as Page,title:"إدارة المنصة",icon:Settings2}]:[]),
  ];
  const directoryTable=(detailed=false)=><div className="table-scroll" role="region" aria-label="جدول بيانات، يمكن تمريره أفقيًا" tabIndex={0}><table><thead><tr><th>السفير / الجهة</th><th>الولاية</th>{detailed&&axes.map(i=><th key={i.id}>{i.label}<small>منجز / مستهدف</small></th>)}<th>تحقق المستهدفات</th><th>حالة الأداء</th><th className="no-print"/></tr></thead><tbody>{ranked.map((a,i)=><tr key={a.id}><td><div className="person-cell"><Initials name={a.name} index={i}/><div><button className="name-link" onClick={()=>setModal({type:"profile",item:a})}>{a.name}</button><small>{a.organization}{!a.active?" • مؤرشف":""}</small></div></div></td><td data-label="الولاية">{a.wilaya}</td>{detailed&&a.result.parts.map(p=><td key={p.axis.id} data-label={p.axis.label}><b>{number(p.actual)}</b><span className="muted"> / {number(p.target)}</span></td>)}<td data-label="تحقق المستهدفات"><div className="score-cell"><Score value={a.result.score}/><div className="mini-track"><i style={{width:(a.result.score??0)+"%"}}/></div></div></td><td data-label="حالة الأداء"><span className={"tag "+((a.result.score??0)>=65?"green":(a.result.score??0)>=40?"amber":"neutral")}>{scoreLabel(a.result.score)}</span></td><td className="no-print" data-label="ملف السفير"><button className="icon-btn" aria-label={"عرض ملف "+a.name} onClick={()=>setModal({type:"profile",item:a})}><ChevronLeft size={18}/></button></td></tr>)}</tbody></table>{!ranked.length&&<Empty title="لا توجد نتائج" description="أضف السفراء أو غيّر معايير البحث."/>}</div>;
  const recordCards=(items:Achievement[])=><div className="record-list">{items.map(a=>{const person=data.ambassadors.find(x=>x.id===a.ambassador_id),axis=axes.find(i=>i.id===a.indicator_id),files=data.files.filter(f=>f.achievement_id===a.id);return <article className="record-card" key={a.id}><div className="record-icon"><ClipboardList size={21}/></div><div className="record-content"><div className="record-title"><h3>{a.title}</h3><StatusTag value={a.status}/></div><p>{person?.name} <span>•</span> {axis?.label}</p><div className="record-meta"><span>{dateLabel(a.date)}</span><span>{number(a.quantity)} {axis?.unit}</span>{a.beneficiaries>0&&<span>{number(a.beneficiaries)} مشاركة مستفيدة</span>}<span><Paperclip size={12}/>{files.length||a.evidence_url?number(files.length+(a.evidence_url?1:0))+" دليل":"لا توجد أدلة"}</span></div>{a.review_comment&&<div className="review-note">ملاحظة المراجع: {a.review_comment}</div>}</div><button className="btn small" onClick={()=>setModal({type:"record",item:a})}>{page==="review"?"مراجعة":"التفاصيل"}<ArrowUpLeft size={15}/></button></article>})}{!items.length&&<Empty title={page==="review"?"لا توجد إنجازات بانتظار المراجعة":"لم تسجل إنجازات بعد"} description={page==="review"?"ستظهر هنا الإنجازات التي يرسلها السفراء لهذه الفترة.":"ابدأ بإضافة إنجاز وربطه بأحد مؤشرات الأداء."}/>}</div>;
  return <>
    <a className="skip-link" href="#office-main">تخطَّ إلى المحتوى</a><div className="app-shell">
      {mobileNav&&<button tabIndex={-1} className="nav-backdrop" aria-label="إغلاق القائمة" onClick={closeMenu}/>}
      <aside ref={menuRef} id="office-navigation" role={mobileNav?"dialog":undefined} aria-modal={mobileNav||undefined} aria-label="تنقل المنصة" className={"sidebar "+(mobileNav?"open":"")}><a className="brand" href="./" aria-label="سفراء"><span className="brand-symbol"><Network size={25}/></span><div><b>سفراء</b><small>التحول الرقمي • البريمي</small></div></a><button className="icon-btn mobile-close" aria-label="إغلاق القائمة" onClick={closeMenu}><X/></button><div className="sidebar-label">أقسام المنصة</div><nav aria-label="القائمة الرئيسية">{([{name:"",pages:["dashboard"]},{name:"الأداء والمؤشرات",pages:["explore","indicators","ambassadors","reports"]},{name:"الطلبات والمهام",pages:["tasks","activities","review"]},{name:"الإنجازات والأدلة",pages:["achievements"]},{name:"إعدادات المكتب",pages:["settings"]}]).map(g=>{const items=g.pages.flatMap(p=>navItems.filter(n=>n.id===p));return items.length?<div className="nav-section" key={g.name}>{g.name&&<div className="sidebar-label">{g.name}</div>}{items.map(({id,title,icon:Icon,badge})=><button key={id} onClick={()=>navigate(id)} className={page===id?"active":""} aria-current={page===id?"page":undefined}><Icon size={19}/><span>{title}</span>{!!badge&&<b className="nav-badge">{number(badge)}</b>}</button>)}</div>:null})}</nav><div className="sidebar-note"><ShieldCheck size={23}/><b>إنجاز موثق. أثر واضح.</b><p>احتساب المؤشرات من السجلات المعتمدة فقط.</p><button onClick={()=>navigate("indicators")}>منهجية القياس<ChevronLeft size={14}/></button></div><div className="sidebar-bottom"><span className="live-dot"/>سجل مكتب المحافظ</div></aside>
      <div className="workspace" inert={mobileNav}><header className="topbar"><div className="topbar-start"><button className="icon-btn mobile-toggle" ref={triggerRef} aria-controls="office-navigation" aria-expanded={mobileNav} aria-label="فتح القائمة" onClick={e=>openMenu(e.currentTarget)}><Menu/></button><span>محافظة البريمي</span><ChevronLeft size={14}/><b>مكتب المحافظ</b></div><div className="topbar-actions">{reviewing&&<button className="icon-btn notification" aria-label={"مراجعات معلقة "+pending.length} onClick={()=>navigate("review")}><Bell size={20}/>{pending.length>0&&<i/>}</button>}<div className="user-info"><span className="user-avatar">{(data.me.name)[0]}</span><div><strong>{data.me.name}</strong>{data.me.job_title&&<small>{data.me.job_title}</small>}<small>{ROLE_LABELS[data.me.role]}{demo?" • تجربة":""}</small></div></div><a className="icon-btn" href="?office" onClick={async e=>{e.preventDefault();await (await auth()).logout();location.assign("?office")}} aria-label="تسجيل الخروج"><LogOut size={17}/></a></div></header>
      <main id="office-main" tabIndex={-1} className="main-content">
        <div className="page-heading"><div><div className="eyebrow">سفراء التحول الرقمي</div><h1 ref={headingRef} tabIndex={-1}>{page==="dashboard"?homeTitle:titles[page].title}</h1><p>{page==="dashboard"?"منصة عمل داخلية لمتابعة أنشطة سفراء التحول الرقمي بمحافظة البريمي وتوجيه الدعم بناءً على الإنجازات المعتمدة.":titles[page].description}</p>{page==="dashboard"&&<button className="text-btn" onClick={()=>{const h=document.getElementById("vision-heading");h?.focus({preventScroll:true});h?.scrollIntoView({block:"center"})}}>رؤية المنصة <ChevronLeft size={15}/></button>}</div><div className="button-row">{page==="ambassadors"&&managing&&<button className="btn primary" onClick={()=>setModal({type:"ambassador"})}><Plus size={17}/>إضافة سفير</button>}{(page==="achievements")&&(managing||data.me.role==="ambassador")&&<button className="btn primary" disabled={!!period?.locked||!data.ambassadors.some(a=>a.active&&canWriteFor(data.me,a.id))} onClick={()=>setModal({type:"achievement"})}><Plus size={17}/>تسجيل إنجاز</button>}{page==="reports"&&<><button className="btn" onClick={()=>exportCsv()}><Download size={16}/>Excel ‏(CSV)</button><button className="btn primary" onClick={()=>window.print()}><Printer size={16}/>تقرير PDF / طباعة</button></>}</div></div>
        {page==="tasks"&&<label className="checkbox-label"><input type="checkbox" checked={scopeTasks} onChange={e=>setScopeTasks(e.target.checked)}/>تصفية المهام حسب الفترة والولاية والجهة</label>}
        {(page!=="tasks"||scopeTasks)&&<div className="filter-bar"><label className="period-filter"><span><Clock3 size={15}/>فترة الرصد</span><select value={periodId} onChange={e=>setPeriodId(e.target.value)} aria-label="فترة الرصد">{data.periods.map(p=><option key={p.id} value={p.id}>{p.label}{p.locked?" — مغلقة":""}</option>)}</select></label><div className="filter-divider"/><label><span>الولاية</span><select value={wilaya} onChange={e=>{setWilaya(e.target.value);setOrganization("")}}><option value="">جميع الولايات</option>{["البريمي","محضة","السنينة"].map(w=><option key={w}>{w}</option>)}</select></label><label className="organization-filter"><span>الجهة</span><select value={organization} onChange={e=>setOrganization(e.target.value)}><option value="">جميع الجهات</option>{organizations.map(o=><option key={o}>{o}</option>)}</select></label><div className="filter-end"><span className={"period-status "+(period?.locked?"locked":"")}><span className="live-dot"/>{period?.locked?"فترة مغلقة":"الرصد مفتوح"}</span><button className="icon-btn" disabled={busy} aria-label="تحديث البيانات" onClick={async()=>{if(demo){setToast({message:"العرض التجريبي محدث."});return}setBusy(true);try{await reload();setToast({message:"تم تحديث البيانات."})}catch(e){setToast({message:e instanceof Error?e.message:"تعذر التحديث.",error:true})}finally{setBusy(false)}}}><RefreshCw size={16} className={busy?"spinning":""}/></button></div></div>}
        {page==="explore"&&period&&<PerformanceExplorer key={period.id} period={period} data={data} ids={included} open={a=>setModal({type:"record",item:a})}/>}
        {page==="tasks"&&role!=="viewer"&&queue(true)}
        {page==="activities"&&period&&data.me.role!=="viewer"&&<ActivityRequests ids={included} focus={activityFocus} clear={()=>setActivityFocus("")} key={period.id+activityFocus} data={data} period={period} act={requestAction} done={completed} open={id=>{const a=data.achievements.find(x=>x.id===id);if(a)setModal({type:"record",item:a})}}/>}
        {page==="achievements"&&data.me.role!=="viewer"&&<button className="btn" onClick={()=>navigate("activities")}>التوعية والتدريب: فتح استمارات الأنشطة</button>}
        {page==="dashboard"&&<>
          {role==="ambassador"&&<Panel title="تقديم نشاط توعية أو تدريب" subtitle="ابدأ باستمارة النشاط قبل التنفيذ ليراجعها مكتب المحافظ." action={<button className="btn primary" disabled={!period||!!period.locked||!data.ambassadors.some(a=>a.active&&a.id===data.me.ambassador_id)} onClick={()=>{navigate("activities");setActivityFocus("new")}}>تقديم نشاط</button>}>{null}</Panel>}
          {(role==="ambassador"||role==="reviewer")&&queue(false)}
          <section className="overview-hero"><div><span className="hero-kicker"><span/>متابعة • توثيق • أثر</span><h2>أداء السفراء خلال فترة الرصد</h2><p>الإنجازات المعتمدة تتحول إلى مؤشرات تساعدك على تحديد التقدم، وأولويات الدعم.</p><button onClick={()=>navigate("explore")}>استكشف الأداء وقارن الفترات<ArrowUpLeft size={17}/></button></div><div className="hero-visual" aria-label={"متوسط تحقق المستهدفات "+(average??0)+" بالمئة"}><div className="hero-orbit"/><div className="hero-ring" style={{background:"conic-gradient(#82d7ed 0 "+(average??0)+"%,rgba(255,255,255,.12) "+(average??0)+"% 100%)"}}><div><strong>{average===null?"—":number(average)}<small>{average===null?"":"%"}</small></strong><span>متوسط التحقق</span></div></div><span className="hero-chip"><CheckCircle2 size={14}/>{number(approved.length)} سجل معتمد</span></div></section>
          <div className="stats-grid">{[{label:"السفراء في العرض",value:number(people.length),meta:"ضمن معايير التصفية",icon:Users,tone:"teal"},{label:"متوسط تحقق المستهدفات",value:average===null?"—":number(average)+"%",meta:number(evaluated.length)+" سفير بمستهدفات مكتملة",icon:Target,tone:"blue"},{label:"إنجازات بانتظار المراجعة",value:number(pending.length),meta:"لا تدخل في احتساب الأداء",icon:Clock3,tone:"amber"},{label:"مشاركات مستفيدة",value:number(beneficiaries),meta:"من المعتمد • قد يتكرر الشخص",icon:GraduationCap,tone:"purple"}].map(({label,value,meta,icon:Icon,tone})=><section className="stat-card" key={label}><div><span>{label}</span><strong>{value}</strong><small>{meta}</small></div><span className={"stat-icon "+tone}><Icon size={22}/></span></section>)}</div>
          {role==="admin"&&queue(false)}
          <PlatformVision/>
          <div className="dashboard-grid"><Panel title="مقارنة أداء السفراء" subtitle="تحقق المستهدفات لكل سفير" action={<button className="text-btn" onClick={()=>navigate("ambassadors")}>جميع السفراء<ChevronLeft size={14}/></button>}><div className="ranking-chart">{ranked.slice(0,6).map((a,i)=><button className="ranking-row" key={a.id} onClick={()=>setModal({type:"profile",item:a})}><span className="ranking-number">{number(i+1)}</span><Initials name={a.name} index={i}/><span className="ranking-name">{a.name}<small>{a.organization}</small></span><span className="ranking-track"><i style={{width:(a.result.score??0)+"%",background:i===0?"#5169b1":"#3d9bc0"}}/></span><Score value={a.result.score}/></button>)}{!ranked.length&&<Empty title="ابدأ بإضافة السفراء" description="ستظهر مقارنة الأداء فور تسجيل الإنجازات واعتمادها.">{managing&&<button className="btn primary" onClick={()=>setModal({type:"ambassador"})}><Plus size={16}/>إضافة أول سفير</button>}</Empty>}</div><div className="chart-note"><Info size={14}/>النتائج مبنية على أوزان مقترحة، وحد كل مؤشر ١٠٠٪.</div></Panel><Panel title="ما يحتاج انتباهك" subtitle="أولويات المتابعة لهذه الفترة" className="attention-panel"><button className="attention-item" onClick={()=>navigate(reviewing?"review":"achievements")}><span className="stat-icon amber"><Clock3 size={20}/></span><div><b>{number(pending.length)} إنجاز بانتظار المراجعة</b><p>اعتماد الأدلة يحدّث الأداء مباشرة.</p></div><ChevronLeft size={16}/></button><button className="attention-item" onClick={()=>navigate("ambassadors")}><span className="stat-icon blue"><LifeBuoy size={20}/></span><div><b>{number(needsSupport.length)} سفير يحتاج متابعة</b><p>تحقق المستهدفات أقل من ٤٠٪.</p></div><ChevronLeft size={16}/></button><div className="method-note"><ShieldCheck size={24}/><b>الرصد يبدأ من دليل موثوق</b><p>أرفق ما يثبت التنفيذ، وميّز بين العمل المخطط والمنجز.</p></div></Panel></div>
          <Panel title="قراءة المحاور" subtitle="متوسط تحقق كل محور عبر السفراء في العرض" action={<button className="text-btn" onClick={()=>navigate("indicators")}>تفاصيل المؤشرات<ChevronLeft size={14}/></button>}><div className="axes-summary">{axes.map((axis,i)=>{const Icon=axisIcons[i%axisIcons.length],parts=ranked.map(a=>a.result.parts.find(p=>p.axis.id===axis.id)).filter(p=>p&&p.target>0),ratio=parts.length?parts.reduce((n,p)=>n+(p?.ratio??0),0)/parts.length:0;return <article key={axis.id}><span className={"axis-icon tone-"+i}><Icon size={22}/></span><h3>{axis.label}</h3><div><strong>{(!ranked.length?"لا توجد بيانات ضمن التصفية":!parts.length?"لم يُحدّد مستهدف":number(Math.round(ratio*100)))}{parts.length>0&&<small>%</small>}</strong><span>وزن {number(axis.weight)}٪</span></div><div className="axis-track"><i style={{width:ratio*100+"%"}}/></div></article>})}</div></Panel>
          <Panel title="أحدث الإنجازات" subtitle="آخر السجلات في فترة الرصد" action={<button className="text-btn" onClick={()=>navigate("achievements")}>عرض السجل<ChevronLeft size={14}/></button>}>{recordCards([...records].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3))}</Panel>
        </>}
        {page==="ambassadors"&&<Panel title={"دليل السفراء • "+number(people.length)} action={<div className="search-box"><Search size={16}/><input aria-label="البحث عن سفير" placeholder="ابحث بالاسم أو الجهة..." value={query} onChange={e=>setQuery(e.target.value)}/></div>}><div className="table-toolbar"><p>افتح ملف السفير للاطلاع على تفاصيل المؤشرات والإنجازات.</p><label className="checkbox-label"><input type="checkbox" checked={showArchived} onChange={e=>setShowArchived(e.target.checked)}/>عرض المؤرشفين</label></div>{directoryTable()}</Panel>}
        {(page==="achievements"||page==="review")&&<Panel title={page==="review"?"الإنجازات المرسلة للمراجعة":"جميع إنجازات الفترة"} action={page==="achievements"?<select className="compact-select" aria-label="حالة الإنجاز" value={status} onChange={e=>setStatus(e.target.value)}><option value="">جميع الحالات</option>{Object.entries(STATUS_LABELS).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select>:<span className="tag amber">{number(pending.length)} بانتظار المراجعة</span>}>{recordCards(page==="review"?pending:records.filter(a=>!status||a.status===status))}</Panel>}
        {page==="indicators"&&<>
          <div className="info-banner"><Info size={19}/><div><b>منهجية احتساب المؤشرات.</b> يمكن لمكتب المحافظ تعديل الأسماء والأوزان والمستهدفات قبل اعتمادها. تحتسب الكميات المعتمدة فقط.</div></div>
          <Panel title="محاور القياس" subtitle={"مجموع الأوزان: "+number(axes.reduce((n,a)=>n+a.weight,0))+"٪"} action={managing&&<button className="btn small" disabled={!!period?.locked} onClick={()=>setModal({type:"indicators"})}><Settings2 size={15}/>تعديل المعايير</button>}><div className="indicator-grid">{axes.map((i,j)=>{const Icon=axisIcons[j%5];return <article className="indicator-card" key={i.id}><div><span className={"axis-icon tone-"+j}><Icon size={24}/></span><span className="weight-badge">{number(i.weight)}٪</span></div><h3>{i.label}</h3><p>{i.description}</p><div className="indicator-bottom"><span>المستهدف الافتراضي</span><b>{number(i.default_target)} {i.unit} / ربع سنة</b></div></article>})}</div></Panel>
          <Panel title="مستهدفات السفراء" subtitle="عدّل الهدف حسب دور السفير وطبيعة جهته. الأهداف تخص الفترة المحددة."><div className="target-list">{people.map((a,i)=><div className="target-row" key={a.id}><Initials name={a.name} index={i}/><div><b>{a.name}</b><small>{a.organization}</small></div><div className="target-pills">{axes.map(axis=><span key={axis.id}>{axis.label}<b>{number(data.targets.find(t=>t.ambassador_id===a.id&&t.indicator_id===axis.id)?.value??0)}</b></span>)}</div>{managing&&<button className="btn small" disabled={!!period?.locked} onClick={()=>setModal({type:"targets",item:a})}><Pencil size={14}/>تعديل</button>}</div>)}{!people.length&&<Empty title="لا توجد مستهدفات بعد" description="أضف سفيراً لإنشاء مستهدفاته الافتراضية، ثم خصصها حسب طبيعة عمله."/>}</div></Panel>
          <div className="methodology"><h3>كيف تحتسب النتيجة؟</h3><p>لكل مؤشر: المنجز المعتمد ÷ المستهدف، وبحد أقصى ١٠٠٪، ثم تضرب النسبة في وزن المؤشر. تجمع نتائج المحاور لتكوين النتيجة النهائية. إذا نقص أحد المستهدفات فلا يصنف السفير.</p><div><span>٨٥٪ فأعلى: تحقق مرتفع</span><span>٦٥–٨٤٫٩٪: تحقق جيد</span><span>٤٠–٦٤٫٩٪: تحقق متوسط</span><span>أقل من ٤٠٪: يحتاج متابعة</span></div><small>هذه الحدود مقترحة للتجربة. تعديل الأوزان أو المستهدفات يعيد احتساب الفترة المفتوحة، ويسجل في سجل التغييرات.</small></div>
        </>}
        {page==="reports"&&<>
          <div className="report-intro"><FileBarChart2 size={35}/><div><h2>تقرير أداء السفراء</h2><p>{period?.label} • {wilaya||"جميع الولايات"} • {organization||"جميع الجهات"}</p></div><span className="tag neutral">{demo?"بيانات تجريبية":"مبني على السجلات المعتمدة"}</span></div>
          <div className="stats-grid report-stats">{[["السفراء",number(people.length)],["متوسط التحقق",average===null?"—":number(average)+"٪"],["الإنجازات المعتمدة",number(approved.length)],["المشاركات المستفيدة",number(beneficiaries)]].map(([label,value])=><div className="stat-card" key={label}><div><span>{label}</span><strong>{value}</strong></div></div>)}</div>
          <Panel title="جدول الأداء التفصيلي" action={<label className="checkbox-label"><input type="checkbox" checked={showArchived} onChange={e=>setShowArchived(e.target.checked)}/>يشمل المؤرشفين</label>}>{directoryTable(true)}</Panel>
          <div className="report-actions"><button className="btn" onClick={()=>exportCsv(true)}><Download size={16}/>تصدير سجل الإنجازات ‏(CSV)</button><p><Info size={15}/>لحفظ التقرير PDF، اختر «حفظ كملف PDF» في نافذة الطباعة.</p></div>
          <Panel title="الإنجازات المعتمدة">{recordCards(approved)}</Panel>
        </>}
        {page==="settings"&&managing&&<>
          <Panel title="المستخدمون والصلاحيات" subtitle="الدخول بالبريد الإلكتروني وكلمة المرور، والصلاحيات حسب البريد الإلكتروني." action={<button className="btn primary small" onClick={()=>setModal({type:"member"})}><Plus size={15}/>إضافة مستخدم</button>}><div className="info-banner inline-info"><ShieldCheck size={18}/><p>أنشئ حساب الدخول في Supabase أولاً، ثم حدّد هنا اسم المستخدم ومسمّاه ودوره.</p></div><div className="table-scroll" role="region" aria-label="جدول بيانات، يمكن تمريره أفقيًا" tabIndex={0}><table><thead><tr><th>المستخدم</th><th>الدور</th><th>ملف السفير</th><th>الإجراءات</th></tr></thead><tbody>{data.members.map(m=><tr key={m.email}><td><b>{m.name}</b>{m.job_title&&<small>{m.job_title}</small>}<small dir="ltr">{m.email}</small></td><td data-label="الدور"><span className="tag neutral">{ROLE_LABELS[m.role]}</span></td><td data-label="ملف السفير">{data.ambassadors.find(a=>a.id===m.ambassador_id)?.name??"—"}</td><td data-label="الإجراءات">{m.user_id!==real?.me.user_id&&<div className="button-row"><button className="icon-btn" aria-label={"تعديل صلاحية "+m.name} onClick={()=>setModal({type:"member",item:m})}><Pencil size={15}/></button><button className="icon-btn danger" aria-label={"إزالة صلاحية "+m.name} disabled={busy} onClick={()=>{if(window.confirm("إزالة صلاحية "+m.name+" من التطبيق؟"))quickAction({action:"removeMember",email:m.email},"تمت إزالة الصلاحية.")}}><X size={16}/></button></div>}</td></tr>)}</tbody></table>{!data.members.length&&<p className="table-note">المستخدمون الحقيقيون يظهرون في السجل الفعلي.</p>}</div></Panel>
          <Panel title="فترات الرصد" subtitle="إغلاق الفترة يحمي الإنجازات والمؤشرات والمستهدفات من التعديل." action={<button className="btn small" onClick={()=>setModal({type:"period"})}><Plus size={15}/>إضافة ربع سنة</button>}><div className="period-list">{data.periods.map(p=><div key={p.id}><span className={"stat-icon "+(p.locked?"blue":"teal")}>{p.locked?<LockKeyhole size={20}/>:<UnlockKeyhole size={20}/>}</span><section><h3>{p.label}</h3><p>{dateLabel(p.starts_on)} — {dateLabel(p.ends_on)}</p></section><span className={"tag "+(p.locked?"neutral":"green")}>{p.locked?"مغلقة":"مفتوحة"}</span><button className="btn small" disabled={busy} onClick={()=>{if(window.confirm(p.locked?"إعادة فتح الفترة للتعديل؟":"إغلاق "+p.label+" وحماية بياناتها من التعديل؟"))quickAction({action:"lock",period_id:p.id,locked:!p.locked},p.locked?"أعيد فتح الفترة.":"تم إغلاق الفترة.")}}>{p.locked?"إعادة فتح":"إغلاق الفترة"}</button></div>)}</div></Panel>
          <Panel title="سجل التغييرات" subtitle="آخر ١٠٠ عملية، مع المستخدم ووقت التنفيذ."><div className="audit-list">{data.audit.map(a=><div key={a.id}><span><Activity size={15}/></span><section><b>{a.action}</b><small>{a.actor}</small></section><time>{new Date(a.created_at).toLocaleString("ar-OM",{timeZone:"Asia/Muscat",dateStyle:"short",timeStyle:"short"})}</time></div>)}{!data.audit.length&&<p className="table-note">سيظهر هنا سجل الإضافات والتعديلات والمراجعات.</p>}</div></Panel>
        </>}
        <footer className="app-footer"><span>سفراء • محافظة البريمي</span><span>مؤشرات أداء سفراء التحول الرقمي</span></footer>
      </main><nav className="mobile-tabs" aria-label="التنقل السريع">
 {([{id:"dashboard",title:"الرئيسية",icon:LayoutDashboard},{id:role==="viewer"?"achievements":"tasks",title:role==="viewer"?"الإنجازات":"مهامي",icon:ClipboardList},{id:"reports",title:"التقارير",icon:FileBarChart2}] as const).map(({id,title,icon:Icon})=><button key={id} aria-current={page===id?"page":undefined} onClick={()=>navigate(id)}><Icon aria-hidden="true" size={19}/><span>{title}</span></button>)}
 <button aria-controls="office-navigation" aria-expanded={mobileNav} className={["dashboard",role==="viewer"?"achievements":"tasks","reports"].includes(page)?"":"section-active"} onClick={e=>openMenu(e.currentTarget)}><Menu aria-hidden="true" size={19}/><span>المزيد</span></button>
 </nav></div>
    </div>
    {modal&&period&&<EditorModal modal={modal} data={data} axes={axes} period={period} demo={demo} onClose={()=>setModal(null)} onChange={setModal} onAction={requestAction} onUpload={upload} onDone={completed}/>}
    {toast&&<div className={"toast "+(toast.error?"error":"")} role="status">{toast.error?<Info size={19}/>:<CheckCircle2 size={19}/>}<span>{toast.message}</span><button aria-label="إغلاق التنبيه" onClick={()=>setToast(null)}><X size={15}/></button></div>}
    <section className="print-report"><header><div><h1>تقرير مؤشرات أداء سفراء التحول الرقمي</h1><p>محافظة البريمي • مكتب المحافظ • {period?.label}</p><p>{wilaya||"جميع الولايات"} • {organization||"جميع الجهات"} • {showArchived?"يشمل المؤرشفين":"السفراء النشطون"}</p></div><b>سفراء</b></header>{demo&&<div className="print-demo">بيانات تجريبية — لا تمثل أداء فعلياً</div>}<p>السفراء: {number(people.length)} • متوسط التحقق: {average===null?"غير مقيم":number(average)+"٪"} • السجلات المعتمدة: {number(approved.length)}</p>{directoryTable(true)}<h2>المحاور والأوزان</h2><table><thead><tr><th>المؤشر</th><th>الوزن</th><th>الوحدة</th></tr></thead><tbody>{axes.map(i=><tr key={i.id}><td>{i.label}</td><td>{number(i.weight)}٪</td><td>{i.unit}</td></tr>)}</tbody></table><h2>الإنجازات المعتمدة</h2><table><thead><tr><th>السفير</th><th>الإنجاز</th><th>المؤشر</th><th>التاريخ</th><th>الكمية</th></tr></thead><tbody>{approved.map(a=><tr key={a.id}><td>{data.ambassadors.find(p=>p.id===a.ambassador_id)?.name}</td><td>{a.title}</td><td>{axes.find(i=>i.id===a.indicator_id)?.label}</td><td>{dateLabel(a.date)}</td><td>{number(a.quantity)}</td></tr>)}</tbody></table><p className="print-footnote">النتيجة = مجموع (المنجز المعتمد ÷ المستهدف، بحد أقصى ١٠٠٪) × وزن المؤشر. المعايير وحدود التصنيف مقترحة. المشاركات المستفيدة قد تتضمن تكرار الشخص نفسه. تاريخ استخراج التقرير: {new Date().toLocaleDateString("ar-OM",{timeZone:"Asia/Muscat"})}.</p></section>
  </>;
}
function ArrowLeftIcon(){return <ArrowRight size={15} style={{transform:"rotate(180deg)"}}/>}
