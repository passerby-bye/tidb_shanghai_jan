import {sampleCSV,header} from './activity.js'
const $=s=>document.querySelector(s),form=$('form'),dlg=$('dialog')
let users=[],current,editing
async function api(path,data={}){
 const res=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const out=await res.json()
 if(!res.ok)throw Error(out.error)
 return out
}
function add(parent,tag,text){
 const el=document.createElement(tag)
 el.textContent=text;parent.append(el);return el
}
async function task(fn){
 $('main').inert=true
 $('#msg').textContent='处理中…'
 try{await fn();$('#msg').textContent=''}catch(e){$('#msg').textContent=e.message}
 finally{$('main').inert=false}
}
async function select(user){
 current=user
 $('#owners').replaceChildren()
 for(const u of users){
  const btn=add($('#owners'),'button',u.name+' · '+u.dog)
  add(btn,'small','#'+u.id+'　'+u.collar+(u.enabled?'':' · 已停用'))
  if(u===user)btn.className='selected'
  btn.onclick=()=>task(()=>select(u))
 }
 if(!user)return
 $('#empty').hidden=true;$('#panel').hidden=false
 $('#who').textContent=user.dog+' 的档案 · '+user.name
 $('#device').textContent='项圈 '+user.collar
 $('#inputs').hidden=!user.enabled
 $('#hint').textContent=!user.enabled?'用户已停用':user.configured?'已配置，生成时将发送来源和运动摘要。':'未接通 · 请在服务端配置 Link 和 TIDB_LINK_USER_KEY_'+user.id
 $('#history').replaceChildren()
 const rows=await api('records',{id:user.id})
 if(!rows.length)add($('#history'),'p','暂无记录，选择上方一种方式开始。')
 for(const r of rows){
  const card=add($('#history'),'article','')
  add(card,'strong',r.source+' · '+new Date(r.created.replace(' ','T')+'Z').toLocaleString())
  add(card,'p',r.summary)
  if(r.reply)add(card,'p',r.reply)
  else{
   const btn=add(card,'button','用 TiDB Link 生成日记')
   btn.disabled=!user.enabled||!user.configured
   btn.onclick=()=>task(async()=>{
    await api('diary',{id:user.id,record:r.id})
    await select(user)
   })
  }
  if(r.session)add(card,'small','Session · '+r.session)
 }
}
function open(u){
 editing=u
 for(const k of ['name','dog','collar'])form.elements[k].value=u?.[k]||''
 $('#toggle').hidden=!u;form.elements.enabled.checked=!!u?.enabled
 $('form p').textContent='';dlg.showModal()
}
$('#add').onclick=()=>open()
$('#edit').onclick=()=>open(current)
$('#cancel').onclick=()=>dlg.close()
form.onsubmit=async e=>{
 e.preventDefault()
 try{
  users=await api('users',{...Object.fromEntries(new FormData(form)),id:editing?.id})
  dlg.close()
  task(()=>select(editing?users.find(u=>u.id===editing.id):users[0]))
 }catch(err){$('form p').textContent=err.message}
}
async function save(source,csv){
 await api('import',{id:current.id,source,csv})
 await select(current)
}
$('#sample').onclick=()=>task(()=>save('合成回放',sampleCSV()))
$('#upload').onclick=()=>$('#file').click()
$('#file').onchange=()=>task(async()=>{
 const file=$('#file').files[0]
 $('#file').value=''
 if(!file)return
 if(file.size>32*1024*1024)throw Error('最多支持 32 MB')
 await save('CSV 导入',await file.text())
})
$('#serial').onclick=()=>task(async()=>{
 if(!navigator.serial)throw Error('请使用支持 Web Serial 的桌面 Chrome 或 Edge')
 const port=await navigator.serial.requestPort()
 await port.open({baudRate:115200})
 const reader=port.readable.getReader(),decoder=new TextDecoder()
 const timeout=setTimeout(()=>reader.cancel(),10000)
 $('#msg').textContent='正在采集 10 秒，请保持连接…'
 let raw=''
 try{
  while(true){
   const {value,done}=await reader.read()
   if(done)break
   raw+=decoder.decode(value,{stream:true})
  }
 }finally{clearTimeout(timeout);reader.releaseLock();await port.close()}
 const lines=raw.split(/\r?\n/).slice(1,-1).filter(s=>s&&s!==header)
 await save('USB 串口',[header,...lines].join('\n'))
})
task(async()=>{users=await api('users');await select(users[0])})
