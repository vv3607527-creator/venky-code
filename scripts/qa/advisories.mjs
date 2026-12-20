import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
for (const cwd of ['.','mobile','website','relay']) {
  const lock=JSON.parse(readFileSync(cwd+'/package-lock.json')).packages
  const audit=JSON.parse(spawnSync('npm',['audit','--json'],{cwd,encoding:'utf8'}).stdout)
  if(!audit.metadata) throw Error('Registry unavailable')
  console.log('SUMMARY',cwd,JSON.stringify(audit.metadata.vulnerabilities))
  for (const [name,v] of Object.entries(audit.vulnerabilities)) {
    const list=JSON.parse(spawnSync('npm',['ls','--all','--json','--package-lock-only',name],{cwd,encoding:'utf8',maxBuffer:8e6}).stdout)
    let paths=[]
    function visit(d,p=[]) {for (const [key,val] of Object.entries(d.dependencies||{})) {
      const next=p.concat(key)
      if(key===name)paths.push(next.join('>'))
      visit(val,next)
    }}
    visit(list)
    console.log('ENTRY',cwd,name,v.severity,[...new Set(v.nodes.map(n=>lock[n]?.version))].join(','),paths.sort((a,b)=>a.length-b.length)[0],JSON.stringify(v.via.map(x=>typeof x==='string'?x:[x.url.split('/').pop(),x.range,x.title])),JSON.stringify(v.fixAvailable))
  }
}

// Preview a narrow Astro fix, never change the checked out lockfile.
import {copyFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const tmp=mkdtempSync(join(tmpdir(),'site-preview-'))
for(const f of ['package.json','package-lock.json'])copyFileSync('website/'+f,join(tmp,f))
const read=()=>JSON.parse(readFileSync(join(tmp,'package-lock.json'))).packages
const before=read()
const r=spawnSync('npm',['install','--package-lock-only','--ignore-scripts','--no-audit','--no-fund','astro@7.4.7'],{cwd:tmp})
if(!r.status){
  const after=read()
  for(const [k,v] of Object.entries(after))if(k&&v.version!==before[k]?.version)console.log('SITE',k,before[k]?.version,v.version)
  const report=JSON.parse(spawnSync('npm',['audit','--json'],{cwd:tmp,encoding:'utf8'}).stdout)
  console.log('SITE TOTAL',report.metadata.vulnerabilities)
}else console.log('Astro 7.4.7 preview unavailable')
for(const name of ['@kilocode/cli','@moonshot-ai/kimi-code','@oh-my-pi/pi-coding-agent','bun','@earendil-works/pi-coding-agent']){
  const v=spawnSync('npm',['view',name,'version'],{encoding:'utf8'})
  if(v.status===0) console.log('CLI',name,v.stdout.trim())
}
