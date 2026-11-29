export interface StudentIdentity {
  nama: string;
  kelas: string;
  absen: string;
  sekolah: string;
  tanggal: string;
}

export interface LabTrial {
  id: string;
  percobaanKe: number;
  tujuanWilayah: 'silo' | 'jember';
  namaTujuan: string;
  jarakKm: number;
  jarakPetaCm: number;
  faktorJalan: number;
  selisihHargaPerKg: number;
  biayaAngkutPerKg: number;
  surplusBersihPerKg: number;
  statusInteraksi: 'Kuat (Menguntungkan)' | 'Sedang (Tipis)' | 'Lemah (Rugi Ongkos)';
  pendapatanKeluarga: number;
  persenTersier: number;
  rasioTabunganPersen: number;
}

export interface MatchingAnswer {
  [itemId: string]: string;
}

export interface LessonState {
  currentStep: number; // 0 to 8
  maxUnlockedStep: number;
  identity: StudentIdentity;
  // Misi 1: Temukan Masalah
  misi1Pertanyaan: string;
  misi1DugaanAwal: string;
  // Misi 2: Pelajari Konsep
  misi2TabsVisited: string[];
  misi2Matching: MatchingAnswer;
  misi2MatchingChecked: boolean;
  // Misi 3: Lab Maya
  misi3VariabelBebas: string;
  misi3VariabelTerikat: string;
  misi3VariabelKontrol: string;
  misi3Catatan: string;
  labTrials: LabTrial[];
  // Misi 4: Olah Data
  misi4Interpretasi: string;
  // Misi 5: Rancang Solusi
  misi5StrategiUtama: string;
  misi5Rancangan: string;
  misi5AlasanData: string;
  misi5Prediksi: string;
  // Misi 6: Simpulkan & Refleksi
  misi6KesimpulanHipotesis: string;
  misi6SilsilahKeluarga: string;
  misi6RefleksiKeuangan: string;
  // Misi 7: Evaluasi
  misi7Answers: { [questionId: string]: number };
  misi7Submitted: boolean;
  // Gamifikasi
  points: number;
  earnedBadges: string[];
}
