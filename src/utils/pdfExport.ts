import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { LESSON_CONFIG } from '../config/lessonConfig';
import { LessonState } from '../types/lesson';

function sanitizeForPdf(text: string): string {
  if (!text || !text.trim()) return '-';
  // Mengonversi karakter non-ASCII langka agar aman dirender font standar Helvetica jsPDF
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, '-')
    .replace(/\u2013/g, '-')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/\u2192/g, '->')
    .replace(/\u00B0/g, ' deg ')
    .trim();
}

export function getExplorerLevel(points: number): string {
  if (points >= 450) return 'Ahli Penjelajah Nusantara (Tingkat 4)';
  if (points >= 320) return 'Peneliti Muda Argopuro (Tingkat 3)';
  if (points >= 180) return 'Pengamat Desa Karangharjo (Tingkat 2)';
  return 'Penjelajah Pemula (Tingkat 1)';
}

export function calculateQuizScore(answers: { [id: string]: number }): {
  correctCount: number;
  total: number;
  score: number;
} {
  const total = LESSON_CONFIG.evaluasiSoal.length;
  let correctCount = 0;
  for (const q of LESSON_CONFIG.evaluasiSoal) {
    if (answers[q.id] === q.correctIndex) {
      correctCount++;
    }
  }
  const score = Math.round((correctCount / total) * 100);
  return { correctCount, total, score };
}

export function exportLessonToPDF(
  state: LessonState,
  chartDataUrl: string | null,
  lineChartDataUrl?: string | null
): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const maxContentWidth = pageWidth - margin * 2;
  let y = 16;

  const ensureSpace = (neededMm: number) => {
    const pageHeight = doc.internal.pageSize.getHeight();
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 16;
    }
  };

  const addSectionHeader = (title: string) => {
    ensureSpace(14);
    doc.setFillColor(21, 128, 61);
    doc.rect(margin, y, maxContentWidth, 7.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(255, 255, 255);
    doc.text(sanitizeForPdf(title), margin + 3, y + 5.2);
    y += 11;
    doc.setTextColor(25, 33, 44);
  };

  const addLabelValueBlock = (label: string, value: string) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    doc.text(sanitizeForPdf(label), margin, y);
    y += 4.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    const wrapped = doc.splitTextToSize(sanitizeForPdf(value), maxContentWidth);
    ensureSpace(wrapped.length * 4.5 + 4);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 4.5 + 3.5;
  };

  // Header Dokumen
  doc.setFillColor(240, 253, 244);
  doc.rect(margin, y - 4, maxContentWidth, 24, 'F');
  doc.setDrawColor(187, 247, 208);
  doc.rect(margin, y - 4, maxContentWidth, 24, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(20, 83, 45);
  doc.text('LEMBAR KERJA PESERTA DIDIK (LKPD) DIGITAL - STEM & LAB MAYA', margin + 4, y + 3);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text(
    sanitizeForPdf(`${LESSON_CONFIG.identitas.judulUtama} (${LESSON_CONFIG.identitas.subJudul})`),
    margin + 4,
    y + 9.5
  );
  doc.setFontSize(8.8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizeForPdf(`${state.identity.sekolah || LESSON_CONFIG.identitas.sekolahDefault} · ${LESSON_CONFIG.identitas.mataPelajaran}`),
    margin + 4,
    y + 15
  );
  y += 26;

  // Identitas Siswa
  addSectionHeader('0. IDENTITAS PESERTA DIDIK');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 2.5, textColor: [15, 23, 42] },
    headStyles: { fillColor: [241, 245, 249], textColor: [30, 41, 59], fontStyle: 'bold' },
    body: [
      ['Nama Lengkap', sanitizeForPdf(state.identity.nama), 'Kelas / Absen', sanitizeForPdf(`${state.identity.kelas} / No. ${state.identity.absen}`)],
      ['Sekolah', sanitizeForPdf(state.identity.sekolah), 'Tanggal Pengerjaan', sanitizeForPdf(state.identity.tanggal)],
      ['Tanggal Cetak PDF', new Date().toLocaleDateString('id-ID', { dateStyle: 'long' }), 'Poin & Level', `${state.points} Poin · ${getExplorerLevel(state.points)}`],
    ],
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // Tujuan Pembelajaran
  addSectionHeader('TUJUAN PEMBELAJARAN');
  LESSON_CONFIG.tujuanPembelajaran.forEach((tp, idx) => {
    addLabelValueBlock(`Tujuan ${idx + 1}:`, tp);
  });

  // Misi 1
  addSectionHeader('MISI 1: TEMUKAN MASALAH (DESA KARANGHARJO)');
  addLabelValueBlock('Pertanyaan Penyelidikan Siswa:', state.misi1Pertanyaan);
  addLabelValueBlock('Dugaan Awal (Hipotesis):', state.misi1DugaanAwal);

  // Misi 2
  addSectionHeader('MISI 2: PELAJARI KONSEP (KLASIFIKASI)');
  const matchingRows = LESSON_CONFIG.matchingItems.map((item) => {
    const chosenVal = state.misi2Matching[item.id] || '';
    const chosenLabel =
      LESSON_CONFIG.matchingCategories.find((c) => c.value === chosenVal)?.label || 'Belum dipilih';
    const correctLabel =
      LESSON_CONFIG.matchingCategories.find((c) => c.value === item.correctCategory)?.label || '';
    const status = chosenVal === item.correctCategory ? 'Tepat' : `Perlu Perbaikan (Kunci: ${correctLabel})`;
    return [sanitizeForPdf(item.statement), sanitizeForPdf(chosenLabel), sanitizeForPdf(status)];
  });

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Pernyataan Kasus', 'Jawaban Siswa', 'Status']],
    body: matchingRows,
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [21, 128, 61], textColor: [255, 255, 255] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // Misi 3
  addSectionHeader('MISI 3: LAB MAYA INTERAKSI ANTARWILAYAH & EKONOMI KELUARGA');
  addLabelValueBlock('Variabel Bebas (yang diubah):', state.misi3VariabelBebas);
  addLabelValueBlock('Variabel Terikat (yang diukur):', state.misi3VariabelTerikat);
  addLabelValueBlock('Variabel Kontrol (yang dijaga tetap):', state.misi3VariabelKontrol);
  addLabelValueBlock('Catatan Pengamatan Siswa:', state.misi3Catatan);

  ensureSpace(20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(180, 83, 9);
  doc.text('Tabel Data Simulasi Lab Maya (Catatan: Nilai merupakan Data Simulasi edukatif)', margin, y);
  y += 4;

  const labRows =
    state.labTrials.length > 0
      ? state.labTrials.map((t) => [
          `#${t.percobaanKe}`,
          sanitizeForPdf(t.namaTujuan),
          `${t.jarakKm} km (${t.jarakPetaCm} cm)`,
          `${t.faktorJalan.toFixed(1)}x`,
          `Rp ${t.selisihHargaPerKg.toLocaleString('id-ID')}`,
          `Rp ${t.biayaAngkutPerKg.toLocaleString('id-ID')}`,
          `Rp ${t.surplusBersihPerKg.toLocaleString('id-ID')}`,
          `${t.rasioTabunganPersen}%`,
        ])
      : [['-', 'Belum ada data percobaan direkam', '-', '-', '-', '-', '-', '-']];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Uji', 'Tujuan', 'Jarak', 'Faktor Jalan', 'Selisih/kg', 'Ongkos/kg', 'Surplus/kg', 'Tabungan']],
    body: labRows,
    styles: { fontSize: 7.8, cellPadding: 2 },
    headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // Misi 4 + Grafik Canvas
  addSectionHeader('MISI 4: OLAH DATA & GRAFIK (DATA SIMULASI)');
  if (lineChartDataUrl) {
    ensureSpace(64);
    doc.addImage(lineChartDataUrl, 'PNG', margin, y, maxContentWidth, 55);
    y += 59;
  }
  if (chartDataUrl) {
    ensureSpace(68);
    doc.addImage(chartDataUrl, 'PNG', margin, y, maxContentWidth, 58);
    y += 62;
  }
  addLabelValueBlock('Interpretasi Pola Data Siswa:', state.misi4Interpretasi);

  // Misi 5
  addSectionHeader('MISI 5: RANCANG SOLUSI TEKNOLOGI & SOSIAL');
  addLabelValueBlock('Strategi Utama Pilihan:', state.misi5StrategiUtama);
  addLabelValueBlock('Rancangan Solusi Desa & Keluarga:', state.misi5Rancangan);
  addLabelValueBlock('Alasan Berbasis Data Lab Maya:', state.misi5AlasanData);
  addLabelValueBlock('Prediksi Dampak bagi Warga Karangharjo:', state.misi5Prediksi);

  // Misi 6
  addSectionHeader('MISI 6: SIMPULKAN & REFLEKSI DIRI');
  addLabelValueBlock('Kesimpulan terhadap Dugaan Awal (Hipotesis):', state.misi6KesimpulanHipotesis);
  addLabelValueBlock('Jejak Asal-Usul & Nilai Keluarga Siswa:', state.misi6SilsilahKeluarga);
  addLabelValueBlock('Refleksi Norma & Literasi Finansial Pribadi:', state.misi6RefleksiKeuangan);

  // Misi 7 & Lencana
  addSectionHeader('MISI 7 & 8: HASIL EVALUASI & LENCANA PENJELAJAH');
  const quizSummary = calculateQuizScore(state.misi7Answers);
  const badgeNames = state.earnedBadges
    .map((id) => LESSON_CONFIG.badgesList.find((b) => b.id === id)?.name)
    .filter(Boolean)
    .join(', ');

  addLabelValueBlock(
    'Skor Evaluasi Pemahaman:',
    `${quizSummary.score} / 100 (${quizSummary.correctCount} benar dari ${quizSummary.total} soal)`
  );
  addLabelValueBlock('Lencana Penjelajah yang Diraih:', badgeNames || 'Belum ada lencana');

  const safeName = (state.identity.nama || 'Siswa')
    .trim()
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .replace(/\s+/g, '_');
  const filename = `LKPD_KeluargaAwalKehidupan_${safeName || 'Siswa'}.pdf`;
  doc.save(filename);
  return filename;
}
