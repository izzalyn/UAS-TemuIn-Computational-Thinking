(function initScrollytellingHero() {
  const canvas = document.getElementById('dot-matrix-canvas');
  const heroSection = document.getElementById('top');
  const heroContent = document.getElementById('hero-content');
  if (!canvas || !heroSection) return;

  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let scrollProgress = 0; // 0 (atas) sampai 1 (selesai scroll hero)
  let time = 0;

  
  const LEFT_HAND_MAP = [
    '111111110000000000000000',
    '111111111111000000000000',
    '111111111111111110000000',
    '111111111111111111110000',
    '111111111111111111111110',
    '111111111111111111111111',
    '111111111111111111111000',
    '111111111111111111111100',
    '001111111111111111110000',
    '000011111111111111100000',
    '000000111111111110000000',
    '000000001111111000000000',
  ];

  const RIGHT_HAND_MAP = [
    '000000000000000011111111',
    '000000000000111111111111',
    '000000011111111111111111',
    '000011111111111111111111',
    '011111111111111111111111',
    '111111111111111111111111',
    '000111111111111111111111',
    '001111111111111111111111',
    '000011111111111111111100',
    '000001111111111111110000',
    '000000011111111111000000',
    '000000000111111100000000',
  ];

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function updateScroll() {
    const rect = heroSection.getBoundingClientRect();
    const maxScroll = Math.max(1, heroSection.offsetHeight - window.innerHeight);
    const scrolled = Math.min(Math.max(-rect.top, 0), maxScroll);
    scrollProgress = scrolled / maxScroll;

    if (heroContent) {
      heroContent.style.transform = `translateY(${-scrollProgress * 28}px)`;
    }
  }

  function drawHand(map, isLeft) {
    const rows = map.length;
    const cols = map[0].length;
    const spacingX = Math.max(11, Math.min(20, width / 56));
    const spacingY = spacingX * 1.15;
    const totalW = cols * spacingX;
    const totalH = rows * spacingY;

    
    const convergeOffset = scrollProgress * Math.min(width * 0.24, 190);
    const baseX = isLeft
      ? -totalW * 0.14 + convergeOffset
      : width - totalW * 0.86 - convergeOffset;
    const baseY = height * 0.56 - totalH * 0.35;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (map[r][c] !== '1') continue;

        const wave = Math.sin(time * 2.2 + c * 0.28 + r * 0.35) * 2.6;
        const x = baseX + c * spacingX;
        const y = baseY + r * spacingY + wave;

        
        const ratio = isLeft ? c / cols : 1 - c / cols;
        if (ratio > 0.78) {
          ctx.fillStyle = scrollProgress > 0.45 ? '#10b981' : '#f43f5e';
        } else if (ratio > 0.45) {
          ctx.fillStyle = '#4f46e5';
        } else {
          ctx.fillStyle = '#1f2937';
        }

        const radius = Math.max(2.1, spacingX * 0.16) * (0.85 + ratio * 0.35);
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function animate() {
    time += 0.02;
    ctx.clearRect(0, 0, width, height);
    drawHand(LEFT_HAND_MAP, true);
    drawHand(RIGHT_HAND_MAP, false);
    requestAnimationFrame(animate);
  }

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('scroll', updateScroll, { passive: true });
  resizeCanvas();
  updateScroll();
  animate();
})();

const HARI_LIST = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const HURUF_KODE = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const AVATAR_COLORS = [
  '#4f46e5',
  '#10b981',
  '#f43f5e',
  '#f59e0b',
  '#06b6d4',
  '#8b5cf6',
];

const state = {
  step: 1,
  namaKelompok: '',
  modeMeet: 'fleksibel',
  bukaDetailMeet: false,
  bukaFilterCari: false,
  catatanOffline: '',
  gmapsOffline: '',
  linkOnline: '',
  anggota: [
    { kode: 'PEMBUAT', nama: 'Anggota A', koordinator: true },
  ],
  setuju: false,
  kodeAnggotaAktif: 'PEMBUAT',
  jadwal: {},
  searchInput: {
    durasi: 60,
    jamMulai: '07:00',
    jamSelesai: '17:00',
    minPeserta: 2,
  },
  appliedSearch: {
    durasi: 60,
    jamMulai: '07:00',
    jamSelesai: '17:00',
    minPeserta: 2,
  },
  selectedResultIdx: 0,
  tersalin: false,
};

const headerEl = document.getElementById('app-header');
const mainEl = document.getElementById('app-main');
const stepperButtons = document.querySelectorAll('.stepper-item');
const stepperTrack = document.getElementById('stepper-track');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getAvatarColor(idx) {
  return AVATAR_COLORS[idx % AVATAR_COLORS.length];
}

function punyaUrl(teks) {
  return /(https?:\/\/[^\s]+)/.test(String(teks));
}

function rapikanLinkOnline(teks) {
  const bersih = String(teks).trim();
  if (!bersih) return '';
  if (/^(meet\.google\.com\/|zoom\.us\/|us\d+web\.zoom\.us\/|teams\.microsoft\.com\/)/i.test(bersih)) {
    return `https://${bersih}`;
  }
  return bersih;
}

function buatLinkGmaps(gmapsTeks) {
  const bersih = String(gmapsTeks).trim();
  if (!bersih) return '';
  if (punyaUrl(bersih)) {
    const match = bersih.match(/(https?:\/\/[^\s]+)/);
    return match ? match[0] : bersih;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(bersih)}`;
}

function renderPreviewGmapsHtml(gmapsTeks) {
  const bersih = String(gmapsTeks).trim();
  if (!bersih) return '';
  if (punyaUrl(bersih)) {
    const regexUrl = /(https?:\/\/[^\s]+)/g;
    return bersih
      .split(regexUrl)
      .map((part) => {
        if (/^https?:\/\//.test(part)) {
          const safeUrl = escapeHtml(part);
          return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="inline-link">${safeUrl}</a>`;
        }
        return escapeHtml(part);
      })
      .join('');
  }
  const gmapsUrl = escapeHtml(buatLinkGmaps(bersih));
  return `<a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer" class="inline-link">Buka "${escapeHtml(bersih)}" di Google Maps &nearr;</a>`;
}

function keMenit(jamStr) {
  const [jam, menit] = jamStr.split(':').map(Number);
  return jam * 60 + menit;
}

function keJamStr(totalMenit) {
  const jam = String(Math.floor(totalMenit / 60)).padStart(2, '0');
  const menit = String(totalMenit % 60).padStart(2, '0');
  return `${jam}:${menit}`;
}

function formatDurasiTeks(menit) {
  if (menit === 30) return '30 Menit';
  if (menit === 60) return '1 Jam';
  if (menit === 90) return '1,5 Jam';
  if (menit === 120) return '2 Jam';
  return `${menit} Menit`;
}

function labelModeMeet(mode) {
  if (mode === 'online') return 'Wajib Online';
  if (mode === 'offline') return 'Wajib Offline';
  return 'Online / Offline';
}

function inisialisasiJadwalAnggota() {
  const jadwalBaru = {};
  state.anggota.forEach((a) => {
    jadwalBaru[a.kode] = state.jadwal[a.kode] || {
      tanpaJadwal: false,
      blok: [
        {
          id: `blok-${a.kode}-1`,
          hari: 'Senin',
          mulai: '08:00',
          selesai: '10:00',
        },
      ],
    };
  });
  state.jadwal = jadwalBaru;
  if (!state.anggota.some((a) => a.kode === state.kodeAnggotaAktif)) {
    state.kodeAnggotaAktif = state.anggota[0]?.kode || '';
  }
}

function cekAnggotaPunyaError(kodeAnggota) {
  const info = state.jadwal[kodeAnggota];
  if (!info || info.tanpaJadwal) return false;
  return info.blok.some((b) => b.selesai <= b.mulai);
}

function cekSemuaJadwalError() {
  return state.anggota.some((a) => cekAnggotaPunyaError(a.kode));
}

function sinkronkanMinPeserta() {
  const maks = Math.max(2, state.anggota.length);
  if (state.searchInput.minPeserta > maks) state.searchInput.minPeserta = maks;
  if (state.searchInput.minPeserta < 2) state.searchInput.minPeserta = 2;
  state.appliedSearch.minPeserta = Math.min(state.appliedSearch.minPeserta, maks);
}

function renderHeader() {
  headerEl.innerHTML = `
    <h3 class="app-title">TemuIn</h3>
    <span class="app-badge">Langkah ${state.step} dari 3</span>
  `;
}

function renderStepper() {
  if (stepperTrack) {
    stepperTrack.style.transform = `translateX(${(state.step - 1) * 100}%)`;
  }
  stepperButtons.forEach((btn) => {
    const stepTarget = Number(btn.dataset.step);
    btn.classList.toggle('active', stepTarget === state.step);
  });
}

function pindahLangkah(targetStep) {
  if (targetStep === 1) {
    state.step = 1;
    renderApp();
    return;
  }
  if (state.anggota.length < 2 || !state.setuju) return;
  if (targetStep === 2) {
    inisialisasiJadwalAnggota();
    state.step = 2;
    renderApp();
    return;
  }
  if (targetStep === 3) {
    inisialisasiJadwalAnggota();
    if (cekSemuaJadwalError()) return;
    sinkronkanMinPeserta();
    state.appliedSearch = { ...state.searchInput };
    state.selectedResultIdx = 0;
    state.step = 3;
    renderApp();
  }
}

function renderLayar1() {
  const bisaLanjut = state.anggota.length >= 2 && state.setuju;
  const pesanBantuan =
    state.anggota.length < 2
      ? 'Tambahkan minimal 1 teman lagi untuk lanjut'
      : 'Centang persetujuan di atas untuk lanjut';

  const tampilOffline = state.modeMeet === 'offline' || state.modeMeet === 'fleksibel';
  const tampilOnline = state.modeMeet === 'online' || state.modeMeet === 'fleksibel';
  const adaDetailIsi = Boolean(
    state.catatanOffline.trim() || state.gmapsOffline.trim() || state.linkOnline.trim()
  );
  const tampilBoxDetail = state.bukaDetailMeet || adaDetailIsi;

  const listAnggotaHtml = state.anggota
    .map((a, idx) => {
      const inisial = escapeHtml(a.nama.trim().charAt(0).toUpperCase() || 'A');
      const bgAvatar = getAvatarColor(idx);
      if (a.koordinator) {
        return `
          <li class="member-item stagger-item" style="--i: ${idx};">
            <div class="member-info">
              <span class="member-avatar" style="background: ${bgAvatar};">${inisial}</span>
              <div>
                <span class="member-name" id="creator-name-display" title="Klik untuk ganti nama" style="cursor: pointer;">
                  ${escapeHtml(a.nama)}
                </span>
                <span class="badge-role" style="margin-left: 6px;">Anda</span>
              </div>
            </div>
            <span class="member-lock">Pembuat</span>
          </li>
        `;
      }
      return `
        <li class="member-item stagger-item" style="--i: ${idx};">
          <div class="member-info">
            <span class="member-avatar" style="background: ${bgAvatar};">${inisial}</span>
            <span class="member-name">${escapeHtml(a.nama)}</span>
          </div>
          <button type="button" class="btn-delete-text" data-hapus-kode="${escapeHtml(a.kode)}">
            Hapus
          </button>
        </li>
      `;
    })
    .join('');

  mainEl.innerHTML = `
    <section class="screen-enter">
      <h2 class="page-title">Siapa aja yang ikut?</h2>
      <p class="page-desc">
        Masukkan anggota kelompokmu dulu, nanti kita cari jam kosong barengnya.
      </p>

      <form class="card" id="form-anggota" style="margin-top: 18px;">
        <div class="form-group">
          <label class="form-label" for="input-nama-kelompok">
            Nama Kelompok <span style="font-weight: 500; color: var(--ink-muted);">(opsional)</span>
          </label>
          <input
            type="text"
            id="input-nama-kelompok"
            class="form-input"
            value="${escapeHtml(state.namaKelompok)}"
            placeholder="Misal: Kelompok Tugas Akhir"
          />
        </div>

        <div class="form-group">
          <label class="form-label">Mau ketemu di mana?</label>
          <div class="mode-grid">
            <button type="button" class="mode-option ${state.modeMeet === 'fleksibel' ? 'active' : ''}" data-mode="fleksibel">
              Fleksibel
            </button>
            <button type="button" class="mode-option ${state.modeMeet === 'online' ? 'active' : ''}" data-mode="online">
              Online
            </button>
            <button type="button" class="mode-option ${state.modeMeet === 'offline' ? 'active' : ''}" data-mode="offline">
              Offline
            </button>
          </div>

          <button
            type="button"
            id="btn-toggle-detail-meet"
            class="btn btn-outline btn-xs"
            style="margin-top: 10px; justify-content: space-between;"
          >
            <span>${tampilBoxDetail ? 'Sembunyikan detail lokasi / link' : '+ Tambah lokasi / link meet (opsional)'}</span>
            <span>${tampilBoxDetail ? '▴' : '▾'}</span>
          </button>

          ${
            tampilBoxDetail
              ? `<div class="meet-detail-box">
                  ${
                    tampilOffline
                      ? `<div style="margin-bottom: ${tampilOnline ? '12px' : '0'};">
                          <div style="margin-bottom: 10px;">
                            <label class="form-label-sm" for="input-catatan-offline">
                              Catatan Tempat (Offline)
                            </label>
                            <input
                              type="text"
                              id="input-catatan-offline"
                              class="form-input"
                              style="background-color: #ffffff;"
                              value="${escapeHtml(state.catatanOffline)}"
                              placeholder="Contoh: Perpus FST Lt. 2 / Kantin"
                            />
                          </div>

                          <div>
                            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
                              <label class="form-label-sm" for="input-gmaps-offline" style="margin-bottom: 0;">
                                Link / Alamat Google Maps
                              </label>
                              <a href="https://maps.google.com" target="_blank" rel="noopener noreferrer" class="inline-link" style="font-size: 12px;">
                                Buka GMaps &nearr;
                              </a>
                            </div>
                            <input
                              type="text"
                              id="input-gmaps-offline"
                              class="form-input"
                              style="background-color: #ffffff;"
                              value="${escapeHtml(state.gmapsOffline)}"
                              placeholder="Tempel link GMaps atau alamat..."
                            />
                            <div id="preview-gmaps-step1" class="link-preview-box" style="display: ${state.gmapsOffline.trim() ? 'block' : 'none'};">
                              ${renderPreviewGmapsHtml(state.gmapsOffline)}
                            </div>
                          </div>
                        </div>`
                      : ''
                  }

                  ${
                    tampilOnline
                      ? `<div>
                          <label class="form-label-sm" for="input-link-online">
                            Link / Kode Meeting (Online)
                          </label>
                          <input
                            type="text"
                            id="input-link-online"
                            class="form-input"
                            style="background-color: #ffffff;"
                            value="${escapeHtml(state.linkOnline)}"
                            placeholder="Contoh: meet.google.com/abc-defg-hij"
                          />
                          <div class="meet-quick-actions">
                            <button type="button" id="btn-gen-gmeet" class="btn btn-soft btn-xs">
                              + Buat GMeet
                            </button>
                            <button type="button" id="btn-gen-zoom" class="btn btn-outline btn-xs">
                              + Buka Zoom
                            </button>
                          </div>
                        </div>`
                      : ''
                  }
                </div>`
              : ''
          }
        </div>

        <div class="form-group">
          <label class="form-label" for="input-rekan-belajar">
            Tambah Teman Kelompok
          </label>
          <input
            type="text"
            id="input-rekan-belajar"
            class="form-input"
            placeholder="Ketik nama teman..."
          />
          <p class="form-hint">Minimal 2 orang (termasuk kamu).</p>
        </div>
        <button
          type="submit"
          id="btn-tambah-anggota"
          class="btn btn-soft"
          disabled
        >
          + Tambah Anggota
        </button>
      </form>

      <div class="section-header">
        <span class="section-title">Anggota Terdaftar</span>
        <span class="badge-count">${state.anggota.length} orang</span>
      </div>
      <ul class="member-list">
        ${listAnggotaHtml}
      </ul>

      <label class="checkbox-row">
        <input
          type="checkbox"
          id="check-persetujuan"
          ${state.setuju ? 'checked' : ''}
        />
        <span>
          Jadwal dipakai khusus untuk mencari waktu temu kelompok ini.
        </span>
      </label>

      <button
        type="button"
        id="btn-lanjut-step1"
        class="btn btn-primary"
        style="margin-top: 18px;"
        ${bisaLanjut ? '' : 'disabled'}
      >
        Lanjut Atur Jadwal &rarr;
      </button>
      ${!bisaLanjut ? `<p class="helper-note">${pesanBantuan}</p>` : ''}
    </section>
  `;

  document.getElementById('input-nama-kelompok').addEventListener('input', (e) => {
    state.namaKelompok = e.target.value;
  });

  mainEl.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.modeMeet = btn.dataset.mode;
      renderLayar1();
    });
  });

  document.getElementById('btn-toggle-detail-meet').addEventListener('click', () => {
    state.bukaDetailMeet = !state.bukaDetailMeet;
    renderLayar1();
  });

  const inputCatatanOffline = document.getElementById('input-catatan-offline');
  if (inputCatatanOffline) {
    inputCatatanOffline.addEventListener('input', (e) => {
      state.catatanOffline = e.target.value;
    });
  }

  const inputGmapsOffline = document.getElementById('input-gmaps-offline');
  const previewGmaps1 = document.getElementById('preview-gmaps-step1');
  if (inputGmapsOffline && previewGmaps1) {
    inputGmapsOffline.addEventListener('input', (e) => {
      state.gmapsOffline = e.target.value;
      if (state.gmapsOffline.trim()) {
        previewGmaps1.style.display = 'block';
        previewGmaps1.innerHTML = renderPreviewGmapsHtml(state.gmapsOffline);
      } else {
        previewGmaps1.style.display = 'none';
      }
    });
  }

  const inputLink = document.getElementById('input-link-online');
  if (inputLink) {
    inputLink.addEventListener('input', (e) => {
      state.linkOnline = e.target.value;
    });
  }

  const btnGmeet = document.getElementById('btn-gen-gmeet');
  if (btnGmeet) {
    btnGmeet.addEventListener('click', () => {
      window.open('https://meet.google.com/new', '_blank', 'noopener');
      if (!state.linkOnline.trim()) {
        state.linkOnline = 'https://meet.google.com/new';
        renderLayar1();
      }
    });
  }

  const btnZoom = document.getElementById('btn-gen-zoom');
  if (btnZoom) {
    btnZoom.addEventListener('click', () => {
      window.open('https://zoom.us/start/videomeeting', '_blank', 'noopener');
      if (!state.linkOnline.trim()) {
        state.linkOnline = 'https://zoom.us/start/videomeeting';
        renderLayar1();
      }
    });
  }

  const inputRekan = document.getElementById('input-rekan-belajar');
  const btnTambah = document.getElementById('btn-tambah-anggota');
  inputRekan.addEventListener('input', (e) => {
    btnTambah.disabled = e.target.value.trim().length === 0;
  });

  document.getElementById('form-anggota').addEventListener('submit', (e) => {
    e.preventDefault();
    const namaTrim = inputRekan.value.trim();
    if (!namaTrim) return;
    state.anggota.push({
      kode: `ANGGOTA-${Date.now()}`,
      nama: namaTrim,
      koordinator: false,
    });
    renderLayar1();
    document.getElementById('input-rekan-belajar')?.focus();
  });

  mainEl.querySelectorAll('[data-hapus-kode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kodeTarget = btn.dataset.hapusKode;
      state.anggota = state.anggota.filter((item) => item.kode !== kodeTarget);
      delete state.jadwal[kodeTarget];
      renderLayar1();
    });
  });

  const creatorDisplay = document.getElementById('creator-name-display');
  if (creatorDisplay) {
    creatorDisplay.addEventListener('click', () => {
      const pembuat = state.anggota.find((a) => a.koordinator);
      const namaBaru = prompt('Ubah nama Anda:', pembuat.nama);
      if (namaBaru && namaBaru.trim()) {
        pembuat.nama = namaBaru.trim();
        renderLayar1();
      }
    });
  }

  document.getElementById('check-persetujuan').addEventListener('change', (e) => {
    state.setuju = e.target.checked;
    renderLayar1();
  });

  document.getElementById('btn-lanjut-step1').addEventListener('click', () => {
    pindahLangkah(2);
  });
}

function renderLayar2() {
  const anggotaAktif =
    state.anggota.find((a) => a.kode === state.kodeAnggotaAktif) || state.anggota[0];
  const dataJadwal = state.jadwal[anggotaAktif.kode] || {
    tanpaJadwal: false,
    blok: [],
  };
  const adaErrorGlobal = cekSemuaJadwalError();

  const tabsHtml = state.anggota
    .map((a, idx) => {
      const isAktif = a.kode === anggotaAktif.kode;
      const isError = cekAnggotaPunyaError(a.kode);
      const huruf = HURUF_KODE[idx] || `${idx + 1}`;
      const classes = ['member-tab'];
      if (isAktif) classes.push('active');
      else if (isError) classes.push('has-error');
      return `
        <button
          type="button"
          class="${classes.join(' ')}"
          data-tab-kode="${escapeHtml(a.kode)}"
        >
          <span>${huruf} &bull; ${escapeHtml(a.nama)}</span>
        </button>
      `;
    })
    .join('');

  let daftarBlokHtml = '';
  if (dataJadwal.tanpaJadwal) {
    daftarBlokHtml = `
      <div class="card stagger-item" style="text-align: center; border-style: dashed; background-color: var(--mint-soft); border-color: var(--mint-border); color: var(--mint-dark); font-weight: 600;">
        <strong>${escapeHtml(anggotaAktif.nama)}</strong> luang penuh dan siap ikut kapan saja!
      </div>
    `;
  } else if (dataJadwal.blok.length === 0) {
    daftarBlokHtml = `
      <div class="card stagger-item" style="text-align: center; border-style: dashed; color: var(--ink-muted);">
        Belum ada jam sibuk. Klik <strong>+ Tambah Jam Sibuk</strong> kalau ada kelas/kegiatan.
      </div>
    `;
  } else {
    daftarBlokHtml = dataJadwal.blok
      .map((b, i) => {
        const isError = b.selesai <= b.mulai;
        const opsiHari = HARI_LIST.map(
          (h) => `<option value="${h}" ${b.hari === h ? 'selected' : ''}>${h}</option>`
        ).join('');
        return `
          <div class="schedule-card stagger-item" style="--i: ${i};" data-blok-id="${escapeHtml(b.id)}">
            <div class="schedule-grid">
              <label class="form-label-sm" style="margin-bottom: 0;">
                Hari
                <select class="schedule-select" data-field="hari">
                  ${opsiHari}
                </select>
              </label>
              <label class="form-label-sm" style="margin-bottom: 0;">
                Mulai
                <input
                  type="time"
                  class="time-input ${isError ? 'is-error' : ''}"
                  data-field="mulai"
                  value="${escapeHtml(b.mulai)}"
                />
              </label>
              <label class="form-label-sm" style="margin-bottom: 0;">
                Selesai
                <input
                  type="time"
                  class="time-input ${isError ? 'is-error' : ''}"
                  data-field="selesai"
                  value="${escapeHtml(b.selesai)}"
                />
              </label>
              <button
                type="button"
                class="btn-icon-trash"
                data-hapus-blok="${escapeHtml(b.id)}"
                aria-label="Hapus jadwal"
                title="Hapus jadwal"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" width="18" height="18">
                  <path fill-rule="evenodd" d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 10.23 1.482l.149-.022.841 10.518A2.75 2.75 0 007.596 19h4.807a2.75 2.75 0 002.742-2.53l.841-10.52.149.023a.75.75 0 00.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4zM8.58 7.72a.75.75 0 00-1.5.06l.3 7.5a.75.75 0 101.5-.06l-.3-7.5zm4.34.06a.75.75 0 10-1.5-.06l-.3 7.5a.75.75 0 101.5.06l.3-7.5z" clip-rule="evenodd" />
                </svg>
              </button>
            </div>
            ${
              isError
                ? `<p class="error-message">
                    <span>Jam mulai harus lebih awal dari jam selesai.</span>
                  </p>`
                : ''
            }
          </div>
        `;
      })
      .join('');
  }

  mainEl.innerHTML = `
    <section class="screen-enter">
      <h2 class="page-title">Kapan aja sibuknya?</h2>
      <p class="page-desc">
        Pilih nama anggota lalu masukkan jam yang <strong>tidak bisa</strong>. Sisanya otomatis dianggap kosong.
      </p>

      <div class="card" style="margin-top: 18px;">
        <p class="form-label-sm" style="margin-bottom: 10px;">Pilih Anggota:</p>
        <div class="member-tabs">
          ${tabsHtml}
        </div>
      </div>

      <div class="section-header">
        <span class="section-title">Jadwal Sibuk ${escapeHtml(anggotaAktif.nama)}</span>
      </div>

      <div class="schedule-list">
        ${daftarBlokHtml}
      </div>

      ${
        !dataJadwal.tanpaJadwal
          ? `<button type="button" id="btn-tambah-jadwal" class="btn btn-soft" style="margin-top: 12px;">
              + Tambah Jam Sibuk
            </button>`
          : ''
      }

      <label class="checkbox-row">
        <input
          type="checkbox"
          id="check-tanpa-jadwal"
          ${dataJadwal.tanpaJadwal ? 'checked' : ''}
        />
        <span><strong>${escapeHtml(anggotaAktif.nama)}</strong> bebas kapan saja (tidak ada jam sibuk)</span>
      </label>

      <div class="btn-group-2">
        <button type="button" id="btn-kembali-step2" class="btn btn-outline">
          &larr; Kembali
        </button>
        <button
          type="button"
          id="btn-lanjut-step2"
          class="btn btn-primary"
          ${adaErrorGlobal ? 'disabled' : ''}
        >
          Lihat Hasil &rarr;
        </button>
      </div>
    </section>
  `;

  mainEl.querySelectorAll('[data-tab-kode]').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.kodeAnggotaAktif = tab.dataset.tabKode;
      renderLayar2();
    });
  });

  mainEl.querySelectorAll('.schedule-card').forEach((card) => {
    const idBlok = card.dataset.blokId;
    card.querySelectorAll('[data-field]').forEach((input) => {
      input.addEventListener('change', (e) => {
        const field = e.target.dataset.field;
        const val = e.target.value;
        const blokTarget = dataJadwal.blok.find((b) => b.id === idBlok);
        if (blokTarget) {
          blokTarget[field] = val;
          renderLayar2();
        }
      });
    });
  });

  mainEl.querySelectorAll('[data-hapus-blok]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idBlok = btn.dataset.hapusBlok;
      dataJadwal.blok = dataJadwal.blok.filter((b) => b.id !== idBlok);
      renderLayar2();
    });
  });

  const btnTambahJadwal = document.getElementById('btn-tambah-jadwal');
  if (btnTambahJadwal) {
    btnTambahJadwal.addEventListener('click', () => {
      dataJadwal.tanpaJadwal = false;
      dataJadwal.blok.push({
        id: `blok-${Date.now()}-${Math.random()}`,
        hari: 'Senin',
        mulai: '13:00',
        selesai: '15:00',
      });
      renderLayar2();
    });
  }

  document.getElementById('check-tanpa-jadwal').addEventListener('change', (e) => {
    dataJadwal.tanpaJadwal = e.target.checked;
    renderLayar2();
  });

  document.getElementById('btn-kembali-step2').addEventListener('click', () => {
    pindahLangkah(1);
  });

  document.getElementById('btn-lanjut-step2').addEventListener('click', () => {
    pindahLangkah(3);
  });
}

function hitungRekomendasi() {
  const { durasi, jamMulai, jamSelesai, minPeserta } = state.appliedSearch;
  const startMin = keMenit(jamMulai);
  const endMin = keMenit(jamSelesai);
  if (endMin <= startMin || state.anggota.length === 0) return [];

  const kandidat = [];
  HARI_LIST.forEach((hari, idxHari) => {
    for (let t = startMin; t + durasi <= endMin; t += 30) {
      const slotStart = t;
      const slotEnd = t + durasi;
      const hadir = [];
      const tidakHadir = [];
      state.anggota.forEach((a) => {
        const info = state.jadwal[a.kode];
        if (!info || info.tanpaJadwal) {
          hadir.push(a.nama);
          return;
        }
        const bentrok = info.blok.some((b) => {
          if (b.hari !== hari) return false;
          const bStart = keMenit(b.mulai);
          const bEnd = keMenit(b.selesai);
          return slotStart < bEnd && slotEnd > bStart;
        });
        if (bentrok) tidakHadir.push(a.nama);
        else hadir.push(a.nama);
      });

      if (hadir.length >= minPeserta) {
        kandidat.push({
          hari,
          idxHari,
          slotStart,
          slotTeks: `${hari}, ${keJamStr(slotStart)}–${keJamStr(slotEnd)}`,
          hadir,
          tidakHadir,
          jumlahHadir: hadir.length,
        });
      }
    }
  });

  kandidat.sort((a, b) => {
    if (b.jumlahHadir !== a.jumlahHadir) return b.jumlahHadir - a.jumlahHadir;
    if (a.idxHari !== b.idxHari) return a.idxHari - b.idxHari;
    return a.slotStart - b.slotStart;
  });

  const teratas = [];
  for (const item of kandidat) {
    const bertumpuk = teratas.some(
      (terpilih) =>
        terpilih.hari === item.hari &&
        Math.abs(terpilih.slotStart - item.slotStart) < durasi
    );
    if (!bertumpuk) teratas.push(item);
    if (teratas.length === 3) break;
  }

  return teratas.map((item, idx) => ({
    ...item,
    label: idx === 0 ? 'Paling Pas' : `Alternatif ${idx}`,
    jumlahTeks: `${item.jumlahHadir}/${state.anggota.length} hadir`,
  }));
}

function renderLayar3() {
  const rekomendasi = hitungRekomendasi();
  const tampilOffline = state.modeMeet === 'offline' || state.modeMeet === 'fleksibel';
  const tampilOnline = state.modeMeet === 'online' || state.modeMeet === 'fleksibel';

  let daftarKartuHtml = '';
  if (rekomendasi.length === 0) {
    daftarKartuHtml = `
      <div class="card stagger-item" style="text-align: center; border-style: dashed; background-color: #fffbeb; border-color: #fde68a; color: #92400e;">
        Belum ketemu jam yang cocok. Coba ubah filter durasi atau minimal peserta di bawah ya!
      </div>
    `;
  } else {
    daftarKartuHtml = rekomendasi
      .map((r, idx) => {
        const isSelected = idx === state.selectedResultIdx;
        const badgeHtml =
          idx === 0
            ? `<span class="badge-best">${r.label}</span>`
            : `<span class="badge-alt">${r.label}</span>`;
        const checkHtml = isSelected
          ? `<span class="check-circle checked">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" width="15" height="15">
                <path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd" />
              </svg>
            </span>`
          : `<span class="check-circle"></span>`;
        const tidakHadirHtml =
          r.tidakHadir.length > 0
            ? `<div class="attendance-row attendance-divider">
                <span class="attendance-absent">Berhalangan: ${r.tidakHadir.map(escapeHtml).join(', ')}</span>
              </div>`
            : '';

        return `
          <div
            class="result-card stagger-item ${isSelected ? 'selected' : ''}"
            style="--i: ${idx};"
            data-result-idx="${idx}"
            role="button"
            tabindex="0"
          >
            <div class="result-card-top">
              ${badgeHtml}
              ${checkHtml}
            </div>
            <p class="result-time">${r.slotTeks}</p>
            <div class="attendance-box">
              <div class="attendance-row">
                <span class="attendance-present">Bisa: ${r.hadir.map(escapeHtml).join(', ')}</span>
                <span class="attendance-meta">${r.jumlahTeks}</span>
              </div>
              ${tidakHadirHtml}
            </div>
          </div>
        `;
      })
      .join('');
  }

  mainEl.innerHTML = `
    <section class="screen-enter">
      <h2 class="page-title">Rekomendasi Waktu Temu</h2>
      <p class="page-desc">
        Pilih salah satu jadwal di bawah, lalu langsung bagikan ke grup kamu.
      </p>

      <div class="result-list">
        ${daftarKartuHtml}
      </div>

      <div class="card" style="margin-top: 16px;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
          <span class="section-title">Lokasi & Link Meet</span>
          <span class="badge-mode">${labelModeMeet(state.modeMeet)}</span>
        </div>

        ${
          tampilOffline
            ? `<div style="margin-bottom: ${tampilOnline ? '12px' : '0'};">
                <div style="margin-bottom: 10px;">
                  <label class="form-label-sm" for="result-catatan-offline">Catatan Tempat (Offline)</label>
                  <input
                    type="text"
                    id="result-catatan-offline"
                    class="form-input"
                    value="${escapeHtml(state.catatanOffline)}"
                    placeholder="Contoh: Perpus FST Lt. 2"
                  />
                </div>
                <div>
                  <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
                    <label class="form-label-sm" for="result-gmaps-offline" style="margin-bottom: 0;">Link / Alamat GMaps</label>
                    <a href="https://maps.google.com" target="_blank" rel="noopener noreferrer" class="inline-link" style="font-size: 12px;">
                      Cari di GMaps &nearr;
                    </a>
                  </div>
                  <input
                    type="text"
                    id="result-gmaps-offline"
                    class="form-input"
                    value="${escapeHtml(state.gmapsOffline)}"
                    placeholder="Tempel link GMaps atau alamat..."
                  />
                  <div id="preview-gmaps-step3" class="link-preview-box" style="display: ${state.gmapsOffline.trim() ? 'block' : 'none'};">
                    ${renderPreviewGmapsHtml(state.gmapsOffline)}
                  </div>
                </div>
              </div>`
            : ''
        }

        ${
          tampilOnline
            ? `<div>
                <label class="form-label-sm" for="result-link-online">Link / Kode Meeting (Online)</label>
                <input
                  type="text"
                  id="result-link-online"
                  class="form-input"
                  value="${escapeHtml(state.linkOnline)}"
                  placeholder="Contoh: meet.google.com/abc-defg-hij"
                />
                <div class="meet-quick-actions">
                  <button type="button" id="result-btn-gmeet" class="btn btn-soft btn-xs">
                    + Buat GMeet
                  </button>
                  <button type="button" id="result-btn-zoom" class="btn btn-outline btn-xs">
                    + Buka Zoom
                  </button>
                </div>
              </div>`
            : ''
        }
      </div>

      <button type="button" id="btn-toggle-filter" class="filter-toggle-btn">
        <span>Atur Durasi & Filter (${formatDurasiTeks(state.appliedSearch.durasi)}, min. ${state.appliedSearch.minPeserta} orang)</span>
        <span>${state.bukaFilterCari ? '▴' : '▾'}</span>
      </button>

      ${
        state.bukaFilterCari
          ? `<div class="card" style="margin-top: 10px; animation: popIn 0.35s var(--spring) both;">
              <div class="form-group">
                <label class="form-label-sm" for="select-durasi">Durasi Pertemuan</label>
                <select id="select-durasi" class="form-select">
                  <option value="30" ${state.searchInput.durasi === 30 ? 'selected' : ''}>30 Menit</option>
                  <option value="60" ${state.searchInput.durasi === 60 ? 'selected' : ''}>1 Jam</option>
                  <option value="90" ${state.searchInput.durasi === 90 ? 'selected' : ''}>1,5 Jam</option>
                  <option value="120" ${state.searchInput.durasi === 120 ? 'selected' : ''}>2 Jam</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label-sm">Rentang Jam</label>
                <div class="time-range-grid">
                  <input type="time" id="input-range-start" class="form-input" value="${escapeHtml(state.searchInput.jamMulai)}" />
                  <input type="time" id="input-range-end" class="form-input" value="${escapeHtml(state.searchInput.jamSelesai)}" />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label-sm">Minimal Peserta Hadir</label>
                <div class="stepper-control">
                  <span class="stepper-value">${state.searchInput.minPeserta} Orang</span>
                  <div class="stepper-actions">
                    <button type="button" id="btn-min-minus" class="stepper-btn" ${state.searchInput.minPeserta <= 2 ? 'disabled' : ''}>&minus;</button>
                    <button type="button" id="btn-min-plus" class="stepper-btn" ${state.searchInput.minPeserta >= state.anggota.length ? 'disabled' : ''}>+</button>
                  </div>
                </div>
              </div>
              <button type="button" id="btn-cari-waktu" class="btn btn-soft">
                Terapkan Filter
              </button>
            </div>`
          : ''
      }

      <button
        type="button"
        id="btn-salin-hasil"
        class="btn btn-primary"
        style="margin-top: 18px; ${state.tersalin ? 'background: #059669;' : ''}"
        ${rekomendasi.length === 0 ? 'disabled' : ''}
      >
        <span>${state.tersalin ? '✓ Tersalin! Siap Paste ke manapun' : 'Salin Hasil'}</span>
      </button>

      <button
        type="button"
        id="btn-ulangi"
        class="btn btn-secondary"
        style="margin-top: 10px;"
      >
        Mulai Ulang
      </button>
    </section>
  `;

  const resCatatanOffline = document.getElementById('result-catatan-offline');
  if (resCatatanOffline) {
    resCatatanOffline.addEventListener('input', (e) => {
      state.catatanOffline = e.target.value;
    });
  }

  const resGmapsOffline = document.getElementById('result-gmaps-offline');
  const previewGmaps3 = document.getElementById('preview-gmaps-step3');
  if (resGmapsOffline && previewGmaps3) {
    resGmapsOffline.addEventListener('input', (e) => {
      state.gmapsOffline = e.target.value;
      if (state.gmapsOffline.trim()) {
        previewGmaps3.style.display = 'block';
        previewGmaps3.innerHTML = renderPreviewGmapsHtml(state.gmapsOffline);
      } else {
        previewGmaps3.style.display = 'none';
      }
    });
  }

  const resLink = document.getElementById('result-link-online');
  if (resLink) {
    resLink.addEventListener('input', (e) => {
      state.linkOnline = e.target.value;
    });
  }

  const resBtnGmeet = document.getElementById('result-btn-gmeet');
  if (resBtnGmeet) {
    resBtnGmeet.addEventListener('click', () => {
      window.open('https://meet.google.com/new', '_blank', 'noopener');
      if (!state.linkOnline.trim()) {
        state.linkOnline = 'https://meet.google.com/new';
        renderLayar3();
      }
    });
  }

  const resBtnZoom = document.getElementById('result-btn-zoom');
  if (resBtnZoom) {
    resBtnZoom.addEventListener('click', () => {
      window.open('https://zoom.us/start/videomeeting', '_blank', 'noopener');
      if (!state.linkOnline.trim()) {
        state.linkOnline = 'https://zoom.us/start/videomeeting';
        renderLayar3();
      }
    });
  }

  document.getElementById('btn-toggle-filter').addEventListener('click', () => {
    state.bukaFilterCari = !state.bukaFilterCari;
    renderLayar3();
  });

  if (state.bukaFilterCari) {
    document.getElementById('select-durasi').addEventListener('change', (e) => {
      state.searchInput.durasi = Number(e.target.value);
    });
    document.getElementById('input-range-start').addEventListener('change', (e) => {
      state.searchInput.jamMulai = e.target.value;
    });
    document.getElementById('input-range-end').addEventListener('change', (e) => {
      state.searchInput.jamSelesai = e.target.value;
    });
    document.getElementById('btn-min-minus').addEventListener('click', () => {
      if (state.searchInput.minPeserta > 2) {
        state.searchInput.minPeserta -= 1;
        renderLayar3();
      }
    });
    document.getElementById('btn-min-plus').addEventListener('click', () => {
      if (state.searchInput.minPeserta < state.anggota.length) {
        state.searchInput.minPeserta += 1;
        renderLayar3();
      }
    });
    document.getElementById('btn-cari-waktu').addEventListener('click', () => {
      state.appliedSearch = { ...state.searchInput };
      state.selectedResultIdx = 0;
      renderLayar3();
    });
  }

  mainEl.querySelectorAll('[data-result-idx]').forEach((card) => {
    card.addEventListener('click', () => {
      state.selectedResultIdx = Number(card.dataset.resultIdx);
      renderLayar3();
    });
  });

  document.getElementById('btn-salin-hasil').addEventListener('click', async () => {
    if (rekomendasi.length === 0) return;
    const pilihan = rekomendasi[state.selectedResultIdx] || rekomendasi[0];
    const durasiTeks = formatDurasiTeks(state.appliedSearch.durasi);
    const judul = state.namaKelompok.trim()
      ? `*Jadwal Temu ${state.namaKelompok.trim()}*`
      : '*Jadwal Temu Kelompok Belajar*';

    const baris = [
      judul,
      '',
      `Waktu (${pilihan.label}): *${pilihan.slotTeks}* (${durasiTeks})`,
      `Format Meet: *${labelModeMeet(state.modeMeet)}*`,
    ];

    const catatanTrim = state.catatanOffline.trim();
    const gmapsTrim = state.gmapsOffline.trim();
    const linkMapsOtomatis = gmapsTrim ? buatLinkGmaps(gmapsTrim) : '';
    const linkOnlineRapih = rapikanLinkOnline(state.linkOnline);

    if (state.modeMeet === 'online') {
      baris.push(`Link Meet: ${linkOnlineRapih || 'Menyusul'}`);
    } else if (state.modeMeet === 'offline') {
      if (catatanTrim) baris.push(`Catatan Lokasi: ${catatanTrim}`);
      if (gmapsTrim) baris.push(`Link GMaps: ${linkMapsOtomatis}`);
      if (!catatanTrim && !gmapsTrim) baris.push('Lokasi Kumpul: Menyesuaikan');
    } else {
      if (catatanTrim) baris.push(`Catatan Lokasi: ${catatanTrim}`);
      if (gmapsTrim) baris.push(`Link GMaps: ${linkMapsOtomatis}`);
      if (linkOnlineRapih) baris.push(`Link Online: ${linkOnlineRapih}`);
      if (!catatanTrim && !gmapsTrim && !linkOnlineRapih) {
        baris.push('Lokasi / Link: Menyesuaikan kesepakatan');
      }
    }

    baris.push(`Anggota Hadir (${pilihan.jumlahTeks}): ${pilihan.hadir.join(', ')}`);
    if (pilihan.tidakHadir.length > 0) {
      baris.push(`Tidak hadir: ${pilihan.tidakHadir.join(', ')}`);
    }

    const teksSalin = baris.join('\n');
    try {
      await navigator.clipboard.writeText(teksSalin);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = teksSalin;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    state.tersalin = true;
    renderLayar3();
    setTimeout(() => {
      state.tersalin = false;
      if (state.step === 3) renderLayar3();
    }, 2500);
  });

  document.getElementById('btn-ulangi').addEventListener('click', () => {
    state.step = 1;
    state.namaKelompok = '';
    state.modeMeet = 'fleksibel';
    state.bukaDetailMeet = false;
    state.bukaFilterCari = false;
    state.catatanOffline = '';
    state.gmapsOffline = '';
    state.linkOnline = '';
    state.anggota = [{ kode: 'PEMBUAT', nama: 'Anggota A', koordinator: true }];
    state.setuju = false;
    state.kodeAnggotaAktif = 'PEMBUAT';
    state.jadwal = {};
    state.searchInput = { durasi: 60, jamMulai: '07:00', jamSelesai: '17:00', minPeserta: 2 };
    state.appliedSearch = { ...state.searchInput };
    state.selectedResultIdx = 0;
    state.tersalin = false;
    renderApp();
  });
}

function renderApp() {
  renderHeader();
  renderStepper();
  if (state.step === 1) renderLayar1();
  else if (state.step === 2) renderLayar2();
  else if (state.step === 3) renderLayar3();
}

stepperButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    pindahLangkah(Number(btn.dataset.step));
  });
});

renderApp();