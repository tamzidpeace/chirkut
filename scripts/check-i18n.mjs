// Checks that every language has the same dictionary keys and that digit helpers work.
// Run with: node scripts/check-i18n.mjs (Node 22.18+ strips TypeScript types natively).
import assert from 'node:assert/strict';
import {
  DICTIONARY,
  formatRelativeTime,
  isRtl,
  languageDir,
  toArabicDigits,
  toBengaliDigits,
} from '../src/lib/i18n.ts';

const enKeys = Object.keys(DICTIONARY.en).sort();
for (const lang of Object.keys(DICTIONARY)) {
  const keys = Object.keys(DICTIONARY[lang]).sort();
  assert.deepEqual(keys, enKeys, `${lang} keys differ from en`);
  for (const [key, value] of Object.entries(DICTIONARY[lang])) {
    assert.ok(typeof value === 'string' && value.trim().length > 0, `${lang}.${key} is empty`);
  }
}

assert.equal(toArabicDigits(2026), '٢٠٢٦');
assert.equal(toBengaliDigits(12), '১২');
assert.equal(isRtl('ar'), true);
assert.equal(isRtl('en'), false);
assert.equal(isRtl('bn'), false);
assert.equal(languageDir('ar'), 'rtl');
assert.equal(languageDir('bn'), 'ltr');

const ago = (ms) => new Date(Date.now() - ms).toISOString();
assert.equal(formatRelativeTime(ago(1000), 'ar'), 'الآن');
assert.equal(formatRelativeTime(ago(5 * 60_000), 'ar'), 'منذ ٥ د');
assert.equal(formatRelativeTime(ago(59 * 60_000), 'ar'), 'منذ ٥٩ د');
assert.equal(formatRelativeTime(ago(3 * 3600_000), 'ar'), 'منذ ٣ س');
assert.equal(formatRelativeTime(ago(25 * 3600_000), 'ar'), 'أمس');
assert.equal(formatRelativeTime(ago(3 * 86400_000), 'ar'), 'منذ ٣ أيام');
assert.equal(formatRelativeTime(ago(5 * 60_000), 'en'), '5m ago');
assert.equal(formatRelativeTime(ago(5 * 60_000), 'bn'), '৫ মি. আগে');

console.log(`i18n OK: ${Object.keys(DICTIONARY).join(', ')} (${enKeys.length} keys each)`);
