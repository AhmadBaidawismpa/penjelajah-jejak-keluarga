import React, { useState } from 'react';
import { X, Download, BookCheck, FileCode2, Users, BookOpen } from 'lucide-react';
import { LESSON_CONFIG } from '../config/lessonConfig';
import { TeacherRecapTab } from './TeacherRecapTab';

interface TeacherGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TeacherGuideModal: React.FC<TeacherGuideModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'guide' | 'recap'>('guide');
  const [downloading, setDownloading] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<string>('');

  if (!isOpen) return null;

  const handleDownloadStandaloneHtml = async () => {
    setDownloading(true);
    setDownloadStatus('');
    if (window.location.protocol === 'file:') {
      setDownloading(false);
      setDownloadStatus(
        'Anda sedang membuka versi HTML portabel offline secara langsung. Anda cukup menyalin atau membagikan berkas .html ini ke perangkat lain.'
      );
      return;
    }
    try {
      const response = await fetch('/LKPD-IPS7-Karangharjo-Mandiri.html', { cache: 'no-store' });
      if (!response.ok) {
        throw new Error('Gagal mengambil berkas HTML');
      }
      const htmlContent = await response.text();
      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'LKPD-IPS7-Karangharjo-Mandiri.html';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
      setDownloadStatus('Berhasil diunduh! Buka file LKPD-IPS7-Karangharjo-Mandiri.html di browser apa saja (online maupun offline).');
    } catch {
      const fallbackLink = document.createElement('a');
      fallbackLink.href = '/LKPD-IPS7-Karangharjo-Mandiri.html';
      fallbackLink.download = 'LKPD-IPS7-Karangharjo-Mandiri.html';
      document.body.appendChild(fallbackLink);
      fallbackLink.click();
      fallbackLink.remove();
      setDownloadStatus('Mengunduh file HTML mandiri...');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-guide-title"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-xl space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 id="teacher-guide-title" className="font-display text-xl font-bold text-slate-900">
              Panduan Guru &amp; Informasi Ilmiah (Langkah 0)
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              {LESSON_CONFIG.identitas.sekolahDefault} · Pengembang: Ahmad Baidawi-SMP AL FALAH-Silo
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan guru"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tab Switcher: Panduan vs Rekap Siswa (Firebase) */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'guide'}
            onClick={() => setActiveTab('guide')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold min-h-[40px] transition-colors ${
              activeTab === 'guide'
                ? 'bg-emerald-700 text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Panduan Guru</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'recap'}
            onClick={() => setActiveTab('recap')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold min-h-[40px] transition-colors ${
              activeTab === 'recap'
                ? 'bg-emerald-700 text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>Rekap Siswa (Firebase)</span>
          </button>
        </div>

        {activeTab === 'recap' ? (
          <TeacherRecapTab />
        ) : (
          <>
            {/* Unduh Versi HTML Mandiri Offline */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-1.5">
                <FileCode2 className="h-4 w-4" aria-hidden="true" />
                Versi Satu File HTML Mandiri (Kompatibel Semua Browser)
              </h3>
              <p className="text-xs text-slate-700 leading-relaxed">
                Guru dapat mengunduh file tunggal <code>.html</code> dan langsung membukanya di Chrome, Edge, Firefox, Safari, maupun browser HP tanpa perlu server.
              </p>
            </div>
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadStandaloneHtml}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{downloading ? 'Menyiapkan...' : 'Unduh HTML Mandiri'}</span>
            </button>
          </div>
          {downloadStatus && (
            <p className="text-xs font-semibold text-emerald-800">{downloadStatus}</p>
          )}
        </div>

        {/* Ringkasan Langkah 0 */}
        <div className="space-y-4 text-sm text-slate-800 leading-relaxed">
          <section className="space-y-2">
            <h3 className="font-display font-bold text-slate-900 text-base">
              1. Peta Konsep Inti &amp; Miskonsepsi Siswa
            </h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Keberadaan Diri &amp; Keluarga:</strong> Silsilah keluarga inti/besar dan sejarah lisan (bukan sekadar hafalan nama, melainkan nilai dan peran keluarga).
              </li>
              <li>
                <strong>Lokasi &amp; Interaksi Keruangan:</strong> Lokasi absolut (lintang-bujur, 8°12&apos; LS, 113°52&apos; BT) vs lokasi relatif (lereng Argopuro); 3 syarat Edward Ullman (Saling Melengkapi, Kesempatan Antara, Kemudahan Transfer).
              </li>
              <li>
                <strong>Sosialisasi, Nilai &amp; Norma:</strong> Nilai bersifat ideal/abstrak, norma berupa aturan bersanksi (cara, kebiasaan, tata kelaku, adat); agen sosialisasi (keluarga, sebaya, sekolah, media).
              </li>
              <li>
                <strong>Kebutuhan &amp; Literasi Finansial:</strong> Kelangkaan, pembedaan kebutuhan primer/sekunder vs keinginan tersier, dan target tabungan keluarga ≥ 10%.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-display font-bold text-slate-900 text-base">
              2. Model Ilmiah &amp; Matematis Lab Maya
            </h3>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono-data text-xs space-y-1 text-slate-800">
              <p>Skala Peta 1 : 50.000 → Jarak_peta (cm) = Jarak_nyata (km) × 2</p>
              <p>Biaya_angkut (Rp/kg) = Jarak_nyata (km) × Rp 150 × Faktor_Kondisi_Jalan (1,0–1,8)</p>
              <p>Surplus_bersih (Rp/kg) = Selisih_Harga_Komoditas − Biaya_angkut</p>
              <p>Rasio_Tabungan (%) = [(Pendapatan − Primer − Sekunder − Tersier) / Pendapatan] × 100%</p>
            </div>
          </section>

            <section className="space-y-2">
              <h3 className="font-display font-bold text-slate-900 text-base">
                3. Panduan Singkat Mengedit &amp; Membagikan
              </h3>
              <ol className="list-decimal pl-5 space-y-1">
                <li>
                  Buka file <code>src/config/lessonConfig.ts</code> (atau bagian <code>KONFIGURASI</code> pada file HTML mandiri) untuk mengubah nama sekolah, desa lokal, tarif simulasi, atau soal evaluasi.
                </li>
                <li>
                  Siswa mengerjakan secara berurutan dari Tahap 0 hingga Tahap 8. Semua jawaban tersimpan otomatis di peramban (<code>localStorage</code>) dan terekam ke database Firebase (<code>Anonymous Auth</code>).
                </li>
                <li>
                  Guru dapat memantau progres &amp; mengunduh rekap CSV langsung dari tab <strong>Rekap Siswa (Firebase)</strong> di atas, sementara siswa juga dapat mengunduh PDF di Tahap 8.
                </li>
              </ol>
            </section>

            <section className="space-y-2 border-t border-slate-200 pt-4">
              <h3 className="font-display font-bold text-slate-900 text-base flex items-center gap-1.5">
                <BookCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                Fakta Sains &amp; Sumber Rujukan
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                {LESSON_CONFIG.sumberRujukan.map((ref, idx) => (
                  <li key={idx}>{ref}</li>
                ))}
              </ul>
            </section>
          </div>
          </>
        )}
      </div>
    </div>
  );
};
