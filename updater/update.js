// Ambil keputusan terkini dan simpan ke Firestore.
// Dijalankan oleh GitHub Actions mengikut jadual. Boleh juga dijalankan manual:
//   node update.js          -> ambil keputusan terkini
//   node update.js --seed   -> import data awal dari seed.json
// Perlukan pemboleh ubah FIREBASE_SERVICE_ACCOUNT (isi fail JSON service account).
const admin = require("firebase-admin");
const { parsePage } = require("./parser");

const SOURCE_URL = "https://www.check4d.org/";

function init() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT tidak ditetapkan");
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)) });
  return admin.firestore();
}

async function seed(db) {
  const data = require("./seed.json");
  const batch = db.batch();
  data.forEach((d) => batch.set(db.collection("draws").doc(`${d.date}_${d.op}`), d));
  await batch.commit();
  console.log(`Import awal: ${data.length} keputusan`);
}

async function update(db) {
  const res = await fetch(SOURCE_URL, {
    headers: { "User-Agent": "Mozilla/5.0 (NomborSempoi results reader)", "Accept-Language": "en" },
  });
  if (!res.ok) throw new Error(`Sumber gagal: HTTP ${res.status}`);
  const { results, missing } = parsePage(await res.text());
  const now = new Date().toISOString();
  const batch = db.batch();
  let changed = 0;
  for (const r of results) {
    const ref = db.collection("draws").doc(`${r.date}_${r.op}`);
    const snap = await ref.get();
    const old = snap.exists ? snap.data() : null;
    const same = old && JSON.stringify([old.top, old.special, old.consolation, old.main, old.bonus]) ===
      JSON.stringify([r.top, r.special, r.consolation, r.main, r.bonus]);
    if (same) continue;
    batch.set(ref, { ...r, source: "check4d.org", updatedAt: now });
    changed++;
  }
  if (changed) await batch.commit();
  console.log(`Dibaca: ${results.length}, ditulis: ${changed}, tidak dijumpai: ${missing.join(", ") || "tiada"}`);
}

(async () => {
  try {
    const db = init();
    if (process.argv.includes("--seed")) await seed(db);
    else await update(db);
    process.exit(0);
  } catch (e) {
    console.error("Ralat:", e.message || e);
    process.exit(1);
  }
})();
