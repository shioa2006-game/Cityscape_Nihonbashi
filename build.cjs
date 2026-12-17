const fs=require('node:fs')
const esbuild=require('esbuild')
const result=esbuild.buildSync({
 entryPoints:['src/app.js'],bundle:true,write:false,minify:true,format:'iife',target:'es2021',charset:'utf8',legalComments:'inline',
 loader:{'.jpg':'dataurl','.png':'dataurl','.hdr':'binary'}
})
const view=fs.readFileSync('src/index.html','utf8').replace('<!--STYLE-->',()=>'<style>'+fs.readFileSync('src/view.css','utf8')+'</style>')
const credit=fs.readFileSync('node_modules/three/LICENSE','utf8')
fs.writeFileSync('index.html',view.replace('<!--SCRIPT-->',()=>'<!--\n'+credit+'\n--><script>'+result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>'))
console.log('index.html',Math.round(fs.statSync('index.html').size/1e6*10)/10,'MB')
