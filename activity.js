// One day's aligned GPS + collar data, seconds since local midnight, g and deg/s.
export const header="t,lat,lon,ax,ay,az,gx,gy,gz"
export const labels=['停留','散步','跑动','原地活动','移动','待确认']
export function clock(t){return [Math.floor(t/3600),Math.floor(t/60)%60].map(x=>String(x).padStart(2,'0')).join(':')}
export function duration(t){let v=Math.round(t);return (v>=60?Math.floor(v/60)+(v%60?' 分 ':' 分钟'):'')+(v%60||!v?v%60+' 秒':'')}
export const lengthText=n=>n<1000?Math.round(n)+' 米':(n/1000).toFixed(2)+' 公里'
const sd=a=>{const avg=a.reduce((x,y)=>x+y,0)/a.length;return Math.sqrt(a.reduce((sum,v)=>sum+(v-avg)**2,0)/a.length)}
export function parseCSV(s){
 const lines=s.trim().split(/\r?\n/)
 if(lines.shift().trim()!==header)throw Error('表头不匹配，请按示例的九列顺序保存。')
 if(lines.length>300000)throw Error('请先将记录降采样至 30 万行以内。')
 let last=-1
 const a=lines.map((l,i)=>{
  const p=l.split(','),[t,lat,lon,ax,ay,az,gx,gy,gz]=p.map(Number)
  if(p.length!==9||p.some(v=>!v.trim()||!Number.isFinite(Number(v)))||t<0||t>=86400||t<=last||Math.abs(lat)>=90||Math.abs(lon)>180||Math.max(Math.abs(ax),Math.abs(ay),Math.abs(az))>100||Math.max(Math.abs(gx),Math.abs(gy),Math.abs(gz))>10000)throw Error('第 '+(i+2)+' 行数据无效，请检查量纲、缺失值和时间顺序。')
  last=t
  return {t,lat,lon,acc:Math.hypot(ax,ay,az),rot:Math.hypot(gx,gy,gz)}
 })
 if(a.length<10)throw Error('请提供至少 10 行对齐数据。')
 const {lat,lon}=a[0],scale=111320*Math.cos(lat*Math.PI/180)
 for(const r of a){r.x=(r.lon-lon)*scale;r.y=(lat-r.lat)*111320}
 return a
}
function describe(a,from,to){
 const t=a[from].t,end=a[to].t,seconds=end-t
 let meters=0,prev=a[from]
 for(let i=from+1;i<=to;i++){
  const r=a[i]
  if(i!==to&&r.t-prev.t<1)continue
  meters+=Math.hypot(r.x-prev.x,r.y-prev.y);prev=r
 }
 const rows=a.slice(from,to+1),v=meters/seconds,energy=sd(rows.map(r=>r.acc)),rotation=Math.sqrt(rows.reduce((q,r)=>q+r.rot*r.rot,0)/rows.length)
 const kind=v>12?5:v<.45?(energy<.075&&rotation<25?0:3):energy<.045?4:v>=2.25&&energy>=.24?2:v<2.25?1:4
 return {t,end,seconds,meters,v,energy,rotation,kind,from,to}
}
export function clusters(a){
 const events=[]
 function trip(start,stop){
  let s=start,prev=null
  while(s<stop){
   let j=s+1
   while(j<stop&&a[j].t-a[s].t<5)j++
   if(a[stop].t-a[j].t<3)j=stop
   if(a[j].t-a[s].t<3||j-s<3)break
   const e=describe(a,s,j)
   if(prev&&prev.kind===e.kind){prev.to=j}
   else{events.push(e);prev=e}
   s=j
  }
 }
 let start=0
 for(let i=1;i<=a.length;i++)if(i===a.length||a[i].t-a[i-1].t>2){trip(start,i-1);start=i}
 if(!events.length)throw Error('没有连续片段。请提供至少 3 秒、相邻采样间隔不超过 2 秒的数据。')
 if(events.length>500)throw Error('活动片段超过 500 个，请先按时段切分。')
 return events.map(e=>({...describe(a,e.from,e.to),kind:e.kind}))
}
export function sampleCSV(){
 const routes=[
 ['07:32',205,1,'M142 354 C180 295 166 210 245 169'],
 ['07:36',95,2,'M245 169 C343 163 367 98 475 130'],
 ['07:38',135,0,'M475 130 L475 130'],
 ['07:41',300,1,'M475 130 Q667 114 648 284'],
 ['07:47',475,1,'M648 284 C625 402 463 361 368 362 S227 348 142 354'],
 ['18:12',85,2,'M142 354 Q195 409 304 389'],
 ['18:14',180,1,'M304 389 Q207 327 142 354']
 ]
 const data=[header]
 for(const [time,seconds,kind,d] of routes){
  const [h,m]=time.split(':').map(Number),p=document.createElementNS('http://www.w3.org/2000/svg','path')
  p.setAttribute('d',d);const len=p.getTotalLength()
  for(let n=0;n<=seconds*10;n++){
   const t=n/10,u=t/seconds,pos=p.getPointAtLength(u*len),w=t*(kind===2?18.6:10.7)
   const power=[.018,.167,.51][kind]*(.90+.22*Math.cos(t*.58)+.12*Math.sin(1.77*t)),a=Math.sin(w)*power
   // Entirely fictional coordinates (not a real walk).
   data.push([+(h*3600+m*60+t).toFixed(1),(-pos.y*1.45/111320).toFixed(8),(pos.x*1.45/111320).toFixed(8),.6*a,power*Math.cos(w),1+a,120*a,75*power*Math.cos(w),30*a].map((v,i)=>i>2?v.toFixed(4):v).join(','))
  }
 }
 return data.join('\n')
}

