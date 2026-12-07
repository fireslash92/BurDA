import {Compass,ClipboardCheck,ChartNoAxesColumnIncreasing,Signpost,ArrowLeft} from "lucide-react";

const stages=[
  {Icon:ClipboardCheck,title:"إنجاز موثّق",detail:"يسجّل السفير ما نُفّذ، ويرفق ما يثبته."},
  {Icon:ChartNoAxesColumnIncreasing,title:"مؤشر موثوق",detail:"بعد اعتماد المكتب، يدخل الإنجاز في قياس المستهدف."},
  {Icon:Signpost,title:"قرار مبني على الأداء",detail:"يقارن المكتب النتائج ويحدّد من يحتاج إلى دعم."}
];

export function PlatformVision(){
  return <section className="burda-vision" aria-labelledby="vision-heading">
    <header><span className="vision-compass"><Compass aria-hidden="true"/></span><div><h2 id="vision-heading" tabIndex={-1}>رؤية المنصة</h2><p>أن يرى مكتب المحافظ أين تقدّم سفراء التحول الرقمي، وأين يحتاجون إلى دعم.</p></div></header>
    <ol aria-label="من عمل السفير إلى قرار المكتب">{stages.map(({Icon,title,detail},index)=>
      <li key={title}><div className="vision-stage"><Icon aria-hidden="true" size={23}/><strong>{title}</strong></div><p>{detail}</p>{index<2&&<ArrowLeft className="vision-arrow" aria-hidden="true" size={17}/>}</li>
    )}</ol>
  </section>
}
