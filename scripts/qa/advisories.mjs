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
