import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const answer = "gwiazdka";
let model;
function loadModel() {
  if (model) return model;
  const read = filename => readFileSync(new URL(filename, import.meta.url));
  const rows = gunzipSync(read("./reference.tsv.gz")).toString("utf8").trimEnd().split("\n");
  const positions = new Map(), scores = new Float64Array(rows.length);
  for (const [i,row] of rows.entries()) {
    const [word,score] = row.split("\t");
    positions.set(word, i+2);
    scores[i] = Number(score);
  }
  model = { positions, scores, subwords:gunzipSync(read("./subwords.i16.gz")), scale:Number(read("./scale.json")) };
  return model;
}

// The original Polish skip-gram model uses 3 to 6 Unicode characters,
// word boundaries and fastText's signed-byte variant of FNV-1a.
function subwordScore(word, {subwords, scale}) {
  const chars = Array.from("<" + word + ">", ch => Buffer.from(ch));
  let sum = 0, count = 0;
  for (let start=0; start<chars.length; start++) {
    let hash = 2166136261;
    for (let i=start; i<Math.min(start+6,chars.length); i++) {
      for (const byte of chars[i]) hash = Math.imul(hash ^ (byte << 24 >> 24), 16777619) >>> 0;
      if (i-start >= 2) {
        sum += subwords.readInt16LE(2*(hash % 2000000));
        count++;
      }
    }
  }
  return sum*scale/count;
}

export function positionFor(word) {
  if (word === answer) return 1;
  const data = loadModel();
  const known = data.positions.get(word);
  if (known !== undefined) return known;
  const score = subwordScore(word, data);
  let low = 0, high = data.scores.length;
  while (low < high) {
    const mid = Math.floor((low+high)/2);
    if (data.scores[mid] > score) low = mid+1;
    else high = mid;
  }
  return low+2;
}
