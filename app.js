
if(!Array.prototype.at)Object.defineProperty(Array.prototype,'at',{value:function(i){return this[i<0?this.length+i:i]}})
if(!CanvasRenderingContext2D.prototype.roundRect)CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){
r=Math.min(r,w/2,h/2);this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()}
const dlg=document.querySelector('#pop')
if(!dlg.showModal){
 dlg.classList.add('oldBrowser')
 dlg.showModal=function(){this.setAttribute('open','');this.open=true}
 dlg.close=function(){this.removeAttribute('open');this.open=false;this.onclose?.()}
}
function imgUrl(file){return window.pawAssets?.[file]||file}
import {studio} from './dogs'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const friends=[null,['麻薯','柴犬','#ffe8aa'],['可可','黑柴犬','#cabdff'],['米花','比熊犬','#a4e5ff'],['花卷','泰迪犬','#ffb7a1']]
const seed=[[],[1,0,0,0],[0,1,2],[],[1,0,1,1,0]]
const acts=['并肩散步','各自玩耍','主动退开'],colors=['#96e6bc','#86cfff','#ff946c']
const key='pawpal.encounters.v1'
function read(){
 try{let a=JSON.parse(localStorage.getItem(key));if(Array.isArray(a)&&a.length===5&&a.every(row=>Array.isArray(row)&&row.every(v=>acts[v]!==undefined&&Number.isInteger(v))))return a}catch{}
 return seed.map(a=>[...a])
}
let data=read(),who=1,timer,selected=1,locked=false
const stage=$('#stage'),can=$('#scene'),pop=$('#pop'),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
let webgl,dirty=true,entryAt=-5000,flag=0,hoverX=0,hoverY=0,drag={x:0,y:0,r:0},seen=true

function say(t){clearTimeout(timer);$('#info').textContent=t;$('#info').style.opacity=1;timer=setTimeout(()=>$('#info').style.opacity=0,2300)}
function save(){try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}}
function makeFlowers(){
 let a=[[3,69,3],[7,66,1.8],[31,73,2.3],[37,69,1.6],[43,76,3],[69,72,1.5],[90,76,2.1],[96,69,3.6],[9,92,3.7],[5,88,2],[95,91,3.4],[97,87,1.5],[66,95,1.3]]
 let b=[[12,74,2.1],[4,78,2],[25,69,1.8],[35,76,2.6],[49,73,1.5],[66,74,2.3],[93,72,1.8],[98,81,2.5],[87,94,2.2],[22,96,1.7],[3,95,2.1],[58,94,1.9],[39,65,1.7],[93,65,2.2]]
 $('#flowers').innerHTML=[...a,...b].map(([x,y,w],i)=>'<svg class="sprig" style="left:'+x+'%;top:'+y+'%;width:max('+w+'vw,'+w*6+'px);transform:translate(-50%,-50%) rotate('+(i*53%36-18)+'deg)"><use href="#'+(i<a.length?'daisy':'grass')+'"/></svg>').join('')
}
function setup(){
 makeFlowers()
 friends.slice(1).forEach(([n,b,c],i)=>{
  const el=document.createElement('button')
  el.style.setProperty('--tone',c);el.className='friend';el.dataset.i=i+1
  el.innerHTML='<img alt="" draggable="false" src="'+imgUrl('icon'+(i+1)+'.webp')+'"><span><b>'+n+'</b><small>'+b+'</small></span>'
  $('#friends').append(el)
  el.onclick=ev=>{if(ev.detail&&performance.now()<blockClick)return;choose(i+1,true)}
  enableDrag(el,i+1)
  const tab=document.createElement('button');tab.textContent=n;tab.onclick=()=>choose(i+1);$('.tabs').append(tab)
 })
 enableDrag($('#grab'),0);$('#grab').onclick=e=>{if(!e.detail||performance.now()>blockClick)meet()}
 $('.guide').onclick=guide;$('.lab').onclick=lab;$('.meet').onclick=meet
 $('.close').onclick=()=>pop.close()
 pop.onclick=e=>{const b=pop.getBoundingClientRect();if(e.target===pop&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))pop.close()}
 pop.onclose=()=>{locked=false;flag=0;dirty=true}
 $('#reset').onclick=()=>{
  modal('重置演示记录？','<p class="modalText">四个玩伴都会恢复初始示例。你在这台设备上补记的相遇将被清除。</p><button class="primary" id="yes">确认重置</button>')
  $('#yes').onclick=()=>{data=seed.map(x=>[...x]);const ok=save();refresh();pop.close();say(ok?'已恢复示例记录':'已恢复示例，仅本页有效')}
 }
 choose(1)
 const obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.target===stage){seen=e.isIntersecting;dirty=true}else if(e.isIntersecting)e.target.classList.remove('pending')}),{threshold:.04})
 obs.observe(stage);$$('.reveal').forEach(el=>{if(!reduce)el.classList.add('pending');obs.observe(el)})
 window.addEventListener('resize',()=>dirty=true)
 $('#park').addEventListener('pointermove',e=>{if(reduce)return;hoverX=e.clientX/innerWidth*2-1;hoverY=e.clientY/innerHeight*2-1})
 try{webgl=studio(can);$('#fallback').hidden=true}catch{can.hidden=true}
 can.addEventListener('webglcontextlost',()=>{webgl=null;can.hidden=true;$('#fallback').hidden=false})
 requestAnimationFrame(tick)
}
let last=-100,blend=0
function tick(t){
 requestAnimationFrame(tick)
 if(!seen||document.hidden||t-last<24||((reduce||!webgl)&&!dirty))return
 last=t;dirty=false
 const unit=stage.offsetHeight/5.1
 stage.style.setProperty('--unit',unit+'px')
 const elapsed=(t-entryAt)/1000
 const entry=elapsed<.54&&!reduce?(elapsed<.34?1-(elapsed/.34)**2:Math.sin((elapsed-.34)/.2*Math.PI)*.153):0
 blend=reduce?flag:blend+(flag-blend)*.22
 if(Math.abs(flag-blend)<.004)blend=flag
 stage.style.setProperty('--offset',blend*unit*.27+'px')
 $('.s2').style.transform='translateX('+unit*drag.x+'px) scale('+Math.max(.4,1-.24*(entry+drag.y))+')'
 if(webgl){
  const scale=Math.min(1.75,Math.max(devicePixelRatio,1.25),1540/stage.offsetWidth)
  webgl.frame(Math.round(stage.offsetWidth*scale),Math.round(stage.offsetHeight*scale),reduce?.75:t*.001+.6,who,blend,drag,entry,hoverX,hoverY)
 }else{
  $('#palPic').style.transform='translate('+(drag.x-blend*.39)*unit+'px,'+(-drag.y-entry)*unit+'px) rotate('+(-drag.r)+'rad)'
  $('#fallback img').style.transform='translateX('+blend*.39*unit+'px)'
  dirty=entry>0||blend!==flag
 }
}
function choose(i,animate=false){
 if(locked)return
 who=i;selected=i;dirty=true
 if(animate)entryAt=performance.now()
 $('.theirs').textContent=friends[i][0]
 $('#palPic').src=imgUrl('dog'+i+'.webp')
 $$('.friend').forEach((x,j)=>x.setAttribute('aria-pressed',j===i-1))
 refresh()
}
function analysis(i,arr=data[i]){
 const a=arr.slice(-5),n=a.length,walk=a.filter(v=>v===0).length,back=a.filter(v=>v===2).length
 if(!n)return ['初次见面','还没有这对玩伴的记录。先留出空间，和对方主人确认意愿，再观察两只狗的反应。',1]
 if(a.at(-1)===2||back>=2)return ['留点空间', (a.at(-1)===2?'上次见面有一只狗主动退开。':'最近 '+n+' 次里，有 '+back+' 次主动退开。')+'今天先拉开距离，别急着让它们接触。',2]
 if(n<3)return ['再观察一下','目前只有 '+n+' 次记录，还看不出稳定偏好。先问问对方主人，给狗狗留出选择的空间。',1]
 if(walk/n>=.6&&!back)return ['散步搭子','最近 '+n+' 次见面，有 '+walk+' 次并肩散步。可以先问问对方主人是否愿意同行，留意两只狗当下的反应。',0]
 return ['保持各自节奏','最近 '+n+' 次中，有 '+(n-walk-back)+' 次各自玩耍、'+walk+' 次并肩散步'+(back?'、'+back+' 次主动退开':'')+'。先给它们各自活动的空间。',1]
}
function refresh(){
 const [n,,color]=friends[selected],a=data[selected],[title,text]=analysis(selected)
 $('#filePic').src=imgUrl('icon'+selected+'.webp');$('#filePic').style.background=color;$('#filePic').alt=n
 $('#duo').textContent='豆包和'+n+' · '+title;$('#summary').textContent=text
 $$('.tabs button').forEach((x,j)=>x.setAttribute('aria-pressed',selected===j+1))
 $('#count').textContent='共 '+a.length+' 次'
 $('#log').innerHTML=a.length?a.map((v,j)=>'<li><i style="--led:'+colors[v]+'"></i>第 '+(j+1)+' 次<span>'+acts[v]+' · '+(j<seed[selected].length?'示例':'补记')+'</span></li>').reverse().join(''):'<li>还没有手记，去乐园模拟一次相遇吧。</li>'
 $('#log').scrollTop=0
 const all=data.slice(1).flat(),counts=acts.map((_,i)=>all.filter(x=>x===i).length)
 const types=data.filter(x=>x.length).length
 const fav=counts.indexOf(Math.max(...counts)),multi=counts.filter(x=>x===counts[fav]).length>1
 $('#traitText').textContent='和 '+types+' 个玩伴的 '+all.length+' 次记录里，'+(multi?'没有单一行为最常见。':'「'+acts[fav]+'」最常见。')+'这只是已记录的行为倾向，换个环境或玩伴，表现也可能不同。'
 $('#stats').innerHTML=acts.map((v,i)=>'<div><b>'+v+'</b><span><i style="width:'+counts[i]*100/all.length+'%;background:'+colors[i]+'"></i></span>'+counts[i]+' 次</div>').join('')
}
let blockClick=0,pointer=null
function enableDrag(el,i){
 el.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||locked||pointer||e.button!==0)return
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,old:who};el.setPointerCapture(e.pointerId)
 })
 el.onpointermove=e=>{
  if(pointer?.id!==e.pointerId)return
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
  if(!pointer.moved&&Math.hypot(dx,dy)<7)return
  if(!pointer.moved){if(i)choose(i);entryAt=-5000;stage.classList.add('moving');pointer.moved=true
   if(i){const ghost=document.createElement('img');ghost.id='ghost';ghost.src=imgUrl('icon'+i+'.webp');document.body.append(ghost)}}
  if(i){const ghost=$('#ghost');ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px'}
  const b=stage.getBoundingClientRect(),unit=b.height/5.1
  const x=(e.clientX-b.left-b.width/2)/unit,y=(e.clientY-b.top)/unit
  drag.x=Math.min(.36,Math.max(-.6,i?x-1.68:dx/unit))
  drag.y=Math.max(-.35,Math.min(.62,i?2.55-y:-dy/unit))
  drag.r=Math.min(.2,Math.max(-.2,-dx*.001))
  pointer.inside=i?x>-3.55&&x<3.55&&y>.1&&y<4.94:dx<-.52*unit&&Math.abs(dy)<2.45*unit
  stage.classList.toggle('over',pointer.inside);dirty=true
 }
 function end(e){
  if(pointer?.id!==e.pointerId)return
  const p=pointer;pointer=null
  if(!p.moved)return
  $('#ghost')?.remove();blockClick=performance.now()+350;drag={x:0,y:0,r:0};stage.classList.remove('over','moving')
  if(e.type==='pointerup'&&p.inside){meet();return}
  choose(p.old,true)
 }
 el.onpointerup=end;el.onpointercancel=end;el.onlostpointercapture=end
}
function modal(title,body,head=''){
 $('#contents').innerHTML=head+'<h2 id="modalTitle">'+title+'</h2>'+body
 if(!pop.open)pop.showModal();pop.scrollTop=0
}
function pair(){return '<div class="pair"><img alt="" src="'+imgUrl('icon0.webp')+'"><img alt="" style="background:'+friends[who][2]+'" src="'+imgUrl('icon'+who+'.webp')+'"><span>豆包 × '+friends[who][0]+'</span></div>'}
function meet(){
 if(locked||pointer)return
 locked=true;entryAt=-5000;flag=1;dirty=true
 const box=stage.getBoundingClientRect()
 if(box.bottom<100||box.top>innerHeight)$('#park').scrollIntoView({behavior:'instant'})
 setTimeout(()=>result(false),reduce?40:705)
}
function result(signal){
 const [title,text,led]=analysis(who)
 modal('<i class="signal" style="--led:'+colors[led]+'"></i>'+title,'<p class="modalText">'+text+'</p><p class="note">'+(signal?'模拟信号触发':'模拟相遇')+' · 依据最近最多 5 次主人标注，仅供回顾，不能判断接触是否安全。</p><b class="mini">这次相遇怎么样？</b><div class="observations">'+acts.map(a=>'<button>'+a+'</button>').join('')+'</div><button class="link" id="details">查看关系档案</button>',pair())
 $('#details').onclick=records
 $$('.observations button').forEach((b,i)=>b.onclick=()=>{
  data[who].push(i);const stored=save();refresh()
  modal('记下来了！','<p class="modalText">第 '+data[who].length+' 次相遇 · '+acts[i]+'</p><p class="note">'+(stored?'已保存在本机。':'浏览器限制了存储，本次记录仅在当前页面有效。')+'下次见面会提示「'+analysis(who)[0]+'」。</p><button class="primary" id="check">查看关系档案</button><button class="link" id="again">再玩一次</button>',pair())
  $('#check').onclick=records;$('#again').onclick=()=>{pop.close();$('#park').scrollIntoView()}
 })
}
function records(){pop.close();$('#records').scrollIntoView()}
function guide(){
 modal('怎么玩？','<ol class="steps"><li><strong>挑一个玩伴</strong>豆包是你的小狗。点下方头像换玩伴，也可以直接把头像拖到草地上的豆包身边。</li><li><strong>让它们见面</strong>把右边的小狗拖向豆包，或点击「模拟相遇」，回看这对玩伴的相处习惯。</li><li><strong>补记这次相遇</strong>试试选择「主动退开」，再让同一对狗相遇，观察提醒如何变化。</li></ol><p class="note">所有角色和初始记录均为虚构，演示数据仅保存在本机。</p><button class="primary" id="play">回到乐园</button>')
 $('#play').onclick=()=>pop.close()
}
function lab(){
 modal('项圈信号模拟','<p class="modalText">拖动滑块，模拟另一枚项圈的蓝牙信号。达到演示阈值后，可以触发一次相遇。</p><div class="mini"><label for="rssi">接收信号强度　<b id="num"></b></label><input id="rssi" min="-95" max="-35" value="-82" type="range"><div class="sim" aria-live="polite"></div></div><p class="note">演示阈值为 −65 dBm，仅用于展示。信号强度无法直接换算成准确距离。当前未调用 TiDB Link。</p><button class="primary" id="fire">模拟相遇</button>',pair())
 const r=$('#rssi'),f=$('#fire')
 r.oninput=()=>{const weak=Number(r.value)<-65;$('#num').textContent=r.value+' dBm';$('.sim').textContent=weak?'信号较弱，向右拖动试试':'发现'+friends[who][0]+'的模拟项圈';f.disabled=weak;f.style.opacity=weak?.42:1};r.oninput()
 f.onclick=()=>result(true)
}
setup()

import {initDiary} from './diary'
initDiary()
const pet=$('#pet'),portrait=$('#pet canvas')
let petted=-1000
pet.onclick=()=>{
 petted=performance.now()
 pet.classList.remove('happy')
 void pet.offsetWidth
 pet.classList.add('happy')
}
if(!reduce){
 let face,x=0,y=0,tx=0,ty=0,prev=0,visible=false
 function pose(t){
  if(!visible)return
  requestAnimationFrame(pose)
  if(t-prev<32)return
  prev=t
  x+=(tx-x)*.14;y+=(ty-y)*.14
  const age=(t-petted)/720
  face.portrait(t/1000,x,y,age<1?Math.sin(Math.PI*age):0)
 }

 $('#diary').addEventListener('pointermove',e=>{
  const r=pet.getBoundingClientRect()
  tx=Math.tanh((e.clientX-r.left-r.width/2)/240)
  ty=Math.tanh((e.clientY-r.top-r.height/2)/220)
 })
 function fallback(){
  visible=false;portrait.hidden=true;$('#pet img').hidden=false
  observer.disconnect()
 }
 const observer=new IntersectionObserver(([entry])=>{
  if(visible===entry.isIntersecting)return
  visible=entry.isIntersecting
  if(!visible)return
  try{
   face??=studio(portrait,true)
   portrait.hidden=false;$('#pet img').hidden=true
   requestAnimationFrame(pose)
  }catch{fallback()}
 })
 portrait.addEventListener('webglcontextlost',fallback)
 observer.observe(pet)
}
