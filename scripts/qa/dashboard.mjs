// Emit only known fields. Never embed raw log text, event titles or annotations.
import { appendFileSync, readFileSync } from 'node:fs';
const env = process.env;
const repo = env.GITHUB_REPOSITORY;
const base = 'https://github.com/' + repo;
const api = async (path, raw=false) => {
  const res = await fetch('https://api.github.com/repos/' + repo + '/' + path, {
    headers: { Authorization: 'Bearer ' + env.GH_TOKEN, Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(25000)
  });
  if (!res.ok) throw Error(path + ' HTTP ' + res.status);
  return raw ? res.text() : res.json();
};
const write = line => appendFileSync(env.GITHUB_STEP_SUMMARY, line + '\n');
const strip = log => log.replace(/\x1b\[[0-9;]*m/g,'').replace(/^\d{4}-\d\d-\d\dT\S+Z /gm,'');
const clean = s => String(s).replace(/[^\w.() ,:/-]/g,'').slice(0,100);
const version = JSON.parse(readFileSync('package.json')).version;
const mobileVersion = JSON.parse(readFileSync('mobile/package.json')).version;
const branch = encodeURIComponent(env.GITHUB_REF_NAME);
const { workflow_runs: runs } = await api('actions/workflows/ci.yml/runs?branch='+branch+'&event=workflow_dispatch&per_page=100');
const cache = await api('actions/cache/usage');
const artifacts = await api('actions/artifacts?per_page=100');
const mib = n => (n / 1048576).toFixed(1);
const active = artifacts.artifacts.filter(a => !a.expired);
write('# VENKY Code · '+clean(version)+' · companion '+clean(mobileVersion)+' · QA history');
write('Generated '+new Date().toISOString()+' for '+clean(env.GITHUB_REF_NAME)+'. Results apply only to each linked commit. [Coverage and known issues]('+base+'/blob/'+env.GITHUB_SHA+'/docs/qa-results.md).');
write('Standard public runners. Cache '+mib(cache.active_caches_size_in_bytes)+' MiB. Active artifacts '+mib(active.reduce((s,a)=>s+a.size_in_bytes,0))+' MiB among the latest '+artifacts.artifacts.length+'. Times show elapsed seconds. See [free-tier limits]('+base+'/blob/'+env.GITHUB_SHA+'/docs/qa-cost.md) for billing scope.');
write('\n|Lane and environment|Source / log|UTC|Build|Result|Checks passed / failed|Install|Elapsed|Observed performance|Last green lane in window|');
write('|---|---|---|---|---|---|---|---|---|---|');
const lanes = ['browser-complete','companion','safari-pwa','safari-control','native','native-mac26','extras-rust','tools-rust','sim-rust','xcode-rust','sim-isolated','sim-headless','sim-duo-headless','sim-phone-isolated','sim-host-control','sim-inventory','inventory','browser-extras','site-browser','site-webkit-intel','site-linux','qa-development','published-android','evidence','diagnose','diagnose-webkit','recheck','retry-chrome','retry-webkit','avd','android-both','regression','sanitizer','ci','web','chromium','webkit','mobile','visual','simulator','android','android-tablet','audit','linux-ui','linux-ui-x64','linux-x64-final','windows-ui','windows-ui-x64','windows-ui-arm','windows-pty','patch-preview','candidate','desktop','desktop-final','linux','linux-arm','windows','windows-arm','mac-arm','mac-intel','debian','fedora','all'];
const byLane = lane => runs.filter(r => r.display_title.startsWith(lane+' / '));
const jobs = async run => (await api('actions/runs/'+run.id+'/jobs?per_page=100')).jobs.filter(j=>j.conclusion!=='skipped' && !j.name.endsWith('/ select'));
const metric = log => {
  const processStats = log.match(/^\s*\d+ +(?:venky +)?(\d+:\d+) +([\d.]+) +(\d+)\s*$/m);
  const win = log.match(/Process CPU seconds ([\d.]+) RSS KiB (\d+)/);
  const ready = [...log.matchAll(/preview ready ms (\d+)/g)].slice(-2).map(m=>m[1]);
  const android = log.match(/TOTAL PSS:\s+(\d+)/);
  const capture = log.match(/Android API (\d+) (phone|tablet) requested (\d+x\d+) and captured (\d+x\d+)/);
  return processStats ? processStats[2]+'% CPU, '+processStats[3]+' KiB RSS' : win ? win[1]+' CPU s, '+win[2]+' KiB RSS' : ready.length ? 'Ready '+ready.join('/')+' ms' : android ? android[1]+' KiB PSS'+(capture ? ', API '+capture[1]+', '+capture[4]+(capture[3]!==capture[4] ? ' (expected '+capture[3]+')' : '') : '') : '—';
};
const totals = (log, type) => {
  let total=0;
  for (const line of log.split(/\r?\n/)) {
    const node = line.match(/^\s*[#ℹ] (pass|fail) (\d+)\s*$/u);
    const browser = line.match(/^\s*(\d+) (pass|fail)ed(?:\s+\(.*\))?\s*$/);
    const rust = line.match(/^test result: \w+\. (\d+) passed; (\d+) failed/);
    if (node?.[1]===type) total+=Number(node[2]);
    if (browser?.[2]===type) total+=Number(browser[1]);
    if (rust) total+=Number(rust[type==='pass'?1:2]);
  }
  return total;
};
const links = [];
const history = [];
// Single-platform lanes are shortcuts. An unused shortcut does not mean its matrix target was skipped.
const shortcuts = new Set(['linux','linux-arm','windows','windows-arm','mac-arm','mac-intel','debian','fedora']);
let jobSeconds = 0;
for (const lane of lanes) {
  const matches = byLane(lane);
  const run = matches[0];
  if (!run && shortcuts.has(lane)) continue;
  if (!run) { write('|'+lane+'|—|—|—|Not tested|—|—|—|—|—|'); continue; }
  const green = matches.find(r=>r.conclusion==='success');
  const latest = green ? '['+green.head_sha.slice(0,7)+']('+green.html_url+')' : '—';
  const current = await jobs(run);
  if (!current.length) write('|'+lane+'|[Run]('+run.html_url+')|'+run.created_at.slice(0,10)+'|—|Infrastructure blocked|—|—|—|—|'+latest+'|');
  for (const job of current) {
    const label = clean(job.name.replace('platforms / verify (','').replace(/, (true|false)\)$/,''));
    const done = job.status === 'completed';
    const elapsed = done && job.started_at && job.runner_id ? Math.round((Date.parse(job.completed_at)-Date.parse(job.started_at))/1000)+'s' : '—';
    if (elapsed !== '—') jobSeconds += Number.parseInt(elapsed,10);
    const rawLog = done && !['patch-preview','audit'].includes(lane) ? await api('actions/jobs/'+job.id+'/logs',true).catch(()=>'') : '';
    const log = strip(rawLog);
    const mac = job.name.includes('verify (mac-');
    const limitedDesktop = mac || job.name.includes('platforms / verify');
    const noTests = job.name.startsWith('recheck') && !/Running \d+ tests? using/.test(log);
    const partial = ['safari-pwa','sim-rust','xcode-rust'].includes(lane) || noTests || limitedDesktop || job.name==='simulator' || job.name.startsWith('android');
    let state = !done ? 'Partially verified' : job.conclusion==='success' ? partial ? 'Partially verified':'Passed' : job.conclusion==='failure' ? 'Failed':'Infrastructure blocked';
    // A visual job also generates two reference images; only candidate comparisons count.
    const counts = job.name==='visual' ? log.split(/^##\[group\]Run .*--update-snapshots=none.*$/m).at(-1) : log;
    const reported = [...counts.matchAll(/^TEST_TOTAL (\{.*\})$/gm)].map(m=>JSON.parse(m[1]));
    const isolatedSimulator = ['sim-isolated','sim-headless','sim-duo-headless','sim-phone-isolated','sim-host-control'].includes(lane);
    const optIn = isolatedSimulator || ['extras-rust','tools-rust','sim-rust','xcode-rust','windows-pty'].includes(lane);
    const results = outcome => new Set([...counts.matchAll(/^test (\S+) \.\.\. (ok|FAILED)\s*$/gm)]
      .filter(row=>row[2]===outcome).map(row=>row[1])).size;
    // Isolated simulator tests print progress after their name, which can put
    // the outcome on a separate line. Each job runs one exact Rust case.
    const good = reported.length ? reported.reduce((sum,r)=>sum+r.expected,0) : optIn && !isolatedSimulator ? results('ok') : totals(counts,'pass');
    const bad = reported.length ? reported.reduce((sum,r)=>sum+r.unexpected,0) : optIn && !isolatedSimulator ? results('FAILED') : totals(counts,'fail');
    const ignored = [...counts.matchAll(/^test result: .*? (\d+) ignored;/gm)].reduce((sum,m)=>sum+Number(m[1]),0);
    const skips = reported.length ? reported.reduce((sum,r)=>sum+r.skipped,0) : ignored + [...counts.matchAll(/^\s*(\d+) skipped\s*$/gm)].reduce((sum,m)=>sum+Number(m[1]),0);
    const flaky = reported.length ? reported.reduce((sum,r)=>sum+r.flaky,0) : [...counts.matchAll(/^\s*(\d+) flaky\s*$/gm)].reduce((sum,m)=>sum+Number(m[1]),0);
    const inventory = [...log.matchAll(/^SUMMARY \S+ (\{.*\})$/gm)].map(m=>JSON.parse(m[1]));
    const images = log.split('\n').filter(row=>/^\|[^|]+\.(png|jpg)\|/.test(row)).length;
    const checks = log.includes('Native workspace, terminal command, file write and Git status verified') ? 'Workspace + shell + Git' : inventory.length ? inventory.reduce((s,v)=>s+v.total,0)+' entries, '+inventory.reduce((s,v)=>s+v.high,0)+' high' :
      images ? images+' images' : good+bad+skips+flaky ? good+' / '+bad+(skips ? ' ('+skips+' skipped)' : '')+(flaky ? ' ('+flaky+' flaky)' : '') : '—';
    if (flaky && state==='Passed') state='Partially verified';
    const install = job.steps.find(s=>s.conclusion!=='skipped' && /Install, check responsiveness|Boot emulator/.test(s.name));
    const lifecycle = log.includes('Clean install verified.') && log.includes('Uninstall verified.');
    const installed = lane==='avd' ? '—' : lifecycle || install?.conclusion==='success' && job.conclusion==='success' ? 'Passed' : install ? 'Partially verified':'Not tested';
    const perf = metric(log);
    const build = job.steps.find(s => s.conclusion!=='skipped' && /Build the product website|Build development installer|Build and verify a disposable|Build offline-capable|^Run npm run build$/.test(s.name));
    const buildStatus = build?.conclusion==='success' ? 'Passed' : build?.conclusion==='failure' ? 'Failed' : (['candidate','linux-ui','linux-ui-x64','fedora','debian'].includes(lane) || lane.startsWith('windows-ui') && job.name.endsWith(', true)')) ? 'Partially verified' : 'Not tested';
    const link = '['+run.head_sha.slice(0,7)+']('+job.html_url+')';
    console.log(lane, label, state, buildStatus, installed, checks, perf);
    write('|'+[lane+' · '+label+' · '+clean(job.labels.join(' ')),link,run.created_at.slice(0,10),buildStatus,state,checks,installed,elapsed,perf,latest].join('|')+'|');
    if (perf!=='—') history.push(lane+' '+label+' '+link+' '+perf);
  }
  for (const a of active.filter(a=>a.workflow_run?.id===run.id)) links.push('['+clean(a.name)+']('+run.html_url+'/artifacts/'+a.id+')');
  if (['desktop','desktop-final','candidate','visual','android','android-tablet','android-both'].includes(lane) && matches[1]) {
    for (const j of await jobs(matches[1])) {
      const previous = metric(strip(await api('actions/jobs/'+j.id+'/logs',true).catch(()=>'')));
      if (previous!=='—') history.push('Prior '+lane+' '+clean(j.name)+' ['+matches[1].head_sha.slice(0,7)+']('+j.html_url+') '+previous);
    }
  }
}
write('\nCompleted jobs shown total '+Math.ceil(jobSeconds/60)+' elapsed job-minutes. Parallel jobs are counted separately. This excludes older runs, skipped jobs and billing multipliers.');
write('\nPass is scoped to the named job. Rechecks cover prior failures only. Strict regression includes desktop shards, website, sanitizer and visual comparisons. Desktop browsers use fixtures. Macs require separate distribution clearance. The simulator lane tests the website. The safari-pwa lane tests Connect. Native counts come from Rust library tests. Candidate checks reuse [0.3.52 builds at d6bc940]('+base+'/actions/runs/50429187099). Dashes indicate unavailable data. Opt-in counts show distinct Rust names per lane. One case can appear in several runs. Overlapping counts must not be summed.');
write('\n## Known gaps\n- Windows x64 uses Server 2022. Windows 11 x64 is unverified.\n- Mac distribution requires Developer ID, notarization and Gatekeeper acceptance.\n- The companion entry is /connect/. Safari probes use loopback and the companion suite tests TLS on an isolated runner. Hosted HTTPS, Home Screen installation, physical devices and real sign-in remain unverified.\n- The audit fails on high findings. See the current platform matrix and per-case simulator follow-up. [Dependency review]('+base+'/blob/'+env.GITHUB_SHA+'/docs/qa-security.md) · [Opt-in tests]('+base+'/blob/'+env.GITHUB_SHA+'/docs/qa-exclusions.md).\n- Android phone and tablet run on separate hosts. Require sign-in or missing configuration on launch, resume and cold start. Demo controls fail the check. [Screenshot measurements]('+base+'/blob/'+env.GITHUB_SHA+'/docs/qa-images.md).');
write('\n## Cloud evidence\n'+(links.join(' · ') || 'No active screenshots in this window.'));
for (const a of active.filter(a=>a.workflow_run?.id===50429187099 && a.name.startsWith('venky-'))) write('- ['+clean(a.name)+']('+base+'/actions/runs/50429187099/artifacts/'+a.id+') expires '+a.expires_at.slice(0,10));
if (history.length) write('\n## Performance samples\n- '+history.join('\n- '));
