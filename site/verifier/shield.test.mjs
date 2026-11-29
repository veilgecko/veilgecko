// Checks every format the Veilgecko docs claim. All values are made-up samples.
// Put shield.js (from the site root) next to this file, then run: node shield.test.mjs
import './shield.js';
import assert from 'node:assert/strict';
const { veil, unveil } = globalThis.Shield;
const A = 'A'.repeat(36);
const CASES = {
  EMAIL: ['veilgecko@example.com', 'j.doe+shop@mail.example.org'],
  PHONE: ['+1 415 555 0136', '+62 812-3456-7890', '(555) 010-4477', '555-010-4477', '0812 3456 7890'],
  CARD: ['4242 4242 4242 4242', '5555-5555-5555-4444', '378282246310005'],
  SECRET: ['sk-' + A, 'ghp_' + A, 'github_pat_' + A, 'AKIA' + 'B'.repeat(16), 'AIza' + A, 'xoxb-' + '1234567890-abc', 'sk_live_' + A, '-----BEGIN PRIVATE KEY-----\nc2FtcGxl\n-----END PRIVATE KEY-----', 'ab12'.repeat(16)],
  WALLET: ['0x8ba1f109551bD432803012645Ac136ddd64DBA72', 'bc1q' + 'sample'.repeat(6)]
};
let n = 0;
for (const [kind, list] of Object.entries(CASES)) for (const value of list) {
  const src = 'before ' + value + ' after', r = veil(src);
  assert.equal(r.text, `before [${kind}_1] after`, `${kind} not veiled: ${value.slice(0, 24)}`);
  assert.equal(unveil(r.text, r.map), src); n++;
}
const two = veil('veilgecko@example.com, bo@example.com, veilgecko@example.com');
assert.equal(two.text, '[EMAIL_1], [EMAIL_2], [EMAIL_1]');
for (const plain of ['order 1234 5678 9012 3456', 'on 2026-11-28 it costs 1500000', 'card 4242 4242 4242 4241']) assert.equal(veil(plain).text, plain, 'should stay: ' + plain);
// A stated limit: names and street addresses are not detected.
assert.equal(veil('John Smith, 12 Oak Street').text, 'John Smith, 12 Oak Street');
console.log(`shield: ${n} formats veiled and restored, numbering and non-matches OK`);
