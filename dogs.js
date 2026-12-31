import * as T from 'three'
const cream=0xfff7e6, milk=0xfffdf4, dark=0x261b27
const palette=[
 [cream,0x653724,cream,0xff4e31],
 [0xf79029,0xf58c27,cream,0x3371ff],
 [0x383342,0x352f3c,0xf8b670,0x72ebba],
 [milk,milk,milk,0xf95392],
 [0xb96836,0x773a2c,0xfac484,0xffbd21]
]
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
function puppy(id){
 const [fur,ear,snout,band]=palette[id], root=new T.Group()
 const point=id===1||id===2,fluff=id===3||id===4, ears=[],eyes=[],occluders=[]
 function ball(parent,c,x,y,z,w,h,d,rz=0,rx=0,ry=0,taper=0,gloss=0){
  const n=w+h+d>1?36:20
  const geo=new T.SphereGeometry(1,n,n*2/3|0)
  if(taper){
   const p=geo.attributes.position
   for(let i=0;i<p.count;i++){const s=1-taper*p.getY(i);p.setXYZ(i,p.getX(i)*s,p.getY(i),p.getZ(i)*s)}
   geo.computeVertexNormals()
  }
  const m=new T.Mesh(geo,new T.MeshPhongMaterial({color:c,shininess:gloss?42:10,specular:gloss?0x777777:0x171412,vertexColors:true}))
  m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.scale.set(w,h,d);parent.add(m)
  if((w*h*d)>.0028)occluders.push(m)
  return m
 }
 function pipe(parent,color,points,size,radial=10){
  const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  const mesh=new T.Mesh(new T.TubeGeometry(curve,28,size,radial,false),new T.MeshPhongMaterial({color,shininess:10,specular:0x181412}))
  parent.add(mesh);return mesh
 }
 const tail=group(root,0,.92,-.53)
 pipe(tail,fur,[[0,0,0],[0,.03,-.29],[0,.22,-.62],[0,.56,-.8],[0,.71,-.75]],.145)
 ball(tail,snout,0,.75,-.75,.154,.21,.152,0,.34)
 if(point)ball(tail,fur,0,.67,-.64,.2,.27,.26)
 ball(root,fur,0,.98,-.08,.69,.85,.75,0,0,0,.17)
 ball(root,snout,0,.93,.375,.51,.59,.36)
 for(const s of [-1,1]){
  ball(root,fur,s*.49,.52,-.29,.37,.46,.5,s*.08)
  ball(root,snout,s*.62,.22,-.105,.29,.216,.4)
  ball(root,fur,s*.335,.635,.455,.238,.524,.263,s*.086,-.09)
  ball(root,snout,s*.355,.24,.583,.28,.236,.345)
 }
 ball(root,band,0,1.416,0,.739,.27,.75)
 ball(root,0x282433,0,1.36,.741,.24,.237,.095)
 ball(root,0xcaff54,0,1.33,.836,.086,.065,.019)
 for(let s=-1;s<=1;s++)ball(root,0xcaff54,s*.08,1.419-Math.abs(s)*.03,.829,.03,.04,.019,s*-.36)
 const head=group(root,0,2.32,.09)
 ball(head,fur,0,.008,0,1.102,.921,.952,0,0,0,.074)
 if(id===0){
  ball(head,ear,-.59,.205,.645,.442,.544,.197,-.36,-.24,-.59)
  ball(root,ear,-.602,1.025,-.345,.12,.305,.362,.17,0,.36)
 }
 if(fluff){
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6
   ball(head,fur,.79*Math.cos(a),.679*Math.sin(a),.06,.369,.367,.65)
  }
  for(let j=-1;j<=1;j++)ball(head,fur,j*.35,.701-.091*Math.abs(j),.406,.307,.318,.32)
 }
 for(const s of [-1,1]){
  const e=group(head,s*.73,.51,0);ears.push(e)
  if(point){
   ball(e,ear,s*.04,.24,0,.34,.604,.32,-s*.34,0,0,.46)
   ball(e,id===1?0xffad90:0xd78579,s*.065,.286,.123,.232,.387,.23,-s*.34,0,0,.37)
  }else{
   ball(e,ear,s*.35,-.368,.024,.371,.716,.48,s*.254,-.1,0,.23)
   if(id===4)for(let j=0;j<3;j++)ball(e,ear,s*.42,-.76+j*.16,.155,.316,.3,.36)
  }
  if(point){
   ball(head,snout,s*.561,-.324,.454,.479,.338,.38,s*.34,0,-s*.37)
   ball(head,snout,s*.509,.37,.736,.137,.075,.066,-s*.33,-.3,s*.46)
  }
  const eye=group(head,s*.489,.065,id===0&&s<0?.877:.842);eyes.push(eye)
  ball(eye,dark,0,0,0,.126,.151,.091,0,0,s*.42,0,1)
  ball(eye,0xffffff,-.025,.054,.079,.033,.034,.023)
  ball(head,0xff947b,s*.72,-.15,point?.82:.701,.128,.058,.039,s*.09,0,s*.47)
 }
 ball(head,snout,0,-.36,.701,.551,.416,.383)
 ball(head,0x431e23,0,-.404,1.055,.231,.202,.066)
 ball(head,0xff6270,0,-.555,1.109,.142,.188,.081,0,-.21)
 pipe(head,0xe8455a,[[0,-.574,1.193],[0,-.53,1.191],[0,-.48,1.182]],.009)
 for(let s of [-1,1]){
  ball(head,snout,s*.199,-.269,.973,.289,.212,.216,s*.113)
 }
 ball(head,0x241b21,0,-.132,1.167,.205,.135,.124,0,0,0,-.21,1)
 ball(head,0x84757a,-.04,-.071,1.272,.052,.018,.01,-.08)
 // Bake soft contact shadows into the vertex colours of the curved parts.
 root.updateMatrixWorld(true)
 const v=new T.Vector3(),normal=new T.Vector3(),q=new T.Vector3()
 const shapes=occluders.map(o=>({o,c:o.getWorldPosition(new T.Vector3()),r:Math.cbrt(o.scale.x*o.scale.y*o.scale.z)*.94}))
 root.traverse(m=>{
  if(!m.material?.vertexColors)return
  const {position:p,normal:n}=m.geometry.attributes,a=new Float32Array(p.count*3)
  const mat=new T.Matrix3().getNormalMatrix(m.matrixWorld)
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)
   normal.fromBufferAttribute(n,i).applyNormalMatrix(mat)
   let occ=0
   for(const {o,c,r} of shapes){
    if(m===o)continue
    q.subVectors(c,v);const ds=q.lengthSq(),dot=q.dot(normal)+r*.29
    if(dot<=0||ds>r*r*10)continue
    occ+=Math.min(.86,r*r/(ds+.02))*Math.min(1,dot/Math.sqrt(ds+.001))
   }
   const b=Math.max(.28,Math.exp(-.48*occ))*(.69+.31*Math.min(1,Math.max(0,v.y)*3))
   a.set([b,Math.pow(b,1.16),Math.pow(b,1.27)],3*i)
  }
  m.geometry.setAttribute('color',new T.BufferAttribute(a,3))
 })
 return {root,head,eyes,tail,ears}
}
export function studio(canvas,single=false){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:false})
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,100)
 scene.add(new T.HemisphereLight(0xfffaff,0xffdfcc,1.83))
 for(const [x,y,z,c,b] of [[-4,7,4,0xfff3dc,2.04],[3,4,-4,0xfffaff,2],[4,1,2,0xcce4ff,.53]]){
  const l=new T.DirectionalLight(c,b);l.position.set(x,y,z);scene.add(l)
 }
 const dogs=single?[puppy(0)]:palette.map((_,i)=>puppy(i))
 function view(w,h,size,y){
  if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
  cam.top=size/2;cam.bottom=-size/2;cam.left=-w/h*size/2;cam.right=-cam.left
  cam.position.set(0,y+2.6,16);cam.lookAt(0,y,0);cam.updateProjectionMatrix()
 }
 function solo(i,icon=false){
  const dog=dogs[i],g=dog.root
  view(icon?280:760,icon?280:860,icon?3.02:4.1,icon?2.23:1.82)
  scene.add(g);g.rotation.y=icon?-.29:i===0?.75:-.72
  dog.head.rotation.z=icon?.12:i===0?-.09:.092
  renderer.render(scene,cam);scene.remove(g)
  return canvas.toDataURL('image/webp',.945)
 }
 function frame(w,h,t,index,meet,drag,entry,px,py){
  view(w,h,5.1,1.94)
  for(const [i,s] of [[0,-1],[index,1]]){
   const {root:g,head,tail,eyes,ears}=dogs[i]
   const f=t*2+i*7.19
   const jump= s===1?entry:0
   scene.add(g)
   const distance=1.68-.27*meet
   g.position.set(s*distance+(s===1?drag.x:0),jump+(s===1?drag.y:0)+meet*.052,0)
   const scale=(i===3?.91:i===2?1.026:i===4?.965:1)
   g.scale.setScalar(scale)
   g.rotation.y=-s*(.72+.21*meet)+px*.07
   g.rotation.z=s*.034*meet+(s===1?drag.r:0)
   head.rotation.y=.047*Math.sin(f)+px*.10-s*meet*.10
   head.rotation.x=-.02+Math.cos(f)*.041+py*.09+.098*meet
   head.rotation.z=s*.093+.047*Math.sin(f*.75)
   head.position.y=2.32+Math.sin(f*1.9)*.022
   tail.rotation.x=Math.sin(f*3.4)*.16
   tail.rotation.y=Math.cos(f*5)*(.43+.32*meet)
   for(const [j,e] of ears.entries())e.rotation.z=Math.sin(f*2.2+j)*.048+(j-.5)*jump*.4
   for(const eye of eyes)eye.scale.y=1-.94*Math.pow(Math.max(0,Math.cos(f*.87)),120)
  }
  renderer.render(scene,cam)
  scene.remove(dogs[0].root,dogs[index].root)
 }
 function portrait(t,x,y,joy){
  const {root,head,tail,ears,eyes}=dogs[0]
  view(360,360,3.96,1.86)
  if(!root.parent)scene.add(root)
  root.rotation.y=.42+.16*x
  root.position.y=.28*joy
  head.rotation.set(.2*y-.045+.035*Math.cos(4*t)-.18*joy,.39*x-.23,.08*Math.sin(2*t)-.12*x+.22*joy)
  head.position.y=2.32+.032*Math.sin(4*t)
  tail.rotation.y=.74*Math.sin(10*t)+.38
  for(const [i,ear] of ears.entries())ear.rotation.z=(1-2*i)*(.05*Math.cos(t*4)+joy*.65)
  for(const eye of eyes)eye.scale.y=1-.93*Math.max(joy**4,Math.max(0,Math.cos(1.9*t))**90)
  renderer.render(scene,cam)
 }
 return {solo,frame,portrait}
}
