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

// Probe only same-major updates inside the disposable runner. Never apply them here.
for(const [cwd,names] of [['mobile',['glob','@typescript-eslint/parser','@typescript-eslint/eslint-plugin']],['website',['astro','svgo']]]) {
  const read=()=>JSON.parse(readFileSync(cwd+'/package-lock.json')).packages
  const before=read()
  const proc=spawnSync('npm',['update','--package-lock-only','--ignore-scripts','--no-audit','--no-fund',...names],{cwd,encoding:'utf8'})
  if(proc.status)throw Error('Cannot preview '+cwd)
  const after=read()
  if(cwd==='mobile') {
    for(const k of new Set([...Object.keys(before),...Object.keys(after)])){
      if(JSON.stringify(before[k])!==JSON.stringify(after[k]))console.log('LOCKMETA',JSON.stringify([k,after[k]??null]))
    }
  }
  for(const k of Object.keys(after)){
    const o=before[k]?.version, n=after[k]?.version
    if(o&&o!==n)console.log('DELTA',cwd,k,o,n)
  }
  const {metadata}=JSON.parse(spawnSync('npm',['audit','--json'],{cwd,encoding:'utf8'}).stdout)
  console.log('PREVIEW',cwd,metadata.vulnerabilities.total)
}
