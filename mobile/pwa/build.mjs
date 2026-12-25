import {build} from 'vite'
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
const root=fileURLToPath(new URL('.',import.meta.url))
await build({root,base:'/connect/',configFile:false,build:{target:'safari16',outDir:'dist'}})
process.chdir(root+'dist')
const src='../../assets/images/icon.png'
const hasCmd=(cmd)=>{try{execFileSync('which',[cmd],{stdio:'ignore'});return true}catch{return false}}
const useSips=process.platform==='darwin'
const useConvert=!useSips&&hasCmd('convert')
const resizeIcon=(size,name)=>{
  if(useSips) execFileSync('sips',['-z',String(size),String(size),src,'--out',name])
  else if(useConvert) execFileSync('convert',[src,'-resize',size+'x'+size+'!',name])
  else execFileSync('python3',['-c','import sys; from PIL import Image; s=int(sys.argv[2]); Image.open(sys.argv[1]).convert("RGBA").resize((s,s),Image.Resampling.LANCZOS).save(sys.argv[3])',src,String(size),name])
}
for(const size of [180,192,512]){
  resizeIcon(size,size===180?'apple.png':'icon-'+size+'.png')
}
// Maskable icons keep artwork inside the central 80% safe circle; scale to ~72% (368px) on #151615.
const maskable='icon-512-maskable.png'
if(useSips){
  execFileSync('sips',['-z','368','368',src,'--out',maskable])
  execFileSync('sips',['--padToHeightWidth','512','512','--padColor','151615',maskable,'--out',maskable])
}else if(useConvert){
  execFileSync('convert',[src,'-resize','368x368','-gravity','center','-background','#151615','-extent','512x512',maskable])
}else{
  execFileSync('python3',['-c','import sys; from PIL import Image; bg=Image.new("RGBA",(512,512),"#151615"); fg=Image.open(sys.argv[1]).convert("RGBA").resize((368,368),Image.Resampling.LANCZOS); bg.paste(fg,(72,72),fg); bg.save(sys.argv[2])',src,maskable])
}
const files=readdirSync('.',{recursive:true})
  .filter(f=>statSync(f).isFile())
  .map(f=>f.split('\\').join('/'))
  .sort()
const hash=createHash('sha256')
for(const f of files)hash.update(f).update(readFileSync(f))
const worker=readFileSync('../worker.js','utf8')
writeFileSync('sw.js','const CACHE="venky-connect-'+hash.update(worker).digest('hex').slice(0,20)+'", ASSETS='+JSON.stringify(files.map(f=>f==='index.html'?'/connect/':'/connect/'+f))+';\n'+worker)
