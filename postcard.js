export async function postcard(text,summary,sample){
 const cvs=document.createElement('canvas'),ctx=cvs.getContext('2d')
 const ink='#18222a'
 const logo=document.querySelector('.dogBy img')
 await Promise.all([logo.decode(),document.fonts.ready])
 function typeset(size,bold=700,color=ink){
  ctx.fillStyle=color;ctx.font=bold+' '+size+'px "Microsoft YaHei","PingFang SC",sans-serif'
 }
 typeset(39,500)
 const lines=[]
 for(const paragraph of text.split('\n')){
  let line=''
  for(const c of paragraph.match(/[0-9]+(?:[.:][0-9]+)*(?: (?:公里|米|分钟|分|秒|段|次))?|./gu)||[]){
   if(ctx.measureText(line+c).width>798&&!'。！？，；、）…'.includes(c)){lines.push(line);line=''}
   line+=c
  }
  lines.push(line)
 }
 if(lines.length>78)throw Error('日记太长，请精简至 78 行以内再保存图片。')
 cvs.width=1080;cvs.height=Math.max(1120,685+lines.reduce((n,x)=>n+(x?65:27),0))
 const H=cvs.height
 function card(x,y,w,h,r,c,stroke=true){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=c;ctx.fill()
  if(stroke){ctx.strokeStyle=ink;ctx.lineWidth=6;ctx.stroke()}
 }
 card(0,0,1080,H,0,'#b5e4ff',false)
 for(let i=0;i<3;i++)card(60+i*95,113-i%2*55,182,132,66,'#fffbed',false)
 ctx.fillStyle='#b4e76c';ctx.beginPath();ctx.moveTo(0,H-180);ctx.quadraticCurveTo(680,H-420,1080,H-170);ctx.lineTo(1080,H);ctx.lineTo(0,H);ctx.fill()
 card(65,213,953,H-333,63,ink)
 card(60,201,953,H-333,63,'#fffcf1')
 card(108,105,225,225,113,'#ffdc39')
 ctx.drawImage(logo,118,115,205,205)
 typeset(68,900);ctx.fillText('豆包的一天',371,299)
 ctx.font='700 63px bubble,Arial';ctx.fillText('PawPal',750,124)
 card(114,377,837,88,43,'#ffde45')
 typeset(35);ctx.fillText(summary,143,435,781)
 typeset(39,500)
 let y=542
 for(const l of lines){if(l)ctx.fillText(l,125,y);y+=l?65:27}
 typeset(30,700);ctx.fillText(sample?'爪友记   /   模拟数据':'爪友记   /   运动手记',76,H-54)
 for(let j=0;j<3;j++){
  const x=860+j*72,y=H-64-(j%2)*14
  for(let i=0;i<6;i++){const a=i*Math.PI/3;card(x+17*Math.cos(a)-11,y+17*Math.sin(a)-11,22,22,11,'#fff',false)}
  card(x-11,y-11,22,22,11,'#ffb715',false)
 }
 return cvs.toDataURL('image/png')
}

