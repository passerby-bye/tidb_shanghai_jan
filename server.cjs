const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {DatabaseSync}=require('node:sqlite')
const {parseCSV,clusters,labels}=require('./activity.js')
const {randomUUID}=require('node:crypto')
const env=process.env,port=Number(env.PORT||8799),host='127.0.0.1:'+port
const db=new DatabaseSync(env.PAW_DB||path.join(__dirname,'pawpal.sqlite'))
db.exec(`CREATE TABLE IF NOT EXISTS owners(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, dog TEXT, collar TEXT UNIQUE, enabled INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS records(id INTEGER PRIMARY KEY, owner INTEGER REFERENCES owners, created TEXT DEFAULT CURRENT_TIMESTAMP, source TEXT, summary TEXT, reply TEXT, session TEXT, request TEXT UNIQUE);`)
const all=(sql,...args)=>db.prepare(sql).all(...args)
const run=(sql,...args)=>db.prepare(sql).run(...args)
function check(ok,message){if(!ok)throw Object.assign(Error(message),{public:true})}
const key=id=>env['TIDB_LINK_USER_KEY_'+id]
const configured=id=>!!(key(id)&&env.TIDB_LINK_BASE_URL&&env.TIDB_LINK_TEMPLATE_ID)
async function link(owner,row){
 check(configured(owner),'缺少 Link 地址、模板或该用户的密钥')
 const base=new URL(env.TIDB_LINK_BASE_URL)
 check(base.protocol==='https:','Link 地址必须使用 HTTPS')
 const signal=AbortSignal.timeout(90000)
 async function call(route,body,id){
  const headers={Authorization:'Bearer '+key(owner),Accept:body?'application/json':'text/event-stream'}
  if(id)headers['Idempotency-Key']=id
  if(body)headers['Content-Type']='application/json'
  const res=await fetch(new URL('/api/v1/user/'+route,base),{signal,redirect:'error',method:body?'POST':'GET',headers,body:JSON.stringify(body)})
  check(res.ok,'TiDB Link 请求失败 · HTTP '+res.status)
  return body?res.json():res.body.pipeThrough(new TextDecoderStream())
 }
 const {agent}=await call('agents',{agentTemplateId:env.TIDB_LINK_TEMPLATE_ID},'paw-'+row.request)
 const {session}=await call('sessions',{agentId:agent.agentId,model:env.TIDB_LINK_MODEL},'day-'+row.request)
 run('UPDATE records SET session=? WHERE id=?',session.sessionId,row.id)
 const route='sessions/'+encodeURIComponent(session.sessionId)+'/events'
 const stream=await call(route+'?stream=true')
 await call(route,{type:'InputMessageEvent',clientEventId:row.request,data:{content:[{type:'text',text:'请用小狗第一人称写一篇不超过120字的中文活动日记。仅依据以下规则推测摘要，不编造地点、情绪或健康结论。注明来源。'+row.source+' '+row.summary}]}})
 let buffer='',reply=''
 for await(const chunk of stream){
  buffer=(buffer+chunk).replaceAll('\r\n','\n')
  while(buffer.includes('\n\n')){
   const end=buffer.indexOf('\n\n'),frame=buffer.slice(0,end)
   buffer=buffer.slice(end+2)
   const raw=frame.split('\n').filter(s=>s.startsWith('data:')).map(s=>s.slice(5)).join('\n')
   if(!raw)continue
   const event=JSON.parse(raw),data=event.data
   if(event.sessionId!==session.sessionId)continue
   if(data?.event==='assistant_message'||event.type==='agent.session.turn.output_text.snapshot')reply=data.payload.text
   if(data?.event==='turn_finished'){
    check(data.payload.status==='succeeded'&&reply,'Link 未返回有效日记')
    return reply
   }
  }
 }
 check(false,'Link 事件流已中断')
}
const busy=new Set()
async function api(route,b){
 if(route==='/api/users'){
  if(b.name!==undefined){
   const fields=[b.name,b.dog,b.collar]
   check(fields.every(x=>typeof x==='string'&&x.trim()&&x.length<=40),'请完整填写主人、宠物和项圈编号')
   check(!all('SELECT id FROM owners WHERE collar=? AND id<>?',b.collar.trim(),b.id||0).length,'该编号已绑定其他主人')
   if(b.id)run('UPDATE owners SET name=?,dog=?,collar=?,enabled=? WHERE id=?',...fields.map(x=>x.trim()),Number(!!b.enabled),b.id)
   else run('INSERT INTO owners(name,dog,collar) VALUES(?,?,?)',...fields.map(x=>x.trim()))
  }
  return all('SELECT * FROM owners ORDER BY id DESC').map(o=>({...o,configured:configured(o.id)}))
 }
 const [user]=all('SELECT * FROM owners WHERE id=?',b.id)
 check(user,'请先选择主人')
 if(route==='/api/records')return all('SELECT * FROM records WHERE owner=? ORDER BY id DESC LIMIT 30',user.id)
 check(user.enabled,'该用户已停用')
 if(route==='/api/import'){
  check(['合成回放','CSV 导入','USB 串口'].includes(b.source)&&typeof b.csv==='string','数据格式错误')
  let events
  try{events=clusters(parseCSV(b.csv))}catch(e){check(false,e.message)}
  const summary=labels.map((label,i)=>{
   const a=events.filter(e=>e.kind===i)
   return a.length?label+' '+a.length+' 段，共 '+Math.round(a.reduce((s,e)=>s+e.seconds,0))+' 秒':''
  }).filter(Boolean).join(' · ')
  return {id:run('INSERT INTO records(owner,source,summary,request) VALUES(?,?,?,?)',user.id,b.source,summary,randomUUID()).lastInsertRowid}
 }
 check(route==='/api/diary','未知接口')
 const [row]=all('SELECT * FROM records WHERE owner=? AND id=?',user.id,b.record)
 check(row&&!row.reply&&!busy.has(row.id),'记录不存在、已完成或正在生成')
 busy.add(row.id)
 try{
  const reply=await link(user.id,row)
  run('UPDATE records SET reply=? WHERE id=?',reply,row.id)
  return {reply}
 }finally{busy.delete(row.id)}
}
const assets={'/':'dist/index.html','/admin':'admin.html','/admin.js':'admin.js','/activity.js':'activity.js'}
const mime={html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp',woff2:'font/woff2'}
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('X-Content-Type-Options','nosniff')
 try{
  check(req.headers.host===host,'请使用本机地址')
  if(req.method==='GET'){
   const file=Object.hasOwn(assets,req.url)?assets[req.url]:/^\/[\w-]+\.(js|css|webp|woff2)$/.test(req.url)?'dist'+req.url:null
   if(!file||!fs.existsSync(path.join(__dirname,file))){res.writeHead(404);return res.end()}
   res.setHeader('Content-Type',mime[file.split('.').at(-1)])
   if(req.url==='/')return res.end(fs.readFileSync(path.join(__dirname,file),'utf8').replace('<div id="dayBottom">','<div id="dayBottom"><a href="/admin">用户管理</a>'))
   return fs.createReadStream(path.join(__dirname,file)).pipe(res)
  }
  check(req.method==='POST'&&req.headers.origin==='http://'+host&&req.headers['content-type']==='application/json','仅允许本机管理台访问')
  let raw=''
  req.setEncoding('utf8')
  for await(const part of req){raw+=part;check(raw.length<36*1024*1024,'数据过大')}
  res.setHeader('Content-Type','application/json')
  res.end(JSON.stringify(await api(req.url,JSON.parse(raw))))
 }catch(e){
  res.writeHead(e.public?400:500,{'Content-Type':'application/json'})
  res.end(JSON.stringify({error:e.public?e.message:'请求失败，请检查数据和 Link 服务连接'}))
 }
}).listen(port,'127.0.0.1',()=>console.log('PawPal http://'+host+'/admin'))
