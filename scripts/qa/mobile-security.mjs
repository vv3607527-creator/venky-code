import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../../mobile/package.json', import.meta.url));
const { z } = require('zod/v4');
const { fromError } = require('zod-validation-error/v4');
const version = require('zod/package.json').version.split('.').map(Number);
assert.equal(version[0], 4);
assert(version[1] > 6 || version[1] === 6 && version[2] >= 6, 'Zod must include the array-validation security fix');
const schema = z.object({enabled:z.boolean(), names:z.array(z.string()).max(2)});
assert.deepEqual(schema.parse({enabled:true,names:['fixture']}),{enabled:true,names:['fixture']});
const bad=schema.safeParse({enabled:'yes',names:['one','two','three']});
assert.equal(bad.success,false);
assert.deepEqual(bad.error.issues.map(i=>i.path),[['enabled'],['names']]);
const format=fromError(bad.error);
assert.match(format.message,/enabled/);
assert.match(format.message,/names/);
console.log('ZOD_SCHEMA_AND_FORMAT_PASSED');
const { ESLint } = require('eslint');
const hooks = require('eslint-plugin-react-hooks');
const lint = new ESLint({overrideConfigFile:true,overrideConfig:[{plugins:{'react-hooks':hooks},rules:{'react-hooks/rules-of-hooks':'error','react-hooks/exhaustive-deps':'warn'}}]});
const [good] = await lint.lintText('function Component() { useEffect(() => {}, []); return null; }');
assert.deepEqual(good.messages,[]);
const [invalid] = await lint.lintText('function Component({ready, value}) { if (ready) { useState(0); } useEffect(() => { console.log(value); }, []); return null; }');
assert.deepEqual(invalid.messages.map(x=>[x.ruleId,x.severity]),[
  ['react-hooks/rules-of-hooks',2],['react-hooks/exhaustive-deps',1]
]);
assert.match(invalid.messages[0].message, /conditionally/);
assert.match(invalid.messages[1].message, /missing dependency/);
console.log('REACT_HOOKS_DIAGNOSTICS_PASSED');
