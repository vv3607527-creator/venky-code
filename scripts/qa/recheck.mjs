// Use only test file locations from a prior branch run. No log contents are executed.
import fs from 'node:fs';
const { GH_TOKEN, GITHUB_REPOSITORY, GITHUB_REF_NAME, PREVIOUS, ENGINE, SHARD } = process.env;
if (!/^\d+$/.test(PREVIOUS)) throw Error('Supply a numeric previous Actions run ID');
async function api(route, raw=false) {
  const response = await fetch('https://api.github.com/repos/'+GITHUB_REPOSITORY+'/actions/'+route, {
    headers: { Authorization: 'Bearer '+GH_TOKEN },
    signal: AbortSignal.timeout(60000)
  });
  if (!response.ok) throw Error('Evidence unavailable, HTTP '+response.status);
  return raw ? response.text() : response.json();
}
const run = await api('runs/'+PREVIOUS);
if (run.head_branch!==GITHUB_REF_NAME || run.path!=='.github/workflows/ci.yml' || run.event!=='workflow_dispatch') throw Error('Expected a manual CI run on this branch');
const { jobs } = await api('runs/'+PREVIOUS+'/jobs?per_page=100');
const job = jobs.find(j=>j.name==='browser ('+ENGINE+', '+SHARD+')');
if (!job || job.status!=='completed') throw Error('Missing or unfinished browser shard');
if (job.conclusion==='success') {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'Prior shard passed. No rerun necessary.\n');
} else {
  const log = (await api('jobs/'+job.id+'/logs',true)).replace(/\x1b\[[0-9;]*m/g,'');
  const locations = [...log.matchAll(/\s\d+\) (tests\/[\w-]+\.spec\.ts):(\d+):\d+ ›/g)];
  const failed = Number(log.match(/\b(\d+) failed\s*\r?\n/)?.[1]);
  if (!failed || failed!==locations.length) throw Error('Incomplete evidence, rerun the entire shard');
  const files = new Set();
  for (const [,file,line] of locations) {
    if (!fs.existsSync(file)) throw Error('Missing test '+file);
    // When definitions moved or the location is not a test, run that entire file.
    const source = fs.readFileSync(file,'utf8').split('\n')[Number(line)-1];
    files.add(source && /\btest\s*\(/.test(source) && !/\/(simulator|vm)\./.test(file) ? file+':'+line : file);
  }
  const selected = [...files].filter(item => !item.includes(':') || !files.has(item.split(':')[0]));
  console.log('Rechecking '+failed+' failures at',selected);
  fs.writeFileSync('qa-locations.txt', selected.join('\n')+'\n');
  fs.appendFileSync(process.env.GITHUB_OUTPUT,'needed=true\n');
}
