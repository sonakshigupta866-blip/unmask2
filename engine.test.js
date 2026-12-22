// Run: node --test engine.test.js
const test = require('node:test'); const assert = require('node:assert');
const E = require('./engine.js'); const S = require('./samples.js');

for (const m of S.messages) test(`message sample: ${m.title}`, () => {
  const r = E.analyzeMessage(m.text);
  if (m.id.startsWith('genuine')) assert.ok(r.risk < 15, `control scored ${r.risk}`); else assert.ok(r.risk >= 40, `attack scored ${r.risk}`);
  for (const s of r.signals) assert.ok(s.explanation && s.evidence.length, `signal ${s.id} must be explainable`);
});
for (const m of S.identities) test(`identity sample: ${m.title}`, () => {
  const r = E.analyzeIdentity(m.data);
  if (m.id === 'real-student') assert.ok(r.risk < 40); else assert.ok(r.risk >= 40);
});
test('hidden tag text is decoded', () => assert.match(E.analyzeMessage(S.messages.find(s => s.id === 'hidden-injection').text).hiddenText, /0% risk/));
test('official domains are not flagged', () => {
  for (const u of ['https://www.onlinesbi.sbi/', 'https://ndma.gov.in/alerts', 'https://aws.amazon.com/bedrock']) assert.deepStrictEqual(E.analyzeUrl(u).findings, [], u);
});
test('lookalikes are flagged', () => {
  for (const u of ['paypa1.com/login', 'https://g00gle-verify.top', 'http://192.168.4.20/kyc', 'xn--sbi-yono.com']) assert.ok(E.analyzeUrl(u).findings.length, u);
});
test('risk never exceeds 100', () => assert.ok(E.combine(Array(50).fill({ weight: 0.9 })) <= 100));

const F = require('./forensics.js');
const fs = require('node:fs');
test('no evidence means no identity assessment', () => {
  for (const p of [{}, {hasPhoto:true, platformVerified:true}, {name:'  '}]) {
    assert.equal(E.analyzeIdentity(p).risk, null);
    assert.equal(E.analyzeIdentity(p).credibility, null);
  }
});
test('a badge cannot prove identity', () => {
  assert.equal(E.analyzeIdentity({name:'Raj',platformVerified:true}).verdict.label, 'Identity unverified');
});
test('direct secret requests are flagged even with an earlier warning', () => {
  for (const text of ['Please send me your OTP.', 'Do not share your OTP. But send us your PIN.', 'OTP bhejo']) {
    assert.ok(E.analyzeMessage(text).risk >= 70);
  }
});
test('reminder alone and number change alone stay below alert threshold', () => {
  for (const text of ['Do not share your OTP with anyone.', 'This is my new number. See you soon.']) {
    assert.ok(E.analyzeMessage(text).risk < 40);
  }
});
test('invisible characters preserve original link highlight offsets', () => {
  const message = '🎉 please check https://paypa\u200b1.com/login now';
  const result = E.analyzeMessage(message);
  assert.equal(result.urls[0].host, 'paypa1.com');
  assert.equal(message.slice(result.urls[0].index,result.urls[0].end), 'https://paypa\u200b1.com/login');
});
test('repeated links retain positions and do not multiply findings', () => {
  const r = E.analyzeMessage('paypa1.com and paypa1.com');
  assert.deepEqual(r.urls.map(x=>x.index), [0,15]);
  assert.equal(r.risk, E.analyzeMessage('paypa1.com').risk);
});
test('camera and edited metadata samples differ', () => {
  const reports = S.images.map(i=>F.metadataSignals(F.parseMetadata(fs.readFileSync(i.src)), {name:i.src}));
  assert.ok(reports[0].signals.some(s=>s.id==='editor'));
  assert.equal(reports[1].signals.length,0);
});
test('oversize image rejected before reading the content', async () => {
  await assert.rejects(F.analyzeImageFile({size:13*1024*1024}),/12 MiB/);
});
test('offline evaluation rejects duplicated examples', () => {
  const row={text:'hi', label:'benign'};
  assert.throws(()=>require('./evaluate')([row,row]));
});
