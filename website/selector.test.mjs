import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import test from 'node:test';

// Exercise Astro's installed SVGO with the same selector engine used during builds.
test('SVGO inlines matching nested selectors without styling siblings', async () => {
  const resolve = createRequire(import.meta.resolve('astro')).resolve;
  const { optimize } = await import(pathToFileURL(resolve('svgo')));
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"><style>g > rect.active { fill: red }</style>'
    + '<g><rect class="active" width="2" height="1"/><rect width="3" height="1"/></g></svg>';
  const { data } = optimize(svg, { plugins: ['inlineStyles'] });
  const rects = data.match(/<rect\b[^>]*>/g);
  assert.equal(rects.length, 2);
  assert.match(rects[0], /style="[^"]*fill:\s*red/);
  assert.doesNotMatch(rects[1], /fill|style=/);
  assert.doesNotMatch(data, /<style/);
});
