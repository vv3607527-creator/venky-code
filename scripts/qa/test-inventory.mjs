// Print source test identities and execution outcomes from Playwright's actual run.
import { readFileSync } from 'node:fs';
const report = JSON.parse(readFileSync(process.argv[2], 'utf8'));
let count = 0;
function visit(suite, parents = []) {
  const titles = suite.title && suite.title !== suite.file ? [...parents, suite.title] : parents;
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests) {
      const id = [test.projectName || '(default)', spec.file, ...titles, spec.title];
      console.log('TEST_INVENTORY ' + JSON.stringify({ id, status: test.status, attempts: test.results.map(result => result.status) }));
      count++;
    }
  }
  for (const child of suite.suites ?? []) visit(child, titles);
}
report.suites.forEach(suite => visit(suite));
const { expected, unexpected, skipped, flaky } = report.stats;
if (count !== expected + unexpected + skipped + flaky) throw Error('Inventory does not match Playwright totals');
console.log('TEST_TOTAL ' + JSON.stringify({ count, expected, unexpected, skipped, flaky }));
