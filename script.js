/* ════════════════════════════════════════════════════════════════
   JAGALAN CLEAN WATCH — runtime
   ----------------------------------------------------------------
   Behaviour:
   1. Pick main image + incident time based on a 2-day rotation
      driven by daysSinceStart (PRD §8 Behavior Gambar Statis).
   2. Render detection bounding boxes (person / plate / object)
      with masked labels (Ghi***, AB **** XX) — privacy-safe.
   3. Render history list of 6 records, mark active = current.
   4. Run live HUD clocks (header + frame bottom) without
      faking sub-second telemetry.
   5. Pure vanilla JS, no deps, ~3KB minified.
   ════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ── CONFIG ─────────────────────────────────────────────────────
  const PROGRAM_START   = '2026-06-22';                // hari pertama deployment
  const ROTATION_PERIOD = 2;                            // ganti gambar tiap N hari
  const TOTAL_IMAGES    = 6;
  const INCIDENT_TIMES  = ['05:48', '21:14', '22:31', '06:12', '19:57', '23:05'];

  // Masked subjects — sengaja samar, ga personal (PRD §9 Privasi & Etika).
  // Format: 3 huruf depan + bintang. Plat: kode wilayah + bintang.
  const MASKED_NAMES   = ['Ghi***', 'War***', 'Pon***', 'Sup***', 'Edi***', 'Han***'];
  const MASKED_PLATES  = ['AB **** XX', 'AB **** ZS', 'AA **** GH', 'AB **** PT', 'AB **** RQ', 'AB **** WJ'];

  // Detection box positions in % of viewport (left, top, width, height).
  // Per-image so boxes hover over plausible "subject" zones.
  // Keep boxes inside 5%-95% to avoid edge clipping.
  const BOXES_BY_INDEX = [
    // image 0
    { person: { x: 38, y: 32, w: 18, h: 38 }, plate: { x: 60, y: 62, w: 14, h: 9 },  object: { x: 22, y: 64, w: 12, h: 14 } },
    // image 1
    { person: { x: 28, y: 28, w: 20, h: 42 }, plate: { x: 54, y: 66, w: 16, h: 10 }, object: { x: 70, y: 56, w: 14, h: 18 } },
    // image 2
    { person: { x: 48, y: 30, w: 18, h: 40 }, plate: { x: 22, y: 64, w: 14, h: 9 },  object: { x: 70, y: 60, w: 14, h: 16 } },
    // image 3
    { person: { x: 32, y: 26, w: 18, h: 44 }, plate: { x: 58, y: 70, w: 14, h: 9 },  object: { x: 18, y: 60, w: 12, h: 16 } },
    // image 4
    { person: { x: 42, y: 34, w: 18, h: 38 }, plate: { x: 64, y: 64, w: 14, h: 9 },  object: { x: 24, y: 62, w: 14, h: 16 } },
    // image 5
    { person: { x: 36, y: 30, w: 20, h: 40 }, plate: { x: 60, y: 68, w: 14, h: 9 },  object: { x: 70, y: 58, w: 12, h: 14 } },
  ];

  // History notes pool (rotated by index, no PII).
  const HISTORY_NOTES = [
    'Aktivitas mencurigakan di area rawan sampah.',
    'Subjek terdeteksi membawa kantong sampah di luar titik resmi.',
    'Pergerakan tidak biasa pada jam sepi.',
    'Aktivitas pelemparan objek ke tepi saluran.',
    'Subjek berhenti di titik larangan tanpa keperluan jelas.',
    'Aktivitas terdeteksi pada jam pemantauan malam.',
  ];

  // ── HELPERS ────────────────────────────────────────────────────
  const pad2 = (n) => String(n).padStart(2, '0');

  function daysSinceStart(now) {
    const start = new Date(PROGRAM_START + 'T00:00:00');
    const diffMs = now - start;
    return Math.max(0, Math.floor(diffMs / 86400000));
  }

  function formatDateID(d) {
    const months = ['JAN','FEB','MAR','APR','MEI','JUN','JUL','AGU','SEP','OKT','NOV','DES'];
    return `${pad2(d.getDate())} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  function formatTimeID(d) {
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())} WIB`;
  }

  function buildIncidentId(now, idx) {
    const yy = String(now.getFullYear()).slice(-2);
    const mm = pad2(now.getMonth() + 1);
    const dd = pad2(now.getDate());
    const seq = pad2(idx + 1);
    return `DET-${yy}${mm}${dd}-${seq}`;
  }

  function setBoxVars(el, box) {
    if (!el || !box) return;
    el.style.setProperty('--bx', box.x + '%');
    el.style.setProperty('--by', box.y + '%');
    el.style.setProperty('--bw', box.w + '%');
    el.style.setProperty('--bh', box.h + '%');
  }

  function randomConf(min, max) {
    // deterministic-ish but varied per image
    return (min + Math.random() * (max - min)).toFixed(2);
  }

  // ── INIT ───────────────────────────────────────────────────────
  function init() {
    const now = new Date();
    const days = daysSinceStart(now);
    const cycle = Math.floor(days / ROTATION_PERIOD);
    const activeIdx = cycle % TOTAL_IMAGES;

    // build records
    const records = [];
    for (let i = 0; i < TOTAL_IMAGES; i++) {
      records.push({
        id: `CW-${pad2(i + 1)}`,
        image: `assets/cctv-${pad2(i + 1)}.svg`,
        label: `Deteksi #${pad2(i + 1)}`,
        location: 'Titik Rawan Sampah — Jagalan',
        detectedAt: INCIDENT_TIMES[i],
        status: 'Terdokumentasi',
        note: HISTORY_NOTES[i],
        maskedName: MASKED_NAMES[i],
        maskedPlate: MASKED_PLATES[i],
      });
    }

    const active = records[activeIdx];

    // ── main frame ────────────────────────────────────────────────
    const mainImg = document.getElementById('main-image');
    if (mainImg) {
      mainImg.src = active.image;
      mainImg.alt = `Frame pemantauan visual ${active.label} — ${active.location}`;
    }

    document.getElementById('incident-id').textContent = `[ ${buildIncidentId(now, activeIdx)} ]`;
    document.getElementById('hud-date').textContent = formatDateID(now);
    document.getElementById('meta-time').textContent = `${active.detectedAt} WIB`;
    document.getElementById('meta-updated').textContent = formatDateID(now);

    // ── detection boxes ───────────────────────────────────────────
    const boxes = BOXES_BY_INDEX[activeIdx] || BOXES_BY_INDEX[0];
    const personEl = document.getElementById('detbox-person');
    const plateEl  = document.getElementById('detbox-plate');
    const objectEl = document.getElementById('detbox-object');

    setBoxVars(personEl, boxes.person);
    setBoxVars(plateEl,  boxes.plate);
    setBoxVars(objectEl, boxes.object);

    if (personEl) personEl.style.setProperty('--delay', '300ms');
    if (plateEl)  plateEl.style.setProperty('--delay', '550ms');
    if (objectEl) objectEl.style.setProperty('--delay', '780ms');

    // masked labels
    const maskedNameEl  = document.getElementById('masked-name');
    const maskedPlateEl = document.getElementById('masked-plate');
    if (maskedNameEl)  maskedNameEl.textContent  = active.maskedName;
    if (maskedPlateEl) maskedPlateEl.textContent = active.maskedPlate;

    // confidence values (purely cosmetic, fixed per image so reload doesn't jitter)
    const seedRand = (s) => {
      let x = (s + 1) * 9301 + 49297;
      return () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
    };
    const r = seedRand(activeIdx);
    document.getElementById('conf-person').textContent = (0.86 + r() * 0.10).toFixed(2);
    document.getElementById('conf-plate').textContent  = (0.78 + r() * 0.12).toFixed(2);
    document.getElementById('conf-object').textContent = (0.82 + r() * 0.13).toFixed(2);

    // ── history list ──────────────────────────────────────────────
    const list = document.getElementById('history-list');
    if (list) {
      list.innerHTML = '';
      records.forEach((rec, i) => {
        const isActive = (i === activeIdx);
        const li = document.createElement('li');
        li.className = 'history__item' + (isActive ? ' is-active' : '');
        li.setAttribute('aria-current', isActive ? 'true' : 'false');
        li.innerHTML = `
          <div class="history__thumb">
            <img src="${rec.image}" alt="Thumbnail ${rec.label}" loading="lazy" decoding="async" />
          </div>
          <div class="history__body">
            <span class="history__label">${rec.label}</span>
            <span class="history__note">${rec.note}</span>
          </div>
          <div class="history__side">
            <span class="history__time">${rec.detectedAt}</span>
            <span class="history__status">${isActive ? '◉ AKTIF' : '◯ ARSIP'}</span>
          </div>
        `;
        list.appendChild(li);
      });
    }

    // ── stats: pembaruan sistem (hari ke-N) ───────────────────────
    const cycleEl = document.getElementById('stat-cycle');
    if (cycleEl) cycleEl.textContent = String(cycle + 1).padStart(2, '0');

    // ── live clocks ───────────────────────────────────────────────
    const tickClocks = () => {
      const t = new Date();
      const tStr = formatTimeID(t);
      const tb = document.getElementById('topbar-time');
      const ht = document.getElementById('hud-time');
      if (tb) tb.textContent = tStr;
      if (ht) ht.textContent = tStr;
    };
    tickClocks();
    setInterval(tickClocks, 1000);
  }

  // run
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
