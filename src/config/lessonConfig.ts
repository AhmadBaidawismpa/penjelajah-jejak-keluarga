/**
 * KONFIGURASI MEDIA PEMBELAJARAN INTERAKTIF (MUDAH DIEDIT GURU)
 * Guru dapat mengubah identitas sekolah, teks materi, parameter simulasi lab maya,
 * dan bank soal evaluasi langsung pada objek LESSON_CONFIG di bawah ini.
 */

export interface ConceptTab {
  id: string;
  title: string;
  subtitle: string;
  mascot: 'raka' | 'dara';
  keyPoints: string[];
  localExample: string;
  misconceptionAlert: string;
}

export interface MatchingItem {
  id: string;
  statement: string;
  correctCategory: 'lokasi_absolut' | 'lokasi_relatif' | 'norma_sosial' | 'kebutuhan_primer' | 'keinginan';
  hint1: string;
  hint2: string;
}

export interface QuizQuestion {
  id: string;
  tpTag: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint1: string;
}

export const LESSON_CONFIG = {
  identitas: {
    judulUtama: 'Penjelajah Jejak Keluarga & Nusantara',
    subJudul: 'Bab 1: Keluarga Awal Kehidupan',
    mataPelajaran: 'IPS (Ilmu Pengetahuan Sosial)',
    jenjang: 'SMP Kelas 7 · Fase D · Semester Ganjil',
    durasi: '4 JP (± 160 menit / 2 Pertemuan)',
    sekolahDefault: 'SMP AL FALAH — Karangharjo, Silo, Kabupaten Jember',
    konteksLokal: 'Desa Karangharjo, Kec. Silo, Kab. Jember (Lereng Argopuro/Gumitir · Budaya Gotong Royong Pandhalungan)',
  },

  tujuanPembelajaran: [
    'Mendeskripsikan sejarah asal-usul keluarga dan menjelaskan interaksi antarwilayah serta lokasi tempat tinggal menggunakan peta.',
    'Menganalisis proses sosialisasi, nilai dan norma, serta peran agen sosialisasi dalam pembentukan karakter di lingkungan keluarga dan masyarakat.',
    'Mengidentifikasi kebutuhan manusia, alat pemuas kebutuhan, serta penerapan literasi finansial dasar dalam kehidupan sehari-hari.',
  ],

  /**
   * PARAMETER MODEL ILMIAH LAB MAYA
   * Model 1 (Peta): J_nyata (km) = (J_peta (cm) * Skala) / 100.000
   * Model 2 (Interaksi Keruangan):
   *   Biaya_angkut (Rp/kg) = Jarak_km * TARIF_DASAR_PER_KM_KG * faktor_jalan
   *   Surplus_bersih (Rp/kg) = Selisih_harga_komoditas - Biaya_angkut
   * Model 3 (Literasi Finansial Keluarga):
   *   Kebutuhan Primer tetap proporsional (minimal Rp 1.150.000 untuk pangan, sekolah, rumah tangga)
   *   Kebutuhan Sekunder & Sosial (gotong royong/iuran) = 15% dari pendapatan
   *   Pengeluaran Keinginan/Tersier = (persenTersier / 100) * pendapatan
   *   Tabungan = Pendapatan - (Primer + Sekunder + Tersier)
   */
  simulasi: {
    skalaPeta: 50000, // 1 : 50.000 (1 cm = 0,5 km)
    tarifDasarPerKmKg: 150, // Rp 150 per km per kg (angkutan pikap pedesaan)
    biayaPrimerMinimal: 1150000, // Rp 1.150.000 / bulan (rumah tangga 4 orang di pedesaan)
    persenSekunderSosial: 15, // 15% untuk iuran warga, alat belajar, pulsa sekolah
    wilayah: {
      asal: {
        nama: 'Desa Karangharjo (Lereng Argopuro)',
        koordinat: "8°12' LS, 113°52' BT",
        ketinggian: '480 mdpl',
        komoditasSurplus: 'Kopi Robusta, Karet, Sayuran Lereng',
      },
      silo: {
        nama: 'Pasar Kecamatan Silo (Kesempatan Antara)',
        jarakKm: 12, // 24 cm pada peta skala 1:50.000
        koordinat: "8°14' LS, 113°49' BT",
        komoditasTersedia: 'Bahan Pokok, Ikan Pindang, Alat Tani',
      },
      jember: {
        nama: 'Kota Jember / Pasar Induk (Pusat Regional)',
        jarakKm: 32, // 64 cm pada peta skala 1:50.000
        koordinat: "8°10' LS, 113°42' BT",
        komoditasTersedia: 'Barang Industri, Seragam Sekolah, Ikan Laut Segar',
      },
    },
    asumsiSimulasi: [
      'Peta menggunakan skala penyederhanaan 1 : 50.000 (1 cm pada peta mewakili 0,5 km jarak horizontal).',
      'Biaya angkut dihitung rata-rata Rp 150/km/kg dikalikan faktor kondisi jalan lereng (1,0 aspal baik s.d. 1,8 jalan berlubang/terjal), belum menghitung fluktuasi harga BBM mendadak.',
      'Anggaran rumah tangga menggunakan estimasi kebutuhan dasar keluarga 4 orang di pedesaan Jember (nilai ini adalah Data Simulasi untuk pembelajaran, bukan data sensus BPS).',
    ],
  },

  tahapMisi: [
    {
      id: 0,
      short: 'Identitas',
      title: 'Gerbang Penjelajah & Identitas',
      location: 'Gerbang SMP Al Falah',
      durationLabel: '0–10 mnt',
      narration:
        'Assalamualaikum dan selamat datang, sahabat penjelajah muda SMP Al Falah Silo. Di gerbang pagi Desa Karangharjo ini, mari kita saksikan langkah semangat teman-teman menuju sekolah di lereng Gunung Argopuro. Sebelum petualangan dimulai, silakan isi nama lengkap, kelas, dan nomor absenmu agar buku catatan digital ini siap menyimpan seluruh jejak belajarmu.',
    },
    {
      id: 1,
      short: 'Masalah',
      title: 'Misi 1: Temukan Masalah',
      location: 'Kebun Kopi Karangharjo',
      durationLabel: '10–25 mnt',
      narration:
        'Kini kita tiba di kebun kopi keluarga Pak Budi di lereng Argopuro. Coba cermati dilema yang dihadapi warga, antara mengirim hasil panen ke Pasar Silo yang dekat, atau ke Pasar Induk Kota Jember yang jaraknya lebih jauh. Setelah membaca kisahnya, tuliskan pertanyaan penyelidikan dan dugaan awalmu dengan kalimatmu sendiri.',
    },
    {
      id: 2,
      short: 'Konsep',
      title: 'Misi 2: Pelajari Konsep',
      location: 'Pendopo Silsilah & Peta',
      durationLabel: '25–55 mnt',
      narration:
        'Saatnya membekali diri dengan empat pilar pengetahuan sosial di Pendopo Karangharjo. Pelajari sejarah silsilah keluarga, lokasi serta interaksi antarwilayah, norma gotong royong Pandhalungan, dan pengelolaan keuangan keluarga. Jangan lupa mencoba permainan simulasi tiga dimensi di setiap materi, lalu pasangkan lima kasus konsepnya dengan tepat.',
    },
    {
      id: 3,
      short: 'Lab Maya',
      title: 'Misi 3: Lab Maya Karangharjo',
      location: 'Jalur Lereng Gumitir',
      durationLabel: '55–85 mnt',
      narration:
        'Selamat datang di Laboratorium Maya jalur lereng Gumitir. Di sini kamu bisa menggeser tuas jarak pasar, kondisi jalan pegunungan, serta porsi pengeluaran keluarga Pak Budi. Catatlah minimal tiga kali percobaan ke dalam tabel simulasi, agar dugaan awalmu tadi bisa dibuktikan dengan angka yang nyata.',
    },
    {
      id: 4,
      short: 'Olah Data',
      title: 'Misi 4: Olah Data & Grafik',
      location: 'Balai Data Koperasi',
      durationLabel: '85–105 mnt',
      narration:
        'Mari kita baca cerita di balik angka pada Balai Data Koperasi. Perhatikan grafik batang perbandingan biaya angkut, serta grafik garis tren keuntungan bersih per kilogram yang terbentuk otomatis dari percobaanmu. Tuliskan kesimpulan pola data yang kamu temukan dengan teliti.',
    },
    {
      id: 5,
      short: 'Solusi',
      title: 'Misi 5: Rancang Solusi',
      location: 'Pasar Kec. Silo',
      durationLabel: '105–125 mnt',
      narration:
        'Sekarang, bayangkan dirimu menjadi perencana muda bagi warga Desa Karangharjo dan Pasar Silo. Pilihlah strategi terbaik, lalu rancang solusi nyata dengan memadukan bukti angka dari laboratorium maya, semangat gotong royong warga, dan kedisiplinan menabung keluarga.',
    },
    {
      id: 6,
      short: 'Refleksi',
      title: 'Misi 6: Simpulkan & Refleksi',
      location: 'Serambi Keluarga',
      durationLabel: '125–140 mnt',
      narration:
        'Di serambi keluarga yang hangat ini, mari kita lihat kembali apakah dugaan awalmu di misi pertama sudah terbukti. Ceritakan pula asal-usul keluargamu secara singkat, kebiasaan baik yang diajarkan orang tua di rumah, serta rencanamu menyisihkan uang saku untuk ditabung.',
    },
    {
      id: 7,
      short: 'Evaluasi',
      title: 'Misi 7: Uji Pemahaman',
      location: 'Pos Ujian Nusantara',
      durationLabel: '140–155 mnt',
      narration:
        'Waktunya menguji ketangguhan belajarmu di Pos Ujian Nusantara. Jawablah lima soal evaluasi tentang lokasi wilayah, norma sosial, dan literasi keuangan dengan tenang. Setelah memeriksa jawaban, kamu bisa membaca pembahasan ilmiahnya dan meraih lencana penjelajah terbaik.',
    },
    {
      id: 8,
      short: 'Rekap PDF',
      title: 'Misi 8: Lencana & Unduh PDF',
      location: 'Tugu Penjelajah',
      durationLabel: '155–160 mnt',
      narration:
        'Selamat, sahabat penjelajah! Kamu telah mencapai puncak Tugu Penjelajah dan menuntaskan seluruh misi hari ini. Periksa kembali koleksi lencanamu, lalu unduh laporan lembar kerja lengkap dalam bentuk dokumen PDF untuk diserahkan kepada Bapak atau Ibu Guru.',
    },
  ],

  konsepTabs: [
    {
      id: 'keluarga',
      title: '1. Sejarah & Silsilah Keluarga',
      subtitle: 'Mengenal asal-usul diri melalui kronik keluarga dan sejarah lisan',
      mascot: 'dara',
      keyPoints: [
        'Keluarga adalah unit terkecil masyarakat yang menjadi titik awal sejarah diri kita.',
        'Keluarga inti terdiri dari ayah, ibu, dan anak; sedangkan keluarga besar mencakup kakek, nenek, paman, bibi, dan sepupu.',
        'Sumber sejarah keluarga dapat digali lewat dokumen tertulis (kartu keluarga, akta, foto lama) dan sejarah lisan (cerita kakek-nenek tentang asal daerah mereka).',
      ],
      localExample:
        'Di Desa Karangharjo, banyak keluarga Pandhalungan berasal dari perpaduan budaya Jawa dan Madura yang merintis kebun kopi serta hidup rukun saling membantu.',
      misconceptionAlert:
        'Hati-hati miskonsepsi: Sejarah keluarga bukan sekadar hafalan nama, tetapi memahami latar belakang pekerjaan, migrasi, dan nilai hidup yang diwariskan.',
    },
    {
      id: 'lokasi',
      title: '2. Lokasi & Interaksi Antarwilayah',
      subtitle: 'Lokasi absolut, lokasi relatif, skala peta, dan teori interaksi keruangan',
      mascot: 'raka',
      keyPoints: [
        'Lokasi Absolut: letak tetap berdasarkan koordinat garis lintang dan garis bujur (contoh: Kec. Silo berada sekitar 8°12\' LS dan 113°52\' BT).',
        'Lokasi Relatif: letak suatu wilayah dilihat dari kondisi wilayah sekitarnya (contoh: Karangharjo berada di lereng Gunung Argopuro-Gumitir dan dilalui jalur Jember–Banyuwangi).',
        'Tiga syarat interaksi antarwilayah (Edward Ullman): (1) Saling Melengkapi, (2) Kesempatan Antara, dan (3) Kemudahan Transfer (biaya & waktu angkut).',
      ],
      localExample:
        'Desa Karangharjo menghasilkan kopi dan sayuran, namun membutuhkan ikan laut dari Puger atau barang sekolah dari Kota Jember—inilah dorongan saling melengkapi antarwilayah.',
      misconceptionAlert:
        'Hati-hati miskonsepsi: Alamat rumah seperti "Jalan Raya Gumitir No. 5" bukan lokasi absolut secara astronomis, melainkan petunjuk relatif! Lokasi absolut selalu memakai koordinat lintang-bujur.',
    },
    {
      id: 'sosialisasi',
      title: '3. Sosialisasi, Nilai & Norma',
      subtitle: 'Agen sosialisasi dan pembentukan karakter dalam budaya masyarakat',
      mascot: 'dara',
      keyPoints: [
        'Sosialisasi adalah proses belajar individu mengenal nilai dan norma agar dapat berperan baik di masyarakat.',
        'Agen Sosialisasi utama: Keluarga (sosialisasi primer), Kelompok Sepermainan, Sekolah (seperti SMP Al Falah), dan Media Massa.',
        'Nilai adalah ukuran baik-buruk yang dijunjung bersama; Norma adalah aturan nyata bersanksi (tingkatan: Cara/Usage, Kebiasaan/Folkways, Tata Kelaku/Mores, Adat Istiadat/Custom).',
      ],
      localExample:
        'Tradisi sambatan (gotong royong memperbaiki jalan kebun atau membangun rumah warga) di Karangharjo menanamkan nilai kebersamaan dan norma saling menolong.',
      misconceptionAlert:
        'Hati-hati miskonsepsi: Nilai dan norma tidak sama! Nilai itu gagasan ideal (misal: kejujuran), sedangkan norma adalah aturan perilakunya (misal: dilarang mencuri, ada sanksi bila melanggar).',
    },
    {
      id: 'kebutuhan',
      title: '4. Kebutuhan & Literasi Finansial',
      subtitle: 'Kelangkaan, skala prioritas, serta mengelola anggaran keluarga',
      mascot: 'raka',
      keyPoints: [
        'Masalah pokok ekonomi adalah kelangkaan (scarcity): kebutuhan manusia tidak terbatas, sedangkan alat pemuas kebutuhan terbatas.',
        'Menurut intensitasnya, kebutuhan dibagi menjadi Primer (pokok: pangan, sandang, papan, pendidikan dasar), Sekunder (pelengkap), dan Tersier (mewah).',
        'Literasi Finansial dasar melatih kita menyusun skala prioritas, membedakan kebutuhan vs keinginan, serta menyisihkan minimal 10% pendapatan untuk tabungan/dana darurat.',
      ],
      localExample:
        'Saat harga panen kopi sedang turun, keluarga di lereng Argopuro memprioritaskan beras dan biaya sekolah anak di SMP Al Falah sebelum membeli barang tersier.',
      misconceptionAlert:
        'Hati-hati miskonsepsi: "Keinginan" sering menyamar sebagai "kebutuhan"! Sepatu sekolah yang layak saat sepatu lama rusak adalah kebutuhan, sedangkan membeli ponsel baru demi tren saat ponsel lama masih baik adalah keinginan.',
    },
  ] as ConceptTab[],

  matchingItems: [
    {
      id: 'm1',
      statement: 'Koordinat Desa Karangharjo berada pada 8°12\' LS dan 113°52\' BT.',
      correctCategory: 'lokasi_absolut',
      hint1: 'Perhatikan penggunaan angka derajat Lintang Selatan (LS) dan Bujur Timur (BT).',
      hint2: 'Letak yang memakai garis astronomis dan bersifat tetap disebut Lokasi Absolut.',
    },
    {
      id: 'm2',
      statement: 'Letak Desa Karangharjo berada di lereng Gunung Argopuro dan dekat perbatasan Banyuwangi.',
      correctCategory: 'lokasi_relatif',
      hint1: 'Pernyataan ini membandingkan posisi desa dengan bentang alam atau wilayah lain di sekitarnya.',
      hint2: 'Posisi terhadap wilayah sekitar bersifat relatif (bisa berubah sudut pandangnya) → Lokasi Relatif.',
    },
    {
      id: 'm3',
      statement: 'Warga bergotong royong membersihkan saluran irigasi kebun setiap hari Minggu pagi.',
      correctCategory: 'norma_sosial',
      hint1: 'Ini berkaitan dengan kebiasaan dan aturan kebersamaan dalam masyarakat.',
      hint2: 'Aturan perilaku bersama yang menjaga keteraturan warga termasuk Norma Sosial.',
    },
    {
      id: 'm4',
      statement: 'Membeli beras, seragam sekolah, dan obat-obatan saat anggota keluarga sakit.',
      correctCategory: 'kebutuhan_primer',
      hint1: 'Tanpa barang-barang ini, kelangsungan hidup dan pendidikan dasar akan terganggu.',
      hint2: 'Kebutuhan pokok yang wajib didahulukan dalam skala prioritas adalah Kebutuhan Primer.',
    },
    {
      id: 'm5',
      statement: 'Membeli gawai keluaran terbaru padahal ponsel lama masih berfungsi sangat baik.',
      correctCategory: 'keinginan',
      hint1: 'Jika barang ini ditunda, aktivitas belajar dan hidup sehari-hari tetap berjalan normal.',
      hint2: 'Dorongan memiliki barang demi kepuasan atau tren padahal belum mendesak adalah Keinginan.',
    },
  ] as MatchingItem[],

  matchingCategories: [
    { value: 'lokasi_absolut', label: 'Lokasi Absolut' },
    { value: 'lokasi_relatif', label: 'Lokasi Relatif' },
    { value: 'norma_sosial', label: 'Norma & Sosialisasi' },
    { value: 'kebutuhan_primer', label: 'Kebutuhan Primer' },
    { value: 'keinginan', label: 'Keinginan (Tersier)' },
  ],

  evaluasiSoal: [
    {
      id: 'q1',
      tpTag: 'TP 1 · Lokasi & Peta',
      question:
        'Pak Rudi mengatakan lokasi SMP Al Falah berada di sebelah utara Pasar Silo dan di lereng Pegunungan Argopuro. Pernyataan tersebut menunjukkan konsep...',
      options: [
        'Lokasi absolut karena menyebutkan nama kecamatan secara resmi',
        'Lokasi relatif karena ditentukan berdasarkan kondisi dan wilayah di sekitarnya',
        'Skala peta karena membandingkan ukuran utara dan selatan',
        'Garis lintang karena berada di kawasan pegunungan tinggi',
      ],
      correctIndex: 1,
      hint1: 'Bedakan antara letak menggunakan koordinat derajat (LS/BT) dengan letak menggunakan patokan wilayah sekitar.',
      explanation:
        'Tepat! Letak yang dilihat dari posisinya terhadap kenampakan alam atau wilayah sekitar (utara Pasar Silo, lereng Argopuro) disebut lokasi relatif. Lokasi absolut harus dinyatakan dengan koordinat garis lintang dan garis bujur.',
    },
    {
      id: 'q2',
      tpTag: 'TP 1 · Interaksi Antarwilayah',
      question:
        'Petani Karangharjo biasanya mengirim kopi ke Pasar Induk Jember (32 km). Namun setelah jalan menuju Pasar Silo (12 km) diperbaiki dan ada pengepul kopi di Silo, sebagian petani beralih menjual ke Pasar Silo. Dalam konsep interaksi keruangan, Pasar Silo berperan sebagai...',
      options: [
        'Kelangkaan absolut yang menghentikan produksi kopi',
        'Kesempatan antara (intervening opportunity) dengan kemudahan transfer lebih baik',
        'Sosialisasi sekunder di lingkungan pasar tradisional',
        'Kebutuhan tersier bagi pedagang kota',
      ],
      correctIndex: 1,
      hint1: 'Ingat 3 syarat interaksi wilayah Edward Ullman: wilayah ketiga yang lebih dekat dan efisien memotong jalur perdagangan sebelumnya.',
      explanation:
        'Benar! Pasar Silo menjadi pihak ketiga yang menawarkan jarak lebih dekat (12 km dibanding 32 km) dan biaya transfer lebih rendah. Kondisi ini disebut Kesempatan Antara (Intervening Opportunity) disertai Kemudahan Transfer.',
    },
    {
      id: 'q3',
      tpTag: 'TP 2 · Agen Sosialisasi & Norma',
      question:
        'Sejak kecil, Dara diajarkan orang tuanya untuk selalu mengucapkan salam sebelum keluar rumah, lalu di SMP Al Falah guru membiasakan budaya antre dan menghargai pendapat teman. Urutan agen sosialisasi dalam peristiwa tersebut adalah...',
      options: [
        'Media massa lalu kelompok sepermainan',
        'Keluarga (sosialisasi primer) lalu sekolah (sosialisasi sekunder)',
        'Pasar desa lalu lembaga adat istiadat',
        'Teman sebaya lalu lingkungan kerja',
      ],
      correctIndex: 1,
      hint1: 'Agen sosialisasi pertama sejak balita adalah orang tua, kemudian dilanjutkan lembaga pendidikan formal.',
      explanation:
        'Benar sekali! Keluarga adalah agen sosialisasi primer (pertama dan paling mendasar), sedangkan sekolah merupakan agen sosialisasi sekunder yang memperkuat nilai kedisiplinan, tanggung jawab, dan kerja sama.',
    },
    {
      id: 'q4',
      tpTag: 'TP 2 · Tingkatan Norma',
      question:
        'Seorang pengendara di jalan desa tidak menyapa tetangganya sehingga hanya mendapat teguran ringan atau dianggap kurang ramah, berbeda dengan pencuri hasil kebun yang mendapat sanksi tegas hukum adat dan hukum negara. Perbedaan sanksi ini menunjukkan...',
      options: [
        'Cara (usage) memiliki sanksi ringan, sedangkan tata kelaku (mores) dan hukum memiliki sanksi tegas',
        'Semua norma di desa selalu diberi hukuman penjara yang sama',
        'Nilai sosial lebih lemah daripada keinginan pribadi',
        'Interaksi antarwilayah tidak dipengaruhi oleh aturan masyarakat',
      ],
      correctIndex: 0,
      hint1: 'Ingat tingkatan norma berdasarkan kekuatan sanksinya: Cara (usage) → Kebiasaan (folkways) → Tata kelaku (mores) → Adat istiadat/Hukum.',
      explanation:
        'Akurat! Norma memiliki tingkatan daya ikat. Pelanggaran tata krama ringan termasuk Cara (usage) dengan sanksi celaan ringan, sedangkan perbuatan merugikan masyarakat seperti mencuri melanggar Tata Kelaku (mores) dan hukum yang sanksinya berat.',
    },
    {
      id: 'q5',
      tpTag: 'TP 3 · Literasi Finansial',
      question:
        'Keluarga Ibu Sari menerima hasil penjualan kopi Rp 2.500.000 bulan ini. Agar keuangan keluarga sehat menghadapi masa paceklik, urutan pengelolaan anggaran terbaik berdasarkan skala prioritas adalah...',
      options: [
        'Membeli barang hiburan dahulu, sisanya baru untuk beras dan tabungan',
        'Memenuhi kebutuhan primer (pangan & biaya sekolah), menyisihkan tabungan minimal 10%, baru mengatur kebutuhan sekunder dan keinginan',
        'Menghabiskan seluruh uang sekaligus karena bulan depan pasti panen lagi',
        'Meminjam uang tambahan untuk membeli barang tersier agar terlihat mampu',
      ],
      correctIndex: 1,
      hint1: 'Literasi finansial mendahulukan kebutuhan pokok dan menyisihkan dana darurat sebelum keinginan.',
      explanation:
        'Hebat! Skala prioritas yang sehat selalu mendahulukan kebutuhan primer (pangan, papan, pendidikan), menyisihkan tabungan/dana darurat minimal 10% untuk masa paceklik, lalu mengelola kebutuhan sekunder dan menahan keinginan tersier.',
    },
  ] as QuizQuestion[],

  badgesList: [
    { id: 'b_mulai', name: 'Pembuka Kompas', desc: 'Melengkapi identitas dan merumuskan masalah awal di Karangharjo.' },
    { id: 'b_konsep', name: 'Penjaga Konsep', desc: 'Menuntaskan 4 pilar konsep dan klasifikasi dengan tepat.' },
    { id: 'b_lab', name: 'Ilmuwan Lapangan', desc: 'Mencatat minimal 3 percobaan simulasi di Lab Maya.' },
    { id: 'b_solusi', name: 'Arsitek Desa', desc: 'Merancang solusi berbasis data lab & menyusun kesimpulan.' },
    { id: 'b_master', name: 'Penjelajah Nusantara', desc: 'Menyelesaikan evaluasi dengan skor ≥ 80.' },
  ],

  sumberRujukan: [
    'Kemendikbudristek. Ilmu Pengetahuan Sosial untuk SMP/MTs Kelas VII (Edisi Revisi Kurikulum Merdeka).',
    'Edward L. Ullman — Konsep Dasar Interaksi Keruangan (Regional Complementarity, Intervening Opportunity, Spatial Transferability).',
    'Otoritas Jasa Keuangan (OJK) — Modul Literasi Keuangan Tingkat Pelajar SMP (Skala Prioritas, Menabung, & Pengelolaan Anggaran Keluarga).',
  ],
};
