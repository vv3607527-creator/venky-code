import { test, expect } from '@playwright/test';

test('missing sanitized fragments produce inert fallbacks', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.markdown pre code')).toContainText('createSearchIndex', { timeout: 15000 });
  await page.evaluate(async () => {
    const path = performance.getEntriesByType('resource').map(entry => entry.name)
      .find(name => /\/dompurify(?:\.js|\.mjs)(\?|$)/.test(name));
    if (!path) throw Error('DOMPurify module was not loaded');
    const purify = (await import(/* @vite-ignore */ path)).default;
    const original = purify.sanitize.bind(purify);
    purify.sanitize = (value: string, options: { RETURN_DOM_FRAGMENT?: boolean }) =>
      options?.RETURN_DOM_FRAGMENT ? null : original(value, options);
    const { richMarkdown } = await import('/src/rich-markdown.ts');
    const { markdownHtml } = await import('/src/dom.ts');
    const probe = document.createElement('div');
    probe.id = 'fallback-test';
    document.body.append(probe);
    const fenced = (kind: string, content: string) => '```' + kind + '\n' + content + '\n```';
    await richMarkdown(probe, fenced('svg', '<svg></svg>')+'\n\n'+fenced('html','<b>example</b>'), { image: async () => '' });
    const host = document.createElement('div');
    probe.append(host);
    host.innerHTML = await markdownHtml(fenced('ui', JSON.stringify({ type: 'custom', html: '<b>example</b>' })));
  });
  const probe = page.locator('#fallback-test');
  await expect(probe.locator('.rich-failed')).toHaveCount(2);
  await expect(probe.locator('.gu-error')).toHaveText('This view could not be shown.');
  await expect(probe.locator('svg, b, .gu-custom')).toHaveCount(0);
});
