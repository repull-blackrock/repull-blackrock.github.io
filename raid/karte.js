// Malt einen Schritt vom Raidplan als SVG. Dieselbe Datei nutzen der Discord-Bot (karten.mjs macht PNGs daraus) und die Gildenseite (raid/karte.js).
// Zwei Formate wie im Addon: karte "raidplan" = Breitformat 16 zu 9 mit der echten Arena, sonst der einfache Raum.
const sicher = t => String(t ?? "").replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), rund = z => Math.round(z * 10) / 10;
const TOTENKOPF = "M12 3C7.3 3 4 6.2 4 10.4c0 2.6 1.3 4.4 3 5.6V19h2v-1.6h1.5V19h3v-1.6H15V19h2v-3c1.7-1.2 3-3 3-5.6C20 6.2 16.7 3 12 3zM8.7 13.2a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm6.6 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4z";
const BILD = {
  tank: "M12 3l7.5 2.5v5.2c0 4.6-3.2 8-7.5 10.3-4.3-2.3-7.5-5.7-7.5-10.3V5.5z", heiler: "M9.3 4h5.4v5.3H20v5.4h-5.3V20H9.3v-5.3H4V9.3h5.3z",
  nah: "M20 3.500l-.8 4.900-7.700 7.700 1.600 1.600-1.700 1.700-2.300-2.300-2.900 2.900-2.200-2.200 2.900-2.900-2.300-2.300 1.700-1.700 1.600 1.600 7.700-7.700z", fern: "M20.500 3.500l-1.500 7.700-2.300-2.300-9.200 9.200.3 2.600-2.400-2.100-2.100-2.400 2.600.3 9.200-9.200-2.300-2.300z", boss: TOTENKOPF, add: TOTENKOPF,
  ziel: "M11 3h2v3.1a6 6 0 0 1 4.9 4.9H21v2h-3.1A6 6 0 0 1 13 17.9V21h-2v-3.1A6 6 0 0 1 6.1 13H3v-2h3.1A6 6 0 0 1 11 6.1zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  weg: "M4 5h4l6 7-6 7H4l6-7zM12 5h4l6 7-6 7h-4l6-7z"
};
const PERSON = ["tank", "heiler", "nah", "fern", "dd", "g1", "g2", "d1", "d2", "d3"], GROSS = { boss: 5.2, add: 3.6, weg: 3.4, ziel: 3.6, marke: 2.4 }, BODEN = { flaeche: 5.6, mitte: 7 };
// Welche Symbole ein Punkt bekommt: mehrere Rollen stehen nebeneinander
function zeichen(q) {
  if (!PERSON.includes(q.art)) return [{ art: q.art in GROSS ? q.art : "marke", zahl: ["marke", "ziel"].includes(q.art) ? /^\D*(\d)$/.exec(q.text ?? "")?.[1] : undefined }];
  const wer = q.fuer === "alle" ? ["tank", "heiler", "nah"] : String(q.fuer ?? q.art).split(",").map(t => t.trim()).filter(t => PERSON.includes(t)).slice(0, 3);
  return (wer.length ? wer : [q.art]).map(t => /^[gd]\d$/.test(t) ? { art: t, zahl: t[1] } : { art: t === "dd" ? "nah" : t });
}
const zeilen = roh => { // lange Schilder in zwei Zeilen, getrennt am Leerzeichen, das der Mitte am nächsten ist
  const t = roh.replace(/ %/g, "\u00a0%");
  if (t.length <= 15 || !t.includes(" ")) return [t];
  const m = [...t.matchAll(/ /g)].map(x => x.index).sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2))[0];
  return [t.slice(0, m), t.slice(m + 1)];
};
const deckt = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

export function karteSvg(st, boss = {}, { titel = "", schrift = 3.7, bild = "" } = {}) {
  const breit = st.karte === "raidplan", H = breit ? 90 : 100, ort = breit ? (x, y) => [x * 1.6, y * .9] : (x, y) => [6 + x * 1.08, 6 + y * .88];
  const scheibe = breit && st.raum === "rund" && !boss.umriss;
  const p = (st.punkte ?? []).map(q => {
    const [x, y] = ort(q.x, q.y);
    if (q.art in BODEN) { const r = q.r ? q.r * 1.6 : BODEN[q.art]; return { q, x, y, boden: true, rx: r, ry: r }; }
    const z = zeichen(q), r = z[0].zahl && z[0].art === "marke" ? 3 : GROSS[z[0].art] ?? 3.7;
    return { q, x, y, z, r, rx: z.length * (r + .3) - .3, ry: r };
  });
  // Ausschnitt: nur so breit wie nötig, damit man auf dem Handy etwas lesen kann
  let links = 0, W = breit ? 160 : 120;
  if (breit) {
    const xs = p.flatMap(o => [o.x - o.rx - 9, o.x + o.rx + 9]), rand = (boss.umriss ?? []).flatMap(u => u.filter((_, i) => i % 2 === 0).map(x => x * 1.6)), um = l => [Math.min(...l), Math.max(...l)];
    let [a, b] = um([...xs, ...(scheibe ? [34, 126] : [])]);
    if (rand.length) { const [c, d] = um([a - 2, b + 2, ...rand]); if (d - c <= 118) [a, b] = [c, d]; }
    if (b - a < 100) { const m = (a + b) / 2; a = m - 50; b = m + 50; }
    links = Math.max(0, Math.min(a, 160 - (b - a))); W = Math.min(160, b - a);
  }
  // Symbole, die sich berühren, rücken auseinander. Der Boss bleibt stehen.
  const steht = p.filter(o => !o.boden), halte = o => { o.x = Math.max(links + o.rx + 1, Math.min(links + W - o.rx - 1, o.x)); o.y = Math.max(o.ry + 1, Math.min(H - o.ry - 1, o.y)); };
  p.forEach(halte);
  for (let n = 0; n < 30; n++) for (const [i, a] of steht.entries()) for (const b of steht.slice(i + 1)) {
    const dx = b.x - a.x, dy = b.y - a.y, ux = a.rx + b.rx + .8 - Math.abs(dx), uy = a.ry + b.ry + .8 - Math.abs(dy);
    if (ux <= .01 || uy <= .01) continue;
    const an = a.q.art === "boss" ? 0 : b.q.art === "boss" ? 1 : .5;
    if (ux < uy) { const v = dx < 0 ? -ux : ux; a.x -= v * an; b.x += v * (1 - an); } else { const v = dy < 0 ? -uy : uy; a.y -= v * an; b.y += v * (1 - an); }
    halte(a); halte(b);
  }
  // Schilder: nächster freier Platz, erst unter dem Symbol, dann drumherum
  const h1 = schrift * 1.08, eng = o => steht.filter(x => x !== o && Math.hypot(x.x - o.x, x.y - o.y) < 16).length;
  function lege(reihe) {
    const hart = steht.map(o => [o.x - o.rx, o.y - o.ry, o.x + o.rx, o.y + o.ry]), raus = []; let summe = 0;
    for (const o of reihe) {
      const z = zeilen(o.q.text), b = Math.max(...z.map(t => t.length)) * schrift * .5 + 1, h = z.length * h1; let best = null;
      const nimm = (x, y, extra) => {
        x = Math.max(links + 1, Math.min(links + W - b - 1, x)); y = Math.max(.8, Math.min(H - h - .8, y));
        const k = [x, y, x + b, y + h], wert = extra + hart.reduce((s, c) => s + deckt(k, c) * 20, 0) + p.reduce((s, c) => s + (c.boden && c !== o ? deckt(k, [c.x - c.rx, c.y - c.ry, c.x + c.rx, c.y + c.ry]) * .3 : 0), 0);
        if (!best || wert < best.wert) best = { wert, x, y, k };
      };
      if (o.boden) nimm(o.x - b / 2, o.y - h / 2, 0);
      [.7, 2.2, 4.5, 7.5].forEach((w, i) => {
        const e = (o.boden ? 12 : 1) + i * 9; nimm(o.x - b / 2, o.y + o.ry + w, e); nimm(o.x - b / 2, o.y - o.ry - w - h, e + 2); nimm(o.x + o.rx + w, o.y - h / 2, e + 3); nimm(o.x - o.rx - w - b, o.y - h / 2, e + 3.5);
        for (const s of [-1, 1]) { nimm(o.x - b / 2 + s * (b / 2 + o.rx) * .6, o.y + o.ry + w, e + 4); nimm(o.x - b / 2 + s * (b / 2 + o.rx) * .6, o.y - o.ry - w - h, e + 5); }
      });
      summe += best.wert; hart.push(best.k.map((w, i) => w + (i < 2 ? -.3 : .3)));
      raus.push(`<text x="${rund(best.x + b / 2)}" text-anchor="middle">${z.map((t, i) => `<tspan x="${rund(best.x + b / 2)}" y="${rund(best.y + h1 * (i + .8))}">${sicher(t)}</tspan>`).join("")}</text>`);
    }
    return { summe, raus };
  }
  // Wer zuerst dran ist, nimmt den anderen den Platz weg. Deshalb mehrere Reihenfolgen versuchen, immer dieselben.
  const mitText = p.filter(o => o.q.text), wuerfel = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(7);
  const reihen = [[...mitText].sort((a, b) => eng(b) - eng(a)), [...mitText].sort((a, b) => !!b.boden - !!a.boden), ...Array.from({ length: 40 }, () => mitText.map(o => [wuerfel(), o]).sort((a, b) => a[0] - b[0]).map(x => x[1]))];
  const schilder = reihen.map(lege).reduce((a, b) => b.summe < a.summe ? b : a).raus;
  const vieleck = (u, c) => `<polygon class="${c}" points="${u.map((w, i) => rund(i % 2 ? w * .9 : w * 1.6)).join(" ")}"/>`;
  // bild: gemalter Arenaboden, liegt genau auf unserem Umriss und ersetzt die Linien
  const raum = bild ? `<image href="${sicher(bild)}" x="0" y="0" width="${breit ? 160 : 120}" height="${H}" preserveAspectRatio="none"/>` : !breit ? (st.raum === "eckig" ? '<rect class="grund" x="3" y="3" width="114" height="94" rx="3"/>' : '<ellipse class="grund" cx="60" cy="50" rx="57" ry="47"/>')
    : (scheibe ? '<circle class="grund" cx="80" cy="45" r="44.4"/>' : "") + (boss.umriss ?? []).map(u => vieleck(u, "grund")).join("") + (boss.innen ?? []).map(u => vieleck(u, "innen")).join("");
  const wege = p.filter(o => o.q.nach).map(o => { const [x, y] = ort(o.q.nach.x ?? o.q.nach[0], o.q.nach.y ?? o.q.nach[1]); return `<path class="weg" marker-end="url(#spitze)" d="M${rund(o.x)} ${rund(o.y)}L${rund(x)} ${rund(y)}"/>`; }).join("");
  const symbol = o => o.boden ? `<circle class="boden ${o.q.art}" cx="${rund(o.x)}" cy="${rund(o.y)}" r="${rund(o.rx)}"/>` : o.z.map((z, i) => {
    const x = o.x + (i - (o.z.length - 1) / 2) * (o.r * 2 + .6), g = o.r * 1.36 / 24;
    return `<g class="punkt ${z.art}"><circle cx="${rund(x)}" cy="${rund(o.y)}" r="${o.r}"/>${z.zahl ? `<text class="zahl" x="${rund(x)}" y="${rund(o.y + o.r * .38)}" text-anchor="middle" style="font-size:${rund(o.r * 1.2)}px">${z.zahl}</text>`
      : BILD[z.art] ? `<path fill-rule="evenodd" transform="translate(${rund(x - 12 * g)} ${rund(o.y - 12 * g)}) scale(${g.toFixed(3)})" d="${BILD[z.art]}"/>` : ""}</g>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${rund(links)} 0 ${rund(W)} ${H}" role="img" aria-label="${sicher(titel || st.name)}">${wege ? '<defs><marker id="spitze" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L6 3L0 6z"/></marker></defs>' : ""}${raum}${p.filter(o => o.boden).map(symbol).join("")}${wege}${steht.map(symbol).join("")}${schilder.join("")}</svg>`;
}
