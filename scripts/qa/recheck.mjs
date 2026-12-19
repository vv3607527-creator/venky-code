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
const log = (await api('jobs/'+job.id+'/logs',true)).replace(/\x1b\[[0-9;]*m/g,'');
const flaky = Number(log.match(/\b(\d+) flaky\s*\r?\n/)?.[1] ?? 0);
if (job.conclusion==='success' && !flaky) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'Prior shard passed. No rerun necessary.\n');
} else {
  const locations = [...log.matchAll(/\s\d+\) (tests\/[\w-]+\.spec\.ts):(\d+):\d+ ›/g)];
  const failed = Number(log.match(/\b(\d+) failed\s*\r?\n/)?.[1] ?? 0);
  if ((!failed && job.conclusion!=='success') || failed+flaky!==locations.length) throw Error('Incomplete evidence, rerun the entire shard');
  const files = new Set();
  const originals = new Map();
  for (const [,file,line] of locations) {
    if (!fs.existsSync(file)) throw Error('Missing test '+file);
    // Match the original definition, even if fixes shifted it down by a few lines.
    if (!originals.has(file)) {
      const response = await fetch('https://api.github.com/repos/'+GITHUB_REPOSITORY+'/contents/'+file+'?ref='+run.head_sha, {
        headers: { Authorization: 'Bearer '+GH_TOKEN, Accept: 'application/vnd.github.raw+json' },
        signal: AbortSignal.timeout(20000)
      });
      if (!response.ok) throw Error('Original definition unavailable for '+file);
      originals.set(file,(await response.text()).split(/\r?\n/));
    }
    const original = originals.get(file)[Number(line)-1]?.trim();
    const lines = fs.readFileSync(file,'utf8').split(/\r?\n/);
    const matches = lines.flatMap((text,index) => text.trim()===original ? [index+1] : []);
    if (!original || matches.length!==1 || !/\btest\s*\(/.test(original)) {
      files.add(file);
    } else {
      files.add(file+':'+matches[0]);
    }
  }
  const selected = [...files].filter(item => !item.includes(':') || !files.has(item.split(':')[0]));
  console.log('Rechecking '+failed+' failures and '+flaky+' intermittent checks at',selected);
  fs.writeFileSync('qa-locations.txt', selected.join('\n')+'\n');
  fs.appendFileSync(process.env.GITHUB_OUTPUT,'needed=true\n');
}
