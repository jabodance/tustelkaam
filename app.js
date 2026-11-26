// Tustelkaam — prototipe tahap A
// Bidik kamera + model pengenal gambar di browser + rana menyala/redup
// untuk SATU benda yang dipilih + catatan uji yang bisa diunduh.
// Belum ada: tulis puisi, kamus, bank kalimat, engkol reset, album (tahap B).

import { BENDA, PENGALIH, POLA_PROMPT } from "./benda.js";

const PUSTAKA_BAWAAN = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2";
const SKALA_LOGIT = 100; // skala bawaan keluarga CLIP
const HALUS = 0.6; // bobot bingkai terbaru saat meratakan keyakinan antarbingkai
const UKURAN = 256; // sisi potongan persegi yang dikirim ke model
const KUNCI_SETELAN = "tustelkaam.a.setelan";
const KUNCI_CATATAN = "tustelkaam.a.catatan";

const $ = (id) => document.getElementById(id);
const el = {
  bidik: $("bidik"), video: $("video"), rana: $("rana"), bicara: $("bicara"), baca: $("baca"),
  nilai: $("nilai"), namaBenda: $("namaBenda"), persen: $("persen"), hitung: $("hitung"),
  lembarBenda: $("lembarBenda"), daftarBenda: $("daftarBenda"), lembarPanel: $("lembarPanel"),
  ambang: $("ambang"), ambangTeks: $("ambangTeks"), model: $("model"), dtype: $("dtype"),
  mesin: $("mesin"), infoModel: $("infoModel"), ringkasan: $("ringkasan"),
};

// ---------- Penyimpanan (boleh gagal, misalnya mode privat) ----------
function baca(kunci, bawaan) {
  try { const v = localStorage.getItem(kunci); return v ? JSON.parse(v) : bawaan; } catch { return bawaan; }
}
function tulis(kunci, nilai) {
  try { localStorage.setItem(kunci, JSON.stringify(nilai)); } catch { /* abaikan */ }
}

const setelan = Object.assign(
  { benda: "kursi", ambang: 40, model: "Xenova/mobileclip_s0", dtype: "q8", mesin: "wasm" },
  baca(KUNCI_SETELAN, {}),
);
if (!BENDA.some((b) => b.id === setelan.benda)) setelan.benda = "kursi";
let catatan = baca(KUNCI_CATATAN, []);

// ---------- Keadaan ----------
let tahap = "tidur"; // tidur | memuat | berburu | galat
let T = null; // pustaka transformers.js
let prosesor = null, modelGambar = null;
let label = []; // [{id, pengalih, vektor}]
let rata = null; // keyakinan yang sudah diratakan, sejajar dengan `label`
let terakhir = null; // hasil bingkai terakhir
let menungguNilai = -1; // indeks catatan yang belum dinilai ADA/TIDAK

const kanvas = document.createElement("canvas");
kanvas.width = kanvas.height = UKURAN;
const ktx = kanvas.getContext("2d", { willReadFrequently: true });

// ---------- Tampilan ----------
function bicara(teks) { el.bicara.textContent = teks; }
function persen(p) { return Math.round(p * 100) + "%"; }

function segarkanBenda() {
  el.namaBenda.textContent = setelan.benda;
  rata = null;
  terakhir = null;
  aturRana(false, 0);
  el.persen.textContent = "—";
}

function aturRana(menyala, nyala) {
  el.rana.classList.toggle("menyala", menyala);
  el.rana.style.setProperty("--nyala", nyala.toFixed(2));
  el.bidik.classList.toggle("terlihat", menyala);
}

function segarkanHitung() {
  el.hitung.textContent = String(catatan.length).padStart(2, "0");
}

function isiDaftarBenda() {
  el.daftarBenda.innerHTML = "";
  const jumlah = {};
  for (const c of catatan) jumlah[c.benda] = (jumlah[c.benda] || 0) + 1;
  for (const grup of ["Tempat", "Benda", "Alam", "Hewan"]) {
    const h = document.createElement("h3");
    h.textContent = grup;
    const wadah = document.createElement("div");
    wadah.className = "grup-benda";
    for (const b of BENDA.filter((x) => x.grup === grup)) {
      const t = document.createElement("button");
      t.textContent = b.id;
      if (jumlah[b.id]) {
        const s = document.createElement("small");
        s.textContent = jumlah[b.id];
        t.append(s);
      }
      if (b.id === setelan.benda) t.className = "aktif";
      t.onclick = () => {
        setelan.benda = b.id;
        tulis(KUNCI_SETELAN, setelan);
        segarkanBenda();
        el.lembarBenda.hidden = true;
        if (tahap === "berburu") bicara("Sekarang: " + b.id + ".");
      };
      wadah.append(t);
    }
    el.daftarBenda.append(h, wadah);
  }
}

function isiRingkasan() {
  if (!catatan.length) { el.ringkasan.innerHTML = '<p class="ket">Belum ada catatan.</p>'; return; }
  const r = {};
  for (const c of catatan) {
    const x = (r[c.benda] ||= { ada: 0, adaNyala: 0, tidak: 0, tidakNyala: 0, lain: 0 });
    const nyala = c.rana === "menyala";
    if (c.penilaian === "ada") { x.ada++; if (nyala) x.adaNyala++; }
    else if (c.penilaian === "tidak") { x.tidak++; if (nyala) x.tidakNyala++; }
    else x.lain++;
  }
  let html = "<table><tr><th>BENDA</th><th>ADA → MENYALA</th><th>TIDAK ADA → MENYALA</th><th>TAK DINILAI</th></tr>";
  for (const [benda, x] of Object.entries(r)) {
    html += `<tr><td>${benda}</td><td>${x.adaNyala}/${x.ada}</td><td>${x.tidakNyala}/${x.tidak}</td><td>${x.lain}</td></tr>`;
  }
  el.ringkasan.innerHTML = html + '</table><p class="ket">Kolom kedua sebaiknya mendekati penuh (benda ada, rana menyala). Kolom ketiga sebaiknya nol (benda tidak ada, rana tetap redup).</p>';
}

// ---------- Model ----------
function kemajuan(nama) {
  const berkas = {};
  return (p) => {
    if (p.status !== "progress" || !p.file || !p.total) return;
    berkas[p.file] = [p.loaded, p.total];
    let a = 0, b = 0;
    for (const [x, y] of Object.values(berkas)) { a += x; b += y; }
    bicara(`Mengunduh ${nama}… ${Math.round((a / b) * 100)}% dari ${(b / 1e6).toFixed(0)} MB`);
  };
}

function satuan(v) {
  let n = 0;
  for (const x of v) n += x * x;
  n = Math.sqrt(n) || 1;
  return v.map((x) => x / n);
}

async function muatModel() {
  const alamat = new URLSearchParams(location.search).get("lib") || PUSTAKA_BAWAAN;
  bicara("Mengambil pustaka…");
  T = await import(alamat);
  const pilihan = { dtype: setelan.dtype, device: setelan.mesin };

  // 1. Teks: dihitung sekali untuk semua label, lalu model teks dilepas.
  const tokenizer = await T.AutoTokenizer.from_pretrained(setelan.model);
  const modelTeks = await T.CLIPTextModelWithProjection.from_pretrained(setelan.model, {
    ...pilihan, progress_callback: kemajuan("pembaca kata"),
  });
  bicara("Menghafal 42 benda…");
  const semua = [
    ...BENDA.map((b) => ({ ...b, pengalih: false })),
    ...PENGALIH.map((b) => ({ ...b, pengalih: true })),
  ];
  label = [];
  for (const b of semua) {
    const masukan = tokenizer(b.prompt.map(POLA_PROMPT), { padding: "max_length", truncation: true });
    const { text_embeds } = await modelTeks(masukan);
    const baris = text_embeds.normalize().tolist();
    const rerata = baris[0].map((_, i) => baris.reduce((s, v) => s + v[i], 0) / baris.length);
    label.push({ id: b.id, pengalih: b.pengalih, vektor: satuan(rerata) });
    text_embeds.dispose?.();
  }
  await modelTeks.dispose?.();

  // 2. Gambar: dipakai terus-menerus.
  prosesor = await T.AutoProcessor.from_pretrained(setelan.model);
  modelGambar = await T.CLIPVisionModelWithProjection.from_pretrained(setelan.model, {
    ...pilihan, progress_callback: kemajuan("mata"),
  });
}

async function nyalakanKamera() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Browser ini tidak memberi akses kamera. Buka lewat https di Chrome atau Safari.");
  const aliran = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
  });
  el.video.srcObject = aliran;
  await el.video.play();
}

async function lihat() {
  const v = el.video;
  const sisi = Math.min(v.videoWidth, v.videoHeight);
  if (!sisi) return null;
  ktx.drawImage(v, (v.videoWidth - sisi) / 2, (v.videoHeight - sisi) / 2, sisi, sisi, 0, 0, UKURAN, UKURAN);
  const data = ktx.getImageData(0, 0, UKURAN, UKURAN);

  // terang rata-rata (0–255), untuk menandai bingkai yang terlalu gelap
  let terang = 0, n = 0;
  for (let i = 0; i < data.data.length; i += 64) {
    terang += 0.299 * data.data[i] + 0.587 * data.data[i + 1] + 0.114 * data.data[i + 2];
    n++;
  }
  terang = Math.round(terang / n);

  const mulai = performance.now();
  const gambar = new T.RawImage(data.data, UKURAN, UKURAN, 4).rgb();
  const masukan = await prosesor(gambar);
  const { image_embeds } = await modelGambar(masukan);
  const vek = image_embeds.normalize().tolist()[0];
  image_embeds.dispose?.();
  masukan.pixel_values?.dispose?.();
  const ms = Math.round(performance.now() - mulai);

  const mentah = T.softmax(label.map((l) => SKALA_LOGIT * T.dot(vek, l.vektor)));
  rata = rata ? rata.map((r, i) => (1 - HALUS) * r + HALUS * mentah[i]) : mentah;

  const urut = label.map((l, i) => ({ id: l.id, pengalih: l.pengalih, p: rata[i] })).sort((a, b) => b.p - a.p);
  const peringkat = urut.findIndex((u) => u.id === setelan.benda) + 1;
  const pBenda = urut[peringkat - 1].p;
  const menyala = peringkat === 1 && pBenda >= setelan.ambang / 100;
  return { urut, peringkat, pBenda, menyala, terang, ms };
}

async function putaran() {
  while (tahap === "berburu") {
    try {
      const h = await lihat();
      if (h) {
        terakhir = h;
        const ambang = setelan.ambang / 100;
        aturRana(h.menyala, h.menyala ? 1 : Math.min(1, h.pBenda / ambang) * 0.6);
        el.persen.textContent = persen(h.pBenda);
        el.baca.textContent =
          "kulihat: " + h.urut.slice(0, 3).map((u) => `${u.pengalih ? "(" + u.id + ")" : u.id} ${persen(u.p)}`).join(" · ") +
          ` · ${h.ms} ms` + (h.terang < 30 ? " · gelap" : "");
      }
    } catch (e) {
      console.error(e);
      el.baca.textContent = "galat saat melihat: " + e.message;
    }
    // beri napas ke browser supaya ketukan tetap tanggap
    await new Promise((r) => setTimeout(r, 30));
  }
}

async function bangun() {
  tahap = "memuat";
  try {
    bicara("Membuka mata…");
    await nyalakanKamera();
    await muatModel();
    tahap = "berburu";
    bicara("Cari: " + setelan.benda + ". Pencet rana untuk mencatat.");
    el.infoModel.textContent = `Terpasang: ${setelan.model} · ${setelan.dtype} · ${setelan.mesin}`;
    putaran();
  } catch (e) {
    console.error(e);
    tahap = "galat";
    const izin = e.name === "NotAllowedError" ? " Izinkan kamera di setelan browser, lalu muat ulang." : "";
    bicara("Gagal bangun: " + e.message + izin);
    el.baca.textContent = "Pencet rana untuk mencoba lagi. Kalau model gagal dimuat, coba ganti setelan di panel UJI.";
  }
}

// ---------- Catatan ----------
function catat() {
  const h = terakhir;
  const b = (i) => h.urut[i] || { id: "", p: 0 };
  catatan.push({
    waktu: new Date().toISOString(),
    model: setelan.model, dtype: setelan.dtype, mesin: setelan.mesin,
    benda: setelan.benda, ambang: setelan.ambang,
    rana: h.menyala ? "menyala" : "redup",
    yakin_benda: +h.pBenda.toFixed(4), peringkat_benda: h.peringkat,
    lihat1: b(0).id, yakin1: +b(0).p.toFixed(4),
    lihat2: b(1).id, yakin2: +b(1).p.toFixed(4),
    lihat3: b(2).id, yakin3: +b(2).p.toFixed(4),
    terang: h.terang, ms: h.ms, penilaian: "",
  });
  tulis(KUNCI_CATATAN, catatan);
  segarkanHitung();
  menungguNilai = catatan.length - 1;
  el.nilai.hidden = false;
}

function unduhCsv() {
  if (!catatan.length) { alertHalus("Belum ada catatan."); return; }
  const kolom = Object.keys(catatan[0]);
  const sel = (v) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const isi = [kolom.join(","), ...catatan.map((c) => kolom.map((k) => sel(c[k])).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob(["﻿" + isi], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "tustelkaam-uji-" + new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-") + ".csv";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function alertHalus(teks) { el.infoModel.textContent = teks; }

// ---------- Peristiwa ----------
el.rana.onclick = () => {
  if (tahap === "tidur" || tahap === "galat") { bangun(); return; }
  if (tahap !== "berburu" || !terakhir) return;
  catat();
  if (terakhir.menyala) {
    bicara("…Lumayan.");
  } else {
    navigator.vibrate?.(60);
    el.rana.classList.remove("tolak");
    void el.rana.offsetWidth;
    el.rana.classList.add("tolak");
    bicara("Tidak.");
  }
};

el.nilai.onclick = (e) => {
  const n = e.target.dataset?.nilai;
  if (!n || menungguNilai < 0) return;
  catatan[menungguNilai].penilaian = n;
  tulis(KUNCI_CATATAN, catatan);
  menungguNilai = -1;
  el.nilai.hidden = true;
  bicara("Tercatat. Cari: " + setelan.benda + ".");
};

$("pilihBenda").onclick = () => { isiDaftarBenda(); el.lembarBenda.hidden = false; };
$("bukaPanel").onclick = () => { isiRingkasan(); el.lembarPanel.hidden = false; };
for (const lembar of [el.lembarBenda, el.lembarPanel]) {
  lembar.onclick = (e) => { if (e.target === lembar || e.target.dataset?.tutup !== undefined) lembar.hidden = true; };
}

el.ambang.oninput = () => {
  setelan.ambang = +el.ambang.value;
  el.ambangTeks.textContent = setelan.ambang + "%";
  tulis(KUNCI_SETELAN, setelan);
};
$("terapkan").onclick = () => {
  setelan.model = el.model.value;
  setelan.dtype = el.dtype.value;
  setelan.mesin = el.mesin.value;
  tulis(KUNCI_SETELAN, setelan);
  location.reload();
};
$("unduh").onclick = unduhCsv;

let yakinHapus = 0;
$("hapus").onclick = (e) => {
  // pencet dua kali dalam 4 detik, seperti engkol ULANG nanti
  if (Date.now() - yakinHapus > 4000) {
    yakinHapus = Date.now();
    e.target.textContent = "Pencet sekali lagi untuk menghapus";
    setTimeout(() => { e.target.textContent = "Hapus semua catatan"; }, 4000);
    return;
  }
  catatan = [];
  tulis(KUNCI_CATATAN, catatan);
  menungguNilai = -1;
  el.nilai.hidden = true;
  yakinHapus = 0;
  e.target.textContent = "Hapus semua catatan";
  segarkanHitung();
  isiRingkasan();
};

// ---------- Mulai ----------
el.ambang.value = setelan.ambang;
el.ambangTeks.textContent = setelan.ambang + "%";
el.model.value = setelan.model;
el.dtype.value = setelan.dtype;
el.mesin.value = setelan.mesin;
segarkanBenda();
segarkanHitung();
