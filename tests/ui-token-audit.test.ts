import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function getCssAfterBaseMarker(html: string) {
  const styleStart = html.indexOf('<style>');
  const styleEnd = html.indexOf('</style>');
  assert.ok(styleStart !== -1 && styleEnd !== -1 && styleEnd > styleStart, 'expected <style>...</style> block');

  const css = html.slice(styleStart + '<style>'.length, styleEnd);
  const marker = '/* ── Base';
  const markerIndex = css.indexOf(marker);
  assert.ok(markerIndex !== -1, 'expected Base marker in CSS');
  return css.slice(markerIndex);
}

test('index.html: no hardcoded hex colors outside token blocks', () => {
  const html = readFileSync(join(__dirname, '..', 'src', 'server', 'index.html'), 'utf8');
  const cssAfterBase = getCssAfterBaseMarker(html);

  // Any #RGB/#RRGGBB usage after tokens is a regression.
  const hex = cssAfterBase.match(/#[0-9a-fA-F]{3,8}\b/g);
  assert.equal(hex, null, `expected no hex colors after token blocks, found: ${hex?.join(', ')}`);
});

test('index.html: no rgba()/rgb() colors outside token blocks', () => {
  const html = readFileSync(join(__dirname, '..', 'src', 'server', 'index.html'), 'utf8');
  const cssAfterBase = getCssAfterBaseMarker(html);

  const rgb = cssAfterBase.match(/rgba?\(/g);
  assert.equal(rgb, null, 'expected no rgb()/rgba() usages after token blocks');
});

test('index.html: border-radius uses radius tokens', () => {
  const html = readFileSync(join(__dirname, '..', 'src', 'server', 'index.html'), 'utf8');
  const cssAfterBase = getCssAfterBaseMarker(html);

  // Allow special cases like 50% for circles, but disallow raw px values.
  const pxRadius = cssAfterBase.match(/border-radius\s*:\s*\d+px\b/g);
  assert.equal(pxRadius, null, `expected no raw px border-radius values, found: ${pxRadius?.join(', ')}`);
});

test('index.html: box-shadow uses shadow tokens', () => {
  const html = readFileSync(join(__dirname, '..', 'src', 'server', 'index.html'), 'utf8');
  const cssAfterBase = getCssAfterBaseMarker(html);

  const offenders = cssAfterBase
    .split(/\n/)
    .filter((line) => line.includes('box-shadow'))
    .filter((line) => !line.includes('var(--shadow-'));

  assert.deepEqual(offenders, [], `expected all box-shadow to use --shadow-* tokens. Offenders:\n${offenders.join('\n')}`);
});
