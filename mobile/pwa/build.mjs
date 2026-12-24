import {build} from 'vite'
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
const root=fileURLToPath(new URL('.',import.meta.url))
await build({root,base:'/connect/',configFile:false,build:{target:'safari16',outDir:'dist'}})
process.chdir(root+'dist')
for(const size of [180,192,512]){
  const name=size===180?'apple.png':'icon-'+size+'.png'
  const src='../../assets/images/icon.png'
  if(process.platform==='darwin') execFileSync('sips',['-z',String(size),String(size),src,'--out',name])
  else execFileSync('convert',[src,'-resize',size+'x'+size+'!',name])
}
const files=readdirSync('.',{recursive:true})
  .filter(f=>statSync(f).isFile())
  .map(f=>f.split('\\').join('/'))
  .sort()
const hash=createHash('sha256')
for(const f of files)hash.update(f).update(readFileSync(f))
const worker=readFileSync('../worker.js','utf8')
writeFileSync('sw.js','const CACHE="venky-connect-'+hash.update(worker).digest('hex').slice(0,20)+'", ASSETS='+JSON.stringify(files.map(f=>f==='index.html'?'/connect/':'/connect/'+f))+';\n'+worker)
