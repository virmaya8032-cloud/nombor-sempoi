// Membaca teks halaman keputusan dan mengeluarkan keputusan setiap permainan.
// Pembaca ini berdasarkan label teks (1st/Special/Consolation), bukan nama kelas HTML,
// supaya ia masih berfungsi walaupun reka letak laman sumber berubah sedikit.
const cheerio = require("cheerio");

const GAMES = [
  { op: "magnum", kind: "4d", re: /Magnum\s*4D/i },
  { op: "damacai", kind: "4d", re: /Da\s*Ma\s*Cai\s*1\s*\+\s*3D|DaMaCai\s*1\s*\+\s*3D/i },
  { op: "toto", kind: "4d", re: /Sports\s*Toto\s*4D/i },
  { op: "sg4d", kind: "4d", re: /Singapore\s*4D/i },
  { op: "sabah88", kind: "4d", re: /Sabah\s*88\s*4D/i },
  { op: "stc", kind: "4d", re: /Sandakan\s*(?:STC\s*)?4D|STC\s*4D/i },
  { op: "cashsweep", kind: "4d", re: /Special\s*Cash\s*Sweep|Cash\s*Sweep/i },
  { op: "granddragon", kind: "4d", re: /Grand\s*Dragon\s*(?:Lotto\s*)?4D|GD\s*Lotto/i },
  { op: "perdana", kind: "4d", re: /Perdana\s*(?:Lottery\s*)?4D/i },
  { op: "luckyhh", kind: "4d", re: /Lucky\s*Hari\s*Hari/i },
  { op: "dmc33d", kind: "4d", digits: 6, re: /Da\s*Ma\s*Cai\s*3\s*\+\s*3D|DaMaCai\s*3\s*\+\s*3D/i },
  { op: "sabah3d", kind: "4d", digits: 3, topOnly: true, re: /Sabah\s*88\s*3D/i },
  { op: "startoto", kind: "balls", main: 6, bonus: 1, max: 50, re: /Star\s*Toto\s*6\s*\/\s*50/i },
  { op: "powertoto", kind: "balls", main: 6, bonus: 0, max: 55, re: /Power\s*Toto\s*6\s*\/\s*55/i },
  { op: "supremetoto", kind: "balls", main: 6, bonus: 0, max: 58, re: /Supreme\s*Toto\s*6\s*\/\s*58/i },
  { op: "sgtoto", kind: "balls", main: 6, bonus: 1, max: 49, re: /Singapore\s*Toto/i },
  { op: "sabah645", kind: "balls", main: 6, bonus: 1, max: 45, re: /Lotto\s*6\s*\/\s*45/i },
];

// Semua tajuk yang dikenali, termasuk permainan yang tak dibaca automatik,
// supaya setiap bahagian berhenti di tajuk seterusnya.
const ALL_HEADERS = GAMES.map((g) => g.re).concat([
  /Sports\s*Toto\s*5D/i, /Sports\s*Toto\s*6D/i, /Magnum\s*Life/i, /Magnum\s*Jackpot/i,
  /Lotto\s*6(?!\s*\/)/i, /Lotto\s*5/i,
]);

function htmlToText(html) {
  const $ = cheerio.load(html);
  $("script,style,noscript,svg,iframe").remove();
  $("br").replaceWith("\n");
  $("p,div,tr,li,h1,h2,h3,h4,h5,h6,table,section,article,header").append("\n");
  $("td,th,span").append(" ");
  return $("body").text().replace(/ /g, " ").replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n");
}

function allMatches(text, re) {
  const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
  const out = [];
  let m;
  while ((m = g.exec(text))) { out.push({ start: m.index, end: m.index + m[0].length }); if (m[0].length === 0) g.lastIndex++; }
  return out;
}

function headerPositions(text) {
  const pos = [];
  ALL_HEADERS.forEach((re) => allMatches(text, re).forEach((m) => pos.push(m.start)));
  return pos.sort((a, b) => a - b);
}

function findDate(s) {
  const m = s.match(/\b(\d{2})[-\/.](\d{2})[-\/.](\d{4})\b/);
  if (!m) return null;
  const [, d, mo, y] = m;
  if (+mo < 1 || +mo > 12 || +d < 1 || +d > 31) return null;
  return `${y}-${mo}-${d}`;
}

function findDrawNo(s) {
  const m = s.match(/\b(\d{3,5}\/\d{2})\b/) || s.match(/(?:Draw\s*No\.?|No\.)\s*[:#]?\s*(\d{3,6})/i);
  return m ? m[1] : "";
}

function strip(s) {
  return s
    .replace(/\b\d{2}[-\/.]\d{2}[-\/.]\d{4}\b/g, " ")
    .replace(/\b\d{3,5}\/\d{2}\b/g, " ")
    .replace(/RM\s*[\d,]+(?:\.\d+)?/gi, " ")
    .replace(/\$\s*[\d,]+(?:\.\d+)?/g, " ")
    .replace(/\b\d{1,2}:\d{2}\b/g, " ")
    .replace(/(?:Draw\s*No\.?|No\.)\s*[:#]?\s*\d{3,6}/gi, " ");
}

function parse4d(g, slice) {
  const date = findDate(slice);
  if (!date) return null;
  const drawNo = findDrawNo(slice);
  const body = strip(slice);
  const n = g.digits || 4;
  const tok = new RegExp(`(?<![\\d,.])\\d{${n}}(?![\\d,.])`, "g");
  if (g.topOnly) {
    const top = (body.match(tok) || []).slice(0, 3);
    return top.length === 3 ? { date, op: g.op, kind: "4d", drawNo, top, special: [], consolation: [] } : null;
  }
  const iSp = body.search(/Special|Starters|特别奖/i);
  const iCo = body.search(/Consolation|安慰奖/i);
  if (iSp < 0 || iCo < 0 || iCo < iSp) return null;
  const top = (body.slice(0, iSp).match(tok) || []).slice(0, 3);
  const spTok = new RegExp(`(?<![\\d,.])\\d{${n}}(?![\\d,.])|-{2,}|\\*{${n}}`, "g");
  const special = (body.slice(iSp, iCo).match(spTok) || []).map((x) => (/^\d+$/.test(x) ? x : "----"));
  const consolation = (body.slice(iCo).match(tok) || []).slice(0, 10);
  const spNums = special.filter((x) => x !== "----").length;
  while (special.length && special[special.length - 1] === "----" && special.length > 10) special.pop();
  if (top.length !== 3 || consolation.length !== 10 || spNums < 8 || special.length > 15) return null;
  return { date, op: g.op, kind: "4d", drawNo, top, special, consolation };
}

function parseBalls(g, slice) {
  const date = findDate(slice);
  if (!date) return null;
  const drawNo = findDrawNo(slice);
  let body = strip(slice);
  const iJ = body.search(/Jackpot/i);
  if (iJ > 0) body = body.slice(0, iJ);
  const nums = (body.match(/(?<![\d,.\/])\d{1,2}(?![\d,.\/])/g) || []).filter((x) => +x >= 1 && +x <= g.max);
  const need = g.main + g.bonus;
  if (nums.length < need) return null;
  const pick = nums.slice(0, need);
  return { date, op: g.op, kind: "balls", drawNo, main: pick.slice(0, g.main), bonus: pick.slice(g.main) };
}

function parsePage(html) {
  const text = htmlToText(html);
  const heads = headerPositions(text);
  const results = [];
  for (const g of GAMES) {
    let found = null;
    for (const m of allMatches(text, g.re)) {
      const next = heads.find((p) => p > m.start + 2) ?? text.length;
      const slice = text.slice(m.end, Math.min(next, m.end + 2500));
      const r = g.kind === "balls" ? parseBalls(g, slice) : parse4d(g, slice);
      if (r) { found = r; break; }
    }
    if (found) results.push(found);
  }
  return { results, missing: GAMES.map((g) => g.op).filter((op) => !results.find((r) => r.op === op)) };
}

module.exports = { parsePage, htmlToText, GAMES };
