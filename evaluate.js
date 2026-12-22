// Offline message screening evaluation. Prints aggregate counts only.
const fs = require('node:fs');
const E = require('./engine.js');

function evaluate(rows, threshold = 40) {
  let tp = 0, tn = 0, fp = 0, fn = 0;
  const seen = new Set();
  for (const {text, label} of rows) {
    if (typeof text !== 'string' || !text.trim() || text.length > 6000 ||
        !['scam', 'benign'].includes(label) || seen.has(text.trim())) {
      throw new Error('Expected unique, labelled messages with 1–6000 characters.');
    }
    seen.add(text.trim());
    const flag = E.analyzeMessage(text).risk >= threshold;
    if (label === 'scam') flag ? tp++ : fn++;
    else flag ? fp++ : tn++;
  }
  const ratio = (n,d) => d ? +(n/d).toFixed(4) : null;
  return {threshold, count: seen.size, tp, tn, fp, fn, precision: ratio(tp,tp+fp),
    recall: ratio(tp,tp+fn), falsePositiveRate: ratio(fp,tn+fp)};
}
module.exports = evaluate;
if (require.main === module) {
  try {
    const lines = fs.readFileSync(process.argv[2] || 'evaluation.example.jsonl', 'utf8').split(/\r?\n/).filter(s=>s.trim());
    if (!lines.length) throw Error();
    console.log(JSON.stringify(evaluate(lines.map(line=>JSON.parse(line))),null,2));
  } catch { console.error('Invalid input. See evaluation.example.jsonl for the format.'); process.exitCode=1; }
}
