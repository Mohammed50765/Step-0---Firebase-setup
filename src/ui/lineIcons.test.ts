import test from 'node:test';
import assert from 'node:assert/strict';
import { LINE_ICON_NAMES, renderLineIconSvg, type LineIconName } from './lineIcons';

test('lineIcons catalog ships crisp 24x24 stroke-1.75 monochrome SVGs with zero emojis', () => {
  assert.ok(LINE_ICON_NAMES.length >= 45, 'expected rich icon catalog for Phase A replacement');

  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

  for (const name of LINE_ICON_NAMES) {
    const sm = renderLineIconSvg(name as LineIconName, { size: 'sm', tone: 'gold' });
    assert.ok(sm.includes('viewBox="0 0 24 24"'), `${name}: must use 24x24 viewBox`);
    assert.ok(sm.includes('width="16" height="16"'), `${name}: sm size must be 16px`);
    assert.ok(sm.includes('fill="none"'), `${name}: must use fill="none"`);
    assert.ok(sm.includes('stroke="currentColor"'), `${name}: must use currentColor stroke`);
    assert.ok(sm.includes('stroke-width="1.75"'), `${name}: must use stroke-width 1.75`);
    assert.ok(sm.includes('stroke-linecap="round"'), `${name}: must use round linecap`);
    assert.ok(sm.includes('stroke-linejoin="round"'), `${name}: must use round linejoin`);
    assert.ok(sm.includes('line-icon--gold'), `${name}: must apply gold tone class`);
    assert.equal(emojiRegex.test(sm), false, `${name}: must not contain OS emojis`);

    const md = renderLineIconSvg(name as LineIconName, { size: 'md', tone: 'slate', label: 'Heading icon' });
    assert.ok(md.includes('width="18" height="18"'), `${name}: md size must be 18px`);
    assert.ok(md.includes('line-icon--slate'), `${name}: must apply slate tone class`);
    assert.ok(md.includes('role="img" aria-label="Heading icon"'), `${name}: must support accessible labels`);
  }
});
