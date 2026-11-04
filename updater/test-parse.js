// Uji pembaca keputusan tanpa deploy: npm test
// Ia ambil halaman sumber sekarang dan paparkan apa yang berjaya dibaca.
const { parsePage } = require("./parser");

(async () => {
  const res = await fetch("https://www.check4d.org/", { headers: { "User-Agent": "Mozilla/5.0 (NomborSempoi test)" } });
  console.log("HTTP", res.status);
  const { results, missing } = parsePage(await res.text());
  for (const r of results) {
    const nums = r.kind === "balls" ? `${r.main.join(" ")}${r.bonus.length ? " + " + r.bonus.join(" ") : ""}`
      : `1st ${r.top[0]}  2nd ${r.top[1]}  3rd ${r.top[2]}  | special ${r.special.length}  consolation ${r.consolation.length}`;
    console.log(`${r.op.padEnd(12)} ${r.date}  #${r.drawNo || "-"}  ${nums}`);
  }
  console.log(`\nDibaca: ${results.length}. Tidak dijumpai: ${missing.join(", ") || "tiada"}`);
})();
