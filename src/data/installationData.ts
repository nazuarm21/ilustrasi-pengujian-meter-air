export type FlowRegime = 'Q1' | 'Q2' | 'Q3';

export interface InstallationComponent {
  id: string;
  code: string;
  name: string;
  shortLabel: string;
  category: 'Kelistrikan & Penggerak' | 'Katup & Sambungan' | 'Alat Ukur' | 'Perpipaan & Sumber';
  anchor: { x: number; y: number };
  labelPos: { x: number; y: number };
  functionSummary: string;
  fieldRole: string;
  inspectionPoints: string[];
}

export interface SopStage {
  id: string;
  stepNumber: string;
  title: string;
  durationHint: string;
  summary: string;
  focusComponentIds: string[];
  preset: {
    pumpOn: boolean;
    ballValveOpen: boolean;
    regime: FlowRegime;
  };
  actions: string[];
  safetyNote: string;
}

export const INSTALLATION_COMPONENTS: InstallationComponent[] = [
  {
    id: 'switch-box',
    code: '01',
    name: 'Sumber Listrik & Panel Sakelar',
    shortLabel: 'Sumber Listrik',
    category: 'Kelistrikan & Penggerak',
    anchor: { x: 39, y: 266 },
    labelPos: { x: 88, y: 174 },
    functionSummary:
      'Panel sumber daya listrik utama dengan tombol kontrol untuk menghidupkan, mematikan, dan menghentikan pompa air secara darurat selama pengujian.',
    fieldRole:
      'Dipasang di sisi kiri pada ketinggian jangkauan operator dan terhubung lewat saluran kabel pelindung ke motor pompa agar mudah diputus seketika bila terjadi kebocoran.',
    inspectionPoints: [
      'Pastikan kotak panel kedap percikan air dan saluran kabel menuju motor pompa terpasang rapat.',
      'Uji fungsi tombol kontrol sebelum mengalirkan air bertekanan ke jalur uji.',
      'Pastikan sumber listrik dalam kondisi OFF saat memasang atau melepas Meter Air Uji.',
    ],
  },
  {
    id: 'pump',
    code: '02',
    name: 'Pompa Air & Dudukan Beton',
    shortLabel: 'Pompa Air',
    category: 'Kelistrikan & Penggerak',
    anchor: { x: 148, y: 402 },
    labelPos: { x: 196, y: 102 },
    functionSummary:
      'Menghisap air dari Ground Tank melalui pipa penghubung bawah dan mendorongnya dengan tekanan stabil menuju rangkaian pengujian meter air.',
    fieldRole:
      'Terpasang di atas dudukan blok beton untuk meredam getaran mekanis sehingga aliran tetap tenang dan tidak mengganggu akurasi pembacaan meter.',
    inspectionPoints: [
      'Periksa kekencangan baut kaki pompa pada blok dudukan beton agar tidak bergetar.',
      'Pastikan suara motor dan impeller halus tanpa bunyi kavitasi (udara terjebak).',
      'Pastikan ruang pompa sudah terisi air (priming) sebelum sakelar dinyalakan.',
    ],
  },
  {
    id: 'ball-valve',
    code: '03',
    name: 'Valve / Kran Pipa Utama',
    shortLabel: 'Kran Pipa Utama',
    category: 'Katup & Sambungan',
    anchor: { x: 374, y: 376 },
    labelPos: { x: 374, y: 174 },
    functionSummary:
      'Katup bola buka-tutup cepat (seperempat putaran) untuk mengisolasi seluruh jalur pengujian dari tekanan pompa secara instan.',
    fieldRole:
      'Tuas merah sejajar pipa berarti kran TERBUKA penuh; tuas tegak lurus pipa berarti kran TERTUTUP rapat untuk menghentikan aliran saat penggantian meter uji.',
    inspectionPoints: [
      'Gunakan hanya untuk posisi terbuka penuh atau tertutup penuh, bukan untuk mengatur debit.',
      'Periksa kekedapan seal tuas agar tidak rembes saat menerima tekanan pompa.',
      'Buka tuas secara bertahap saat start awal untuk menghindari hentakan tekanan (water hammer).',
    ],
  },
  {
    id: 'gate-valve',
    code: '04',
    name: 'Kran Pengatur Laju Alir',
    shortLabel: 'Kran Pengatur Laju Alir',
    category: 'Katup & Sambungan',
    anchor: { x: 606, y: 380 },
    labelPos: { x: 606, y: 102 },
    functionSummary:
      'Mengatur besar kecilnya bukaan aliran secara presisi untuk mencapai titik uji debit minimum (Q₁), transisi (Q₂), dan nominal (Q₃).',
    fieldRole:
      'Dioperasikan melalui roda putar oranye-merah di atas pipa utama. Pengaturan bukaan menentukan laju alir aktual yang dipantau pada Master Meter.',
    inspectionPoints: [
      'Putar roda kran perlahan hingga laju alir pada Master Meter mencapai nilai target dan stabil.',
      'Hindari memutar paksa melewati batas maksimum dudukan katup.',
      'Catat jumlah putaran referensi untuk mempercepat penyetelan ulang antar titik Q₃, Q₂, dan Q₁.',
    ],
  },
  {
    id: 'test-meter',
    code: '05',
    name: 'Meter Air Uji (Unit yang Diuji)',
    shortLabel: 'Meter Air Uji',
    category: 'Alat Ukur',
    anchor: { x: 759, y: 374 },
    labelPos: { x: 759, y: 174 },
    functionSummary:
      'Meter air pelanggan atau unit sampel yang diperiksa ketepatan penunjukan volumenya dengan membandingkan hasilnya terhadap Master Meter.',
    fieldRole:
      'Dipasang sejajar secara seri pada jalur pipa lurus setelah Kran Pengatur Laju Alir. Penunjukan awal dicatat sebagai V₀ sebelum pengujian dimulai.',
    inspectionPoints: [
      'Pastikan tanda panah arah aliran pada bodi meter menghadap ke kanan (searah Master Meter).',
      'Posisikan register kuning menghadap lurus ke atas agar pembacaan bebas kesalahan paralaks.',
      'Pastikan seluruh gelembung udara telah terbuang sebelum mencatat volume awal.',
    ],
  },
  {
    id: 'master-meter',
    code: '06',
    name: 'Master Meter (Referensi Standar)',
    shortLabel: 'Master Meter',
    category: 'Alat Ukur',
    anchor: { x: 942, y: 374 },
    labelPos: { x: 942, y: 102 },
    functionSummary:
      'Alat ukur standar terkalibrasi berketelitian tinggi yang menjadi acuan volume sebenarnya (Vₘ) selama pengujian berlangsung.',
    fieldRole:
      'Dipasang seri di hilir Meter Air Uji untuk membaca volume total dan laju aliran aktual sebagai pembanding perhitungan galat (error).',
    inspectionPoints: [
      'Pastikan sertifikat kalibrasi Master Meter masih berlaku sebelum memulai pengujian.',
      'Verifikasi tampilan pembacaan terlihat jelas dan kondisi catu daya mencukupi.',
      'Gunakan volume pengujian yang sesuai standar tiap titik debit agar resolusi akurat.',
    ],
  },
  {
    id: 'suction-pipe',
    code: '07',
    name: 'Pipa Penghubung Bawah (Suction Line)',
    shortLabel: 'Pipa Penghubung',
    category: 'Perpipaan & Sumber',
    anchor: { x: 524, y: 658 },
    labelPos: { x: 524, y: 598 },
    functionSummary:
      'Saluran hisap di bawah meja kerja uji yang mengalirkan air dari Ground Tank menuju sisi masuk Pompa Air.',
    fieldRole:
      'Dipasang rapi di bawah pelat meja kerja agar jalur pipa pengujian di bagian atas mudah diakses dan ergonomis bagi teknisi lapangan.',
    inspectionPoints: [
      'Periksa seluruh sambungan soket dan siku bawah dari kebocoran atau hisapan udara palsu.',
      'Pastikan aliran dari Ground Tank tidak terhambat kotoran atau endapan.',
    ],
  },
  {
    id: 'reservoir',
    code: '08',
    name: 'Ground Tank (Bak Penampung Air)',
    shortLabel: 'Ground Tank',
    category: 'Perpipaan & Sumber',
    anchor: { x: 1038, y: 556 },
    labelPos: { x: 1038, y: 642 },
    functionSummary:
      'Bak penampung air utama untuk menampung sekaligus menyuplai air secara terus-menerus pada instalasi sirkulasi tertutup.',
    fieldRole:
      'Menjaga ketersediaan air bersih dengan ketinggian permukaan stabil di atas ujung pipa penghubung dan jalur kembali.',
    inspectionPoints: [
      'Pastikan level air selalu cukup tinggi di atas mulut pipa penghubung bawah.',
      'Jaga air di dalam Ground Tank tetap bersih bebas partikel kasar agar turbin meter aman.',
    ],
  },
];

export const SOP_STAGES: SopStage[] = [
  {
    id: 'stage-prep',
    stepNumber: 'Tahap 1',
    title: 'Persiapan & Pengisian Jalur (Flushing)',
    durationHint: '2–3 menit',
    summary:
      'Pastikan Meter Air Uji terpasang searah aliran, lalu buang udara dari seluruh pipa dengan membuka kran utama dan menyalakan pompa pada debit nominal.',
    focusComponentIds: ['switch-box', 'pump', 'ball-valve', 'test-meter'],
    preset: {
      pumpOn: true,
      ballValveOpen: true,
      regime: 'Q3',
    },
    actions: [
      'Pastikan arah panah Meter Air Uji (05) sejajar dari kiri ke kanan menuju Master Meter (06).',
      'Buka Valve / Kran Pipa Utama (03) penuh (tuas sejajar pipa) dan buka Kran Pengatur Laju Alir (04).',
      'Aktifkan Sumber Listrik (01) ke posisi ON dan biarkan air bersirkulasi ke Ground Tank (08) hingga gelembung udara habis.',
    ],
    safetyNote:
      'Hindari menyalakan Pompa Air (02) saat Kran Pipa Utama (03) tertutup rapat terlalu lama agar tidak terjadi tekanan berlebih.',
  },
  {
    id: 'stage-q1',
    stepNumber: 'Tahap 2',
    title: 'Pengujian Debit Minimum (Q₁)',
    durationHint: '5–8 menit',
    summary:
      'Menguji batas bawah kepekaan putaran awal dan pembacaan lambat meter air dengan batas kesalahan maksimum (BKD) ±5,0% pada rentang Q₁ ≤ Q < Q₂.',
    focusComponentIds: ['gate-valve', 'test-meter', 'master-meter'],
    preset: {
      pumpOn: true,
      ballValveOpen: true,
      regime: 'Q1',
    },
    actions: [
      'Atur bukaan Kran Pengatur Laju Alir (04) secara halus hingga Master Meter (06) menunjukkan titik debit minimum Q₁ (32 L/jam).',
      'Amati jarum indikator Meter Air Uji (05) agar berputar konsisten tanpa tersendat, lalu catat volume awal dan akhir.',
      'Evaluasi selisih pembacaan terhadap batas toleransi ±5,0% pada tab Hitung Error.',
    ],
    safetyNote:
      'Jangan menyentuh sambungan atau menggetarkan pipa uji selama pengujian aliran rendah berlangsung.',
  },
  {
    id: 'stage-q2',
    stepNumber: 'Tahap 3',
    title: 'Pengujian Debit Transisi (Q₂)',
    durationHint: '4–6 menit',
    summary:
      'Memverifikasi ketelitian peralihan meter air pada aliran menengah dengan batas toleransi akurasi ±2,0%.',
    focusComponentIds: ['gate-valve', 'test-meter', 'master-meter'],
    preset: {
      pumpOn: true,
      ballValveOpen: true,
      regime: 'Q2',
    },
    actions: [
      'Buka Kran Pengatur Laju Alir (04) berlawanan arah jarum jam untuk menaikkan debit dari Q₁ menuju titik Q₂ (50 L/jam).',
      'Tunggu stabilisasi aliran pada Master Meter (06) selama minimal 30 detik sebelum mencatat pembacaan.',
      'Catat volume awal dan akhir kedua meter lalu evaluasi hasilnya terhadap toleransi ±2,0%.',
    ],
    safetyNote:
      'Lakukan pembacaan register Meter Air Uji (05) tegak lurus dari atas untuk mencegah kesalahan paralaks.',
  },
  {
    id: 'stage-q3',
    stepNumber: 'Tahap 4',
    title: 'Pengujian Debit Nominal (Q₃) & Penutupan',
    durationHint: '3–5 menit',
    summary:
      'Menguji akurasi meter pada kapasitas aliran kerja penuh (BKD ±2,0% pada Q₂ ≤ Q ≤ Q₄), kemudian menutup instalasi dengan aman.',
    focusComponentIds: ['gate-valve', 'test-meter', 'master-meter', 'ball-valve', 'switch-box'],
    preset: {
      pumpOn: true,
      ballValveOpen: true,
      regime: 'Q3',
    },
    actions: [
      'Buka Kran Pengatur Laju Alir (04) hingga Master Meter (06) menunjukkan laju aliran nominal Q₃ (2.500 L/jam) dan catat volume uji.',
      'Hitung persentase galat akhir pada tab Hitung Error terhadap batas toleransi ±2,0%.',
      'Setelah selesai, tutup Kran Pipa Utama (03) lalu matikan Sumber Listrik (01) ke posisi OFF.',
    ],
    safetyNote:
      'Selalu pastikan Sumber Listrik (01) dalam posisi OFF sebelum melepas Meter Air Uji dari jalur pipa.',
  },
];
