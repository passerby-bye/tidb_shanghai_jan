import {postcard} from './postcard'
import {parseCSV,clusters,clock,duration,lengthText,sampleCSV,header,labels} from './activity'
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)]
const pop=$('#pop'),seek=$('#seekDay'),land=$('#land')
let rows,events,active=-1,playing=false,progress=0,sample=true,demo='',lastTime=0,stops=[]
const spots=['林荫道','大草坪','大草坪','小木桥','回家路上','花园','家门口']
const headline=['早呀，出门啦！','草地上，开跑！','把脚步按了暂停','慢慢走过小木桥','兜了一圈，回家啦','傍晚的第二场冲刺','今天就走到这里']
const generic=['给脚步放个假','一步一步逛一逛','突然跑了一小段','我在原地动了动','位置变了，脚步呢？','这段先留个问号']
function drawDetails(){
 const shapes=[
 [28,123,1.23],[77,166,.85],[110,109,1.05],[157,202,.69],[228,90,.87],[283,86,.97],[312,64,.7],
 [529,74,.75],[557,100,.72],[703,93,1.25],[753,139,.91],[793,111,1.32],[760,238,.68],
 [342,294,1.17],[382,273,.83],[412,300,.76],[420,238,.61],[588,263,.66],
 [747,432,.99],[787,399,.9],[691,460,.7],[620,519,1.14],[559,489,.72],[6,516,1.42],[81,506,.94],[133,518,1.13],[226,492,.62]
 ]
 $('#detail').innerHTML=shapes.map(([x,y,s],i)=>'<use href="#'+(i%3===1?'spruce':'oak')+'" transform="translate('+x+' '+y+') scale('+s+')"/>').join('')+
 [[43,200],[163,172],[339,201],[301,316],[485,215],[590,395],[53,421],[185,431],[248,402],[370,63],[242,254],[740,183],[714,355],[532,105],[630,458],[370,427],[298,44],[157,67]].map(([x,y],i)=>'<use href="#'+(i%3?'daisy':'grass')+'" x="'+x+'" y="'+y+'" width="22" height="22"/>').join('')
}
function textFor(e,i){
 const time=duration(e.seconds),dist=lengthText(e.meters)
 if(sample)return [
  '早上沿着林荫道走了 '+dist+'。一出门，我的小爪子就开始打拍子了。',
  '刚到大草坪，我就把步子加快啦！这一段跑了 '+dist+'，用了 '+time+'。要是风有尾巴，大概也会跟着我摇吧。',
  '跑完这一段，我在草坪边停了 '+time+'。这几分钟，项圈也安静了下来。',
  '又出发啦。这回我放慢了脚步，一路走到小木桥，走了整整 '+time+'。',
  '沿着小路绕回家门口，最后这段走了 '+dist+'。早上的散步到这里就收尾啦。',
  '傍晚又出门了！从家到花园，我又跑了 '+time+'。小短腿的第二场表演，结束！',
  '最后这 '+dist+'，我慢悠悠地走回了家。今天的脚印，就先画到这里吧。'
 ][i]
 return ['这一段我停留了 '+time+'，项圈没怎么动。','小爪子走了 '+time+'，沿途留下大约 '+dist+' 的脚印。','我像是跑了起来，'+time+' 里移动了大约 '+dist+'。','我没走远，项圈却晃了起来。具体在做什么，留给你补上一笔。','位置在变化，项圈记录的动作还不足以判断我怎么移动。','这一段的位置变化太快，可能有定位跳点，先不计入里程。'][e.kind]
}
function install(csv,isSample){
 const a=parseCSV(csv),es=clusters(a)
 if(isSample&&es.length!==spots.length)throw Error('示例数据分段有误')
 const xs=a.reduce((p,r)=>[Math.min(p[0],r.x),Math.max(p[1],r.x),Math.min(p[2],r.y),Math.max(p[3],r.y)],[Infinity,-Infinity,Infinity,-Infinity])
 const [x0,x1,y0,y1]=xs,k=Math.min(640/Math.max(x1-x0,1),320/Math.max(y1-y0,1))
 for(const r of a){r.X=isSample?r.x/1.45+142:400+(r.x-(x0+x1)/2)*k;r.Y=isSample?r.y/1.45+354:275+(r.y-(y0+y1)/2)*k}
 stop()
 rows=a;events=es;sample=isSample;active=-1;
 const total=es.reduce((s,e)=>s+(e.kind===5||e.kind===3||e.kind===0?0:e.meters),0)
 $('#sampleTag').textContent=sample?'模拟数据':'已导入 · 本地'
 $('#totals').textContent='约 '+lengthText(total)+' · '+duration(es.reduce((s,e)=>s+e.seconds,0))+' · '+es.length+' 段'
 $('#key').textContent=sample?'公园示意图':'相对轨迹 · 上北下南'
 $('#scenePark').setAttribute('visibility',sample?'visible':'hidden');$('#plain').setAttribute('visibility',sample?'hidden':'visible')
 $('#map').style.background=sample?'#c3eb85':'#dff5f0'
 let path='',dots='',times='',coords=[]
 stops=[]
 es.forEach((e,i)=>{
  const a=rows[e.from],b=rows[e.to],stride=Math.max(1,Math.ceil((e.to-e.from)/400)),pts=[]
  for(let j=e.from;j<e.to;j+=stride)pts.push(rows[j])
  pts.push(b)
  const d='M'+pts.map(p=>p.X.toFixed(1)+' '+p.Y.toFixed(1)).join(' L')
  if(e.kind!==5)path+='<g data-section="'+i+'"><path stroke="white" stroke-width="15" d="'+d+'"/><path stroke="#3567e7" data-idx="'+i+'" stroke-width="8" d="'+d+'"/></g>'
  const near=coords.find(c=>Math.hypot(c.X-b.X,c.Y-b.Y)<42)
  if(near)near.ids.push(i)
  else if(coords.length<22)coords.push({...b,ids:[i]})
  times+='<button data-index="'+i+'"><time>'+clock(a.t)+'</time>'+labels[e.kind]+'</button>'
  stops.push(e.seconds+(stops.at(-1)||0))
 })
 for(const p of coords){
  const nums=p.ids.map(j=>j+1),caption=nums.length<=2?nums.join('·'):nums[0]+'+'
  dots+='<button data-ids="'+p.ids.join(',')+'" aria-label="片段 '+nums.join('、')+'" style="left:'+p.X/8+'%;top:'+p.Y/5.1+'%">'+caption+'</button>'
 }
 $('#tracks').innerHTML=path;$('#markers').innerHTML=dots;$('#dayEvents').innerHTML=times
 $$('[data-ids]').forEach(b=>b.onclick=()=>{const ids=b.dataset.ids.split(',').map(Number);jump(ids[(ids.indexOf(active)+1)%ids.length])})
 $$('[data-index]').forEach(b=>b.onclick=()=>jump(+b.dataset.index))
 $$('#tracks path[data-idx]').forEach(b=>b.onclick=()=>jump(+b.dataset.idx))
 seek.max=stops.at(-1);seek.step=.1
 jump(sample?1:0)
}
function activate(i){
 if(active===i)return
 active=i
 const e=events[i]
 $('#pointNo').textContent=(i+1)+' / '+events.length
 $('#when').textContent=clock(e.t)+'–'+clock(e.end)+' · '+(sample?spots[i]:'片段 '+(i+1))
 $('#actTitle').textContent=sample?headline[i]:generic[e.kind]
 $('#moment').textContent=textFor(e,i)
 $('#metric').innerHTML='<span>加速度波动 · '+labels[e.kind]+'</span><span>'+e.energy.toFixed(2)+' g</span>'
 let bars=''
 const n=e.to-e.from+1
 for(let j=0;j<63;j++){
  const start=e.from+Math.floor(n*j/63),end=e.from+Math.ceil(n*(j+1)/63)
  let sum=0
  for(let p=start;p<end;p++)sum+=(rows[p].acc-1)**2
  const h=Math.min(60,3+Math.sqrt(sum/(end-start))*107)
  bars+='<rect x="'+(j*6+2)+'" y="'+(31-h/2)+'" width="4.4" height="'+h+'" rx="2" fill="'+(h>42?'#fa7646':'#326cd8')+'"/>'
 }
 $('#energy').innerHTML=bars
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
  $('#storyContent').animate?.([{opacity:.3,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'})
 }
 $('#points').innerHTML=events.length<=12?events.map((_,j)=>'<i class="'+(i===j?'on':'')+'"></i>').join(''):(i+1)+' / '+events.length
 $$('[data-ids]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ids.split(',').map(Number).includes(i)))
 $$('[data-index]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.index)===i))
 $$('#tracks path[data-idx]').forEach(b=>b.setAttribute('stroke',+b.dataset.idx===i?'#ff623e':'#3567e7'))
 const chosen=$('#tracks g[data-section="'+i+'"]');if(chosen)$('#tracks').append(chosen)
 const strip=$('#dayEvents'),sel=strip.children[i]
 strip.scrollLeft+=sel.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-sel.offsetWidth)/2
}
function align(){
 const r=land.getBoundingClientRect(),box=$('#map').getBoundingClientRect(),dots=$('#dots')
 dots.style.cssText='left:'+(r.left-box.left)+'px;top:'+(r.top-box.top)+'px;width:'+r.width+'px;height:'+r.height+'px'
}
function draw(n){
 progress=Math.max(0,Math.min(stops.at(-1),n))
 seek.value=progress
 const i=stops.findIndex(s=>s>=progress)
 activate(i)
 const e=events[i],t=e.t+progress-(stops[i-1]||0)
 let l=e.from,h=e.to
 while(l<h){const m=(l+h)>>1;if(rows[m].t<t)l=m+1;else h=m}
 const r=rows[l]
 $('#motion').style.setProperty('--cursor',100*(t-e.t)/e.seconds+'%')
 seek.style.setProperty('--played',100*progress/stops.at(-1)+'%')
 $('#pindog').style.left=r.X/8+'%';$('#pindog').style.top=r.Y/5.1+'%';$('#clock').textContent=clock(t)
}
function jump(i){stop();const j=(i+events.length)%events.length;draw((stops[j-1]||0)+events[j].seconds*.65)}
function playIcon(){
 $('#diary').classList.toggle('playing',playing)
 $('#playDay').innerHTML='<svg viewBox="0 0 24 24"><path fill="currentColor" d="'+(playing?'M5 3h5v18H5zM14 3h5v18h-5z':'M5 2L22 12 5 22Z')+'"/></svg>'
 $('#playDay').setAttribute('aria-label',playing?'暂停轨迹':'播放轨迹')
}
function stop(){playing=false;playIcon()}
function frame(t){
 if(!playing)return
 const scale=Math.max(1,stops.at(-1)/Math.max(30,events.length*2.5))
 draw(progress+Math.max(0,Math.min(120,t-lastTime))/1000*scale);lastTime=t
 if(progress>=stops.at(-1))stop();else requestAnimationFrame(frame)
}
function modal(title,html){
 stop();$('#contents').innerHTML='<h2 id="modalTitle">'+title+'</h2>'+html
 if(!pop.open)pop.showModal()
 pop.scrollTop=0
}
function basis(){
 const e=events[active]
 modal('这段是怎么判断的？','<p class="diaryLine">'+clock(e.t)+' · '+labels[e.kind]+'（规则推测）</p><p class="sim modalText">持续 '+duration(e.seconds)+'<br>定位均速 '+e.v.toFixed(2)+' 米/秒<br>合加速度标准差 '+e.energy.toFixed(3)+' g<br>角速度均方根 '+e.rotation.toFixed(1)+' 度/秒</p><p class="note">'+(sample?'这段使用合成的 GPS 和六轴 IMU 信号。':'正在本地处理你导入的 GPS 和六轴 IMU 数据。')+'每约 5 秒判断一次，合并连续同类片段。均速达到 2.25 米/秒且加速度波动达到 0.24 g 时标为疑似跑动。均速低于 0.45 米/秒时，再看动作强度，区分停留与原地活动。彩条表示各时段合加速度偏离 1 g 的程度。</p><p class="note">这些演示阈值未经犬只实测校准。无法据此分辨坐卧、睡眠或具体情绪。播放跳过未记录时间，累计里程不计算停留、原地活动和异常高速段。</p><button class="primary" id="okay">知道了</button>')
 $('#okay').onclick=()=>pop.close()
}
function download(name,content,type){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob(['\uFEFF',content],{type}));document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},3000)
}
function importCSV(){
 modal('导入一天的轨迹','<p class="modalText">上传已按时间对齐的定位和项圈数据。在当前页面本地分析，刷新后恢复示例。</p><p class="note">CSV 表头<br><code>'+header+'</code><br>t 为当天零点起的秒数，可带小数。经纬度用十进制度，加速度用 g，角速度用度/秒。推荐每秒 10 行，每行同一时刻，超过 2 秒的空白自动断开。最多 30 万行、32 MB。</p><button class="link" id="example">下载示例 CSV</button><br><input class="file" type="file" accept=".csv,text/csv" aria-label="选择轨迹文件"><p class="warning" role="alert"></p><button class="primary" id="analyze">分析轨迹</button><button class="link" id="resetDemo">恢复模拟数据</button>')
 $('#example').onclick=()=>download('PawPal-demo.csv',demo,'text/csv')
 $('#resetDemo').onclick=()=>{install(demo,true);pop.close()}
 $('#analyze').onclick=async()=>{
  const f=$('.file').files[0],msg=$('.warning')
  try{
   if(!f)throw Error('请先选择一份 CSV。')
   if(f.size>32*1024*1024)throw Error('文件过大，请分段导入。')
   const csv=await f.text()
   if(msg.isConnected&&pop.open){install(csv,csv.trim()===demo.trim());pop.close()}
  }catch(err){msg.textContent=err.message}
 }
}
function diary(){
 const run=events.filter(e=>e.kind===2),total=events.reduce((t,e)=>t+e.seconds,0)
 const first='今天项圈记下了 '+duration(total)+'的片段。'+(run.length?'其中有 '+run.length+' 段像是在跑步，合起来 '+duration(run.reduce((t,e)=>t+e.seconds,0))+'。':'')
 const lines=events.map((e,i)=>clock(e.t)+'  '+(textFor(e,i)))
 modal('豆包的今日日记','<p class="note">'+(sample?'模拟数据':'本地导入')+' · 按轨迹和动作片段生成，可编辑后保存。不会自动发布，也不含坐标。</p><div class="observations" style="margin:10px 0"><button id="short" aria-pressed="true">朋友圈短文</button><button id="long" aria-pressed="false">完整手记</button></div><textarea id="draft" style="min-height:min(245px,32svh)" aria-label="今日日记"></textarea><button class="primary" id="saveImage">保存日记长图</button><p role="alert" id="imageMsg"></p><button class="link" id="saveNote">保存为文本</button><button class="link" style="margin-left:25px" id="copyNote">复制日记</button>')
 const area=$('#draft')
 const best=run.slice().sort((a,b)=>b.seconds-a.seconds)[0]
 const rest=events.find(e=>e.kind===0)
 const short=sample?'早上走到草坪，我花了 1 分 35 秒跑了 346 米。要是风有尾巴，大概也会跟着我摇吧。\n\n在草坪边停了两分多钟，我才慢悠悠地过了小木桥。傍晚又跑了一趟花园。\n\n今天两次跑起来，加在一起刚好 3 分钟。剩下的路，我想慢慢走。':(best?'今天有一段路，我像是跑了 '+duration(best.seconds)+'，大约 '+lengthText(best.meters)+'。':textFor(events[0],0))+(rest&&best?'\n\n也有安静的时候，项圈记下了 '+duration(rest.seconds)+' 的停留。':'')+'\n\n今天的小脚印，先记到这里。'
 const drafts={short,long:first+'\n\n'+lines.join('\n\n')}
 let mode='short'
 area.value=short
 area.oninput=()=>$('#imageMsg').replaceChildren()
 if(/MicroMessenger/i.test(navigator.userAgent)){$('#saveImage').textContent='生成长图，长按保存';$('#saveNote').hidden=true;$('#copyNote').style.marginLeft='0'}
 for(const key of Object.keys(drafts))$('#'+key).onclick=()=>{
  drafts[mode]=area.value;mode=key;area.oninput();area.value=drafts[key];area.scrollTop=0
  for(const k of Object.keys(drafts))$('#'+k).setAttribute('aria-pressed',key===k)
 }
 $('#saveImage').onclick=async()=>{
  const msg=$('#imageMsg')
  if(!area.value.trim()){msg.textContent='请先写下一段故事。';return}
  try{
   const link=document.createElement('a')
   link.href=await postcard(area.value,$('#totals').textContent,sample)
   if(/MicroMessenger|Android|iPhone|iPad/i.test(navigator.userAgent)||matchMedia('(pointer: coarse)').matches){
    msg.className='note'
    msg.textContent='长按下方图片可保存或分享。分享前请检查时间和地点。'
    const preview=document.createElement('img')
    preview.id='longPhoto';preview.alt='豆包的日记长图';preview.src=link.href
    msg.append(preview)
    await preview.decode()
    pop.scrollTop=Math.max(0,pop.scrollTop+msg.getBoundingClientRect().top-pop.getBoundingClientRect().top-20)
    return
   }
   link.download='豆包的一天.png';link.click()
   msg.className='note';msg.textContent='长图已生成。分享前请检查自己添加的时间和地点。'
  }catch(e){msg.textContent=e.message}
 }
 $('#saveNote').onclick=()=>download('豆包的一天.txt','豆包的一天'+(sample?'（模拟数据）':'')+'\n\n'+area.value,'text/plain')
 $('#copyNote').onclick=async ev=>{
  try{await navigator.clipboard.writeText(area.value);ev.target.textContent='已复制'}
  catch{area.focus();area.select();ev.target.textContent='已选中，请手动复制'}
 }
}
export function initDiary(){
 drawDetails();demo=sampleCSV();$('#dots').append($('#pindog'))
 $('#dots').insertAdjacentHTML('afterbegin','<div id="markers"></div>')
 new ResizeObserver(align).observe($('#map'))
 $('#playDay').onclick=()=>{
  if(playing)return stop()
  if(progress>=stops.at(-1)||progress===initial){draw(0);initial=-1}
  playing=true;lastTime=performance.now();playIcon();requestAnimationFrame(frame)
 }
 seek.oninput=()=>{stop();draw(+seek.value)}
 $('#backDay').onclick=()=>jump(active-1);$('#nextDay').onclick=()=>jump(active+1)
 $('#basis').onclick=basis;$('#import').onclick=importCSV
 $$('.story').forEach(btn=>btn.onclick=diary)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 install(demo,true);let initial=progress;align()
}


