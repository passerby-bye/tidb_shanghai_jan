const fs=require('fs')
require('esbuild').buildSync({entryPoints:['app.js'],target:'es2020',bundle:true,minify:true,format:'iife',outfile:'dist/main.js',legalComments:'inline'})
const read=f=>fs.readFileSync('dist/'+f,'utf8')
let full=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>').replace('<script src="main.js"></script>',()=>'<script>'+read('main.js')+'</script>')
full=full.replace('<link rel="stylesheet" href="diary.css">',()=>'<style>'+read('diary.css')+'</style>');const payload={}
for(let file of fs.readdirSync('dist')){
 if(!/woff2|webp/.test(file))continue
 let url='data:'+(file.endsWith('webp')?'image/webp':'font/woff2')+';base64,'+fs.readFileSync('dist/'+file).toString('base64')
 if(file.endsWith('woff2'))full=full.replaceAll(file,url);else {payload[file]=url;full=full.replaceAll('src="'+file+'"','src="'+url+'"').replaceAll('href="'+file+'"','href="'+url+'"')}
}
full=full.replace('<script>',()=>'<script>window.pawAssets='+JSON.stringify(payload)+';</script><script>')
fs.writeFileSync('index.html',full+'\n<!--\n'+read('licenses.txt').replaceAll('--','–')+'\n-->')

