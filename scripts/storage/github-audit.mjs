#!/usr/bin/env node
// Read-only comparison of a local worktree with a live remote branch.
// Usage: node scripts/storage/github-audit.mjs [branch] (default: main)
// Run in the worktree. Output stays on stdout; nothing is uploaded or removed.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readdir } from 'node:fs/promises';
import path from 'node:path';

const branch = process.argv[2] || 'main';
const git = (args, cwd = process.cwd()) => execFileSync('git', args, {
  cwd, maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
});
const str = (args, cwd) => git(args, cwd).toString('utf8').trim();
const ref = 'refs/heads/' + branch;
const limit = 20;
const stats = Object.create(null);
const note = (kind, file, bytes = 0, extra = {}) => {
  const s = stats[kind] ??= { count: 0, logicalBytes: 0, largest: [] };
  s.count++; s.logicalBytes += bytes;
  const sample = { path: file, bytes, ...extra };
  if (s.largest.length < limit || bytes > s.largest.at(-1).bytes) {
    s.largest.push(sample); s.largest.sort((a,b) => b.bytes - a.bytes);
    if (s.largest.length > limit) s.largest.pop();
  }
};
async function main() {
  git(['check-ref-format', ref]);
  const root = str(['rev-parse', '--show-toplevel']);
  const remote = str(['ls-remote', '--exit-code', 'origin', ref], root);
  const lines = remote.split(/\r?\n/).filter(Boolean);
  const fields = lines[0]?.split('\t');
  if (lines.length !== 1 || fields?.[1] !== ref || !/^[a-f0-9]{40,64}$/.test(fields[0])) throw new Error('Could not pin a unique remote branch commit.');
  const commit = fields[0];
  try { git(['cat-file', '-e', commit + '^{commit}'], root); }
  catch { throw new Error('Live remote commit not present locally. Do not fetch on a critically full disk; obtain free space before refreshing Git metadata.'); }
  const format = str(['rev-parse', '--show-object-format'], root);
  if (!['sha1','sha256'].includes(format)) throw new Error('Unsupported Git object format.');
  const tree = git(['ls-tree', '-r', '-l', '-z', '--full-tree', commit], root);
  const remotePaths = new Map(), bySize = new Map();
  for (const entry of tree.toString('utf8').split('\0').filter(Boolean)) {
    const tab = entry.indexOf('\t');
    const [mode, type, oid, size] = entry.slice(0,tab).trim().split(/\s+/);
    const file = entry.slice(tab+1);
    const regular = type === 'blob' && ['100644','100755'].includes(mode) && /^\d+$/.test(size);
    const record = { oid, size: regular ? Number(size) : null, regular };
    remotePaths.set(file, record);
    if (regular) {
      if (!bySize.has(record.size)) bySize.set(record.size, new Map());
      const bucket = bySize.get(record.size);
      if (!bucket.has(oid)) bucket.set(oid,file);
    }
  }
  const seen = new Set();
  async function compare(file, rel) {
    const before = await lstat(file);
    if (!before.isFile() || before.isSymbolicLink()) { note('held_special_or_link',rel); return; }
    const bytes = before.size;
    if (remotePaths.has(rel)) seen.add(rel);
    if (remotePaths.has(rel) && !remotePaths.get(rel).regular) { note('held_remote_special',rel,bytes); return; }
    const bucket = bySize.get(bytes);
    if (!bucket) { note(remotePaths.has(rel)?'tracked_different_or_filtered':'not_in_remote_tree_by_path_or_raw_content',rel,bytes); return; }
    const hash = createHash(format).update('blob ' + bytes + '\0');
    let prefix = Buffer.alloc(0), read = 0;
    for await (const chunk of createReadStream(file, { highWaterMark: 256 * 1024 })) {
      hash.update(chunk); read += chunk.length;
      if (prefix.length < 256) prefix = Buffer.concat([prefix, chunk.subarray(0,256-prefix.length)]);
    }
    const after = await lstat(file);
    if (!after.isFile() || after.isSymbolicLink() || read !== bytes || before.size !== after.size || before.mtimeMs !== after.mtimeMs || before.ctimeMs !== after.ctimeMs || before.ino !== after.ino || before.dev !== after.dev) { note('held_changed_during_scan',rel,bytes); return; }
    const oid = hash.digest('hex');
    const match = bucket.get(oid);
    if (!match) { note(remotePaths.has(rel)?'tracked_different_or_filtered':'not_in_remote_tree_by_path_or_raw_content',rel,bytes); return; }
    if (prefix.toString('utf8').startsWith('version https://git-lfs.github.com/spec/v1')) { note('held_lfs_pointer',rel,bytes); return; }
    const same = remotePaths.get(rel)?.oid === oid;
    note(same?'remote_exact_same_path':'remote_exact_other_path',rel,bytes,{remotePath:same?rel:match,hardLinked:before.nlink>1});
  }
  async function walk(dir, relative = '') {
    let entries;
    try { entries = await readdir(dir,{withFileTypes:true}); }
    catch { note('held_unreadable_directory',relative||'.'); return; }
    if (relative && entries.some(e=>e.name.toLowerCase()==='.git')) { note('held_nested_repository_or_worktree',relative); return; }
    for (const entry of entries) {
      if (entry.name.toLowerCase()==='.git') continue;
      const rel = relative ? relative + '/' + entry.name : entry.name;
      const file = path.join(dir,entry.name);
      try {
        // Recheck the entry before traversing; do not intentionally follow links/junctions.
        const info = await lstat(file);
        if (info.isSymbolicLink()) { note('held_special_or_link',rel); continue; }
        if (info.isDirectory()) await walk(file,rel);
        else if (info.isFile()) await compare(file,rel);
        else note('held_special_or_link',rel);
      } catch { note('held_unreadable_or_changed',rel); }
    }
  }
  await walk(root);
  for (const [file,r] of remotePaths) if (!seen.has(file)) note('remote_path_not_observed_locally',file,r.size??0);
  console.log(JSON.stringify({ remote:'origin', branch, pinnedCommit:commit, objectFormat:format,
    remoteTreeEntries:remotePaths.size, categories:stats,
    warnings:[ 'Read-only inventory, not a deletion or upload approval. Do not run while builds or file-moving tasks are active.',
      'Exact matches compare raw Git blob bytes in this pinned branch; CRLF, filters, LFS, other branches, and excluded nested repositories need separate review.',
      'Logical byte totals are not physical disk savings. Keep active source, dependencies, worktrees, and hard-linked files; never auto-delete from this report.',
      'Largest samples are capped at 20 per category. Unreadable or excluded entries may make counts incomplete.',
      'Local paths in this report may be sensitive. Do not commit or publish the output. Review nonmatching files for secrets before any upload.' ] },null,2));
}
main().catch(err=>{ console.error('Audit stopped:',err.message.split('\n')[0]); process.exitCode=1; });
