import React, { useEffect, useRef } from 'react';
import { BarChart3, Calculator, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { LabTrial } from '../types/lesson';
import { MascotGuide } from './MascotGuide';

interface DataAnalysisCanvasProps {
  trials: LabTrial[];
  interpretasi: string;
  onUpdateInterpretasi: (value: string) => void;
  onChartDataUrl: (dataUrl: string) => void;
  onLineChartDataUrl?: (dataUrl: string) => void;
  onPlayTone: (type: 'click') => void;
}

export const DataAnalysisCanvas: React.FC<DataAnalysisCanvasProps> = ({
  trials,
  interpretasi,
  onUpdateInterpretasi,
  onChartDataUrl,
  onLineChartDataUrl,
  onPlayTone,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lineCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const avgBiaya =
    trials.length > 0
      ? Math.round(trials.reduce((acc, t) => acc + t.biayaAngkutPerKg, 0) / trials.length)
      : 0;
  const avgSurplus =
    trials.length > 0
      ? Math.round(trials.reduce((acc, t) => acc + t.surplusBersihPerKg, 0) / trials.length)
      : 0;
  const avgTabungan =
    trials.length > 0
      ? Math.round(trials.reduce((acc, t) => acc + t.rasioTabunganPersen, 0) / trials.length)
      : 0;
  const bestTrial =
    trials.length > 0
      ? [...trials].sort((a, b) => b.surplusBersihPerKg - a.surplusBersihPerKg)[0]
      : null;

  const surplusDelta =
    trials.length >= 2
      ? trials[trials.length - 1].surplusBersihPerKg - trials[0].surplusBersihPerKg
      : 0;

  // 1. Grafik Batang Perbandingan Biaya Angkut vs Surplus Bersih
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 760;
    const height = 340;
    canvas.width = width;
    canvas.height = height;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Grafik Perbandingan Biaya Angkut vs Surplus Bersih (Data Simulasi)', 24, 28);

    ctx.fillStyle = '#64748b';
    ctx.font = '12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Satuan sumbu vertikal: Rupiah per kilogram (Rp/kg)', 24, 48);

    ctx.fillStyle = '#d97706';
    ctx.fillRect(500, 18, 14, 14);
    ctx.fillStyle = '#334155';
    ctx.font = '12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Biaya Angkut/kg', 520, 29);

    ctx.fillStyle = '#15803d';
    ctx.fillRect(630, 18, 14, 14);
    ctx.fillStyle = '#334155';
    ctx.fillText('Surplus Bersih/kg', 650, 29);

    const padLeft = 78;
    const padRight = 28;
    const padTop = 72;
    const padBottom = 56;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;

    if (trials.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '14px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Belum ada data simulasi dari Misi 3.', width / 2, height / 2);
      ctx.textAlign = 'left';
      onChartDataUrl(canvas.toDataURL('image/png'));
      return;
    }

    const allVals = trials.flatMap((t) => [t.biayaAngkutPerKg, t.surplusBersihPerKg, 0]);
    const maxVal = Math.max(4000, ...allVals);
    const minVal = Math.min(0, ...allVals);
    const span = maxVal - minVal || 1;

    const valToY = (v: number) => padTop + ((maxVal - v) / span) * chartH;
    const zeroY = valToY(0);

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    const steps = 5;
    for (let i = 0; i <= steps; i++) {
      const v = Math.round(minVal + (span / steps) * i);
      const y = valToY(v);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`Rp ${v.toLocaleString('id-ID')}`, padLeft - 8, y + 4);
    }

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padLeft, zeroY);
    ctx.lineTo(width - padRight, zeroY);
    ctx.stroke();

    const groupW = chartW / trials.length;
    const barW = Math.min(34, groupW * 0.28);

    trials.forEach((t, idx) => {
      const centerX = padLeft + groupW * idx + groupW / 2;

      const yBiaya = valToY(t.biayaAngkutPerKg);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(centerX - barW - 3, yBiaya, barW, zeroY - yBiaya);

      ctx.fillStyle = '#92400e';
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${t.biayaAngkutPerKg}`, centerX - barW / 2 - 3, yBiaya - 5);

      const ySurplus = valToY(t.surplusBersihPerKg);
      ctx.fillStyle = t.surplusBersihPerKg >= 0 ? '#15803d' : '#dc2626';
      if (t.surplusBersihPerKg >= 0) {
        ctx.fillRect(centerX + 3, ySurplus, barW, zeroY - ySurplus);
        ctx.fillStyle = '#14532d';
        ctx.fillText(`${t.surplusBersihPerKg}`, centerX + barW / 2 + 3, ySurplus - 5);
      } else {
        ctx.fillRect(centerX + 3, zeroY, barW, ySurplus - zeroY);
        ctx.fillStyle = '#991b1b';
        ctx.fillText(`${t.surplusBersihPerKg}`, centerX + barW / 2 + 3, ySurplus + 12);
      }

      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`Uji #${t.percobaanKe}`, centerX, height - 28);
      ctx.fillStyle = '#64748b';
      ctx.font = '10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${t.namaTujuan} (${t.faktorJalan.toFixed(1)}x)`, centerX, height - 13);
    });

    ctx.textAlign = 'left';
    onChartDataUrl(canvas.toDataURL('image/png'));
  }, [trials, onChartDataUrl]);

  // 2. Grafik Garis Dinamis Tren Surplus per kg
  useEffect(() => {
    const canvas = lineCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 760;
    const height = 310;
    canvas.width = width;
    canvas.height = height;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Grafik Garis Tren Surplus per kg Antar Percobaan (Data Simulasi)', 24, 28);

    ctx.fillStyle = '#64748b';
    ctx.font = '12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Memantau perubahan keuntungan bersih petani (Rp/kg) setiap kali uji ditambah di Misi 3', 24, 48);

    // Legenda status titik
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(520, 24, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.font = '11.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Untung (>= Rp 0)', 531, 28);

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(645, 24, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillText('Rugi (< Rp 0)', 656, 28);

    const padLeft = 82;
    const padRight = 34;
    const padTop = 72;
    const padBottom = 56;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;

    if (trials.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '14px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Belum ada data percobaan. Rekam uji di Misi 3 untuk melihat tren garis.', width / 2, height / 2);
      ctx.textAlign = 'left';
      onLineChartDataUrl?.(canvas.toDataURL('image/png'));
      return;
    }

    const surplusVals = trials.map((t) => t.surplusBersihPerKg);
    const maxVal = Math.max(2500, ...surplusVals, 0) + 400;
    const minVal = Math.min(0, ...surplusVals) - (Math.min(0, ...surplusVals) < 0 ? 400 : 0);
    const span = maxVal - minVal || 1;

    const valToY = (v: number) => padTop + ((maxVal - v) / span) * chartH;
    const zeroY = valToY(0);

    // Zona latar hijau lembut di atas nol & merah lembut di bawah nol
    ctx.fillStyle = 'rgba(21, 128, 61, 0.045)';
    ctx.fillRect(padLeft, padTop, chartW, Math.max(0, zeroY - padTop));
    if (zeroY < padTop + chartH) {
      ctx.fillStyle = 'rgba(220, 38, 38, 0.045)';
      ctx.fillRect(padLeft, zeroY, chartW, padTop + chartH - zeroY);
    }

    // Grid horizontal
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const v = Math.round(minVal + (span / steps) * i);
      const y = valToY(v);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`Rp ${v.toLocaleString('id-ID')}`, padLeft - 8, y + 4);
    }

    // Garis titik impas Rp 0
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(padLeft, zeroY);
    ctx.lineTo(width - padRight, zeroY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('Impas Rp 0', width - padRight, zeroY - 5);

    // Hitung koordinat titik-titik percobaan
    const points = trials.map((t, idx) => {
      const x =
        trials.length === 1
          ? padLeft + chartW / 2
          : padLeft + (chartW / (trials.length - 1)) * idx;
      const y = valToY(t.surplusBersihPerKg);
      return { x, y, trial: t };
    });

    // Garis penghubung tren
    if (points.length >= 2) {
      ctx.strokeStyle = '#0f766e';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      points.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }

    // Titik data, label nilai, & label sumbu X
    points.forEach((p) => {
      const isPositive = p.trial.surplusBersihPerKg >= 0;
      const pointColor = isPositive ? '#15803d' : '#dc2626';

      // Garis panduan vertikal putus-putus ke sumbu bawah
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x, padTop + chartH);
      ctx.stroke();

      // Lingkaran titik
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pointColor;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();

      // Nilai Rp di atas/bawah titik
      ctx.fillStyle = isPositive ? '#14532d' : '#991b1b';
      ctx.font = 'bold 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const labelY = p.y - 12 < padTop + 8 ? p.y + 18 : p.y - 11;
      ctx.fillText(`Rp ${p.trial.surplusBersihPerKg.toLocaleString('id-ID')}`, p.x, labelY);

      // Label X
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`Uji #${p.trial.percobaanKe}`, p.x, height - 28);
      ctx.fillStyle = '#64748b';
      ctx.font = '10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${p.trial.namaTujuan} (${p.trial.faktorJalan.toFixed(1)}x)`, p.x, height - 13);
    });

    ctx.textAlign = 'left';
    onLineChartDataUrl?.(canvas.toDataURL('image/png'));
  }, [trials, onLineChartDataUrl]);

  return (
    <div className="space-y-6">
      <MascotGuide
        mascot="dara"
        message="Sekarang mari kita olah data hasil Lab Maya secara matematis! Perhatikan rata-rata biaya angkut, grafik batang perbandingan, serta grafik garis tren Surplus per kg yang otomatis memperbarui diri sesuai percobaanmu di Misi 3."
        hint1="Bandingkan tinggi batang Biaya Angkut (oranye) dengan kurva tren Surplus Bersih per kg pada tujuan Pasar Silo vs Kota Jember."
        hint2="Jelaskan: semakin jauh jarak dan semakin tinggi faktor kerusakan jalan, maka biaya angkut naik sehingga garis tren surplus bersih menurun."
        onPlayClick={() => onPlayTone('click')}
      />

      {/* Ringkasan Statistik Otomatis */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-bold text-slate-900 text-base sm:text-lg flex items-center gap-2">
            <Calculator className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            Hasil Perhitungan Otomatis ({trials.length} Data Simulasi)
          </h3>
          <span className="text-xs text-slate-600 font-mono-data">
            Rumus: Biaya = Jarak × Rp 150 × Faktor Jalan
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-600">Rata-rata Biaya Angkut</p>
            <p className="font-mono-data text-lg font-bold text-amber-800 mt-1">
              Rp {avgBiaya.toLocaleString('id-ID')} / kg
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-600">Rata-rata Surplus Bersih</p>
            <p
              className={`font-mono-data text-lg font-bold mt-1 ${
                avgSurplus >= 0 ? 'text-emerald-800' : 'text-rose-800'
              }`}
            >
              Rp {avgSurplus.toLocaleString('id-ID')} / kg
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-600">Rata-rata Rasio Tabungan</p>
            <p className="font-mono-data text-lg font-bold text-slate-900 mt-1">{avgTabungan}%</p>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5">
            <p className="text-xs text-emerald-900 font-semibold">Skenario Paling Optimal</p>
            <p className="font-mono-data text-sm font-bold text-emerald-950 mt-1">
              {bestTrial
                ? `Uji #${bestTrial.percobaanKe} (${bestTrial.namaTujuan}: Rp ${bestTrial.surplusBersihPerKg.toLocaleString('id-ID')}/kg)`
                : '-'}
            </p>
          </div>
        </div>
      </div>

      {/* Grafik Garis Dinamis Tren Surplus per kg */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            Tren Dinamis Surplus per kg (Otomatis dari Misi 3)
          </h3>

          {trials.length >= 2 && (
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold font-mono-data ${
                surplusDelta > 0
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : surplusDelta < 0
                  ? 'border-rose-300 bg-rose-50 text-rose-900'
                  : 'border-slate-300 bg-slate-50 text-slate-800'
              }`}
            >
              {surplusDelta > 0 ? (
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : surplusDelta < 0 ? (
                <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {surplusDelta > 0
                  ? `Tren Naik (+Rp ${surplusDelta.toLocaleString('id-ID')}/kg)`
                  : surplusDelta < 0
                  ? `Tren Turun (-Rp ${Math.abs(surplusDelta).toLocaleString('id-ID')}/kg)`
                  : 'Tren Stabil (Rp 0/kg)'}
              </span>
            </div>
          )}
        </div>

        <div className="w-full overflow-x-auto rounded-lg border border-slate-200 bg-white p-2">
          <canvas ref={lineCanvasRef} className="w-full max-w-[760px] h-auto mx-auto block" />
        </div>
      </div>

      {/* Grafik Batang Perbandingan */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            Perbandingan Biaya Angkut vs Surplus Bersih
          </h3>
          <span className="text-xs text-slate-500">Kedua grafik otomatis masuk ke file PDF LKPD</span>
        </div>

        <div className="w-full overflow-x-auto rounded-lg border border-slate-200 bg-white p-2">
          <canvas ref={canvasRef} className="w-full max-w-[760px] h-auto mx-auto block" />
        </div>
      </div>

      {/* Interpretasi Siswa */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <label htmlFor="misi4-interpretasi" className="block font-display font-bold text-slate-900 text-base">
          Interpretasi Pola Data (Wajib Diisi)
        </label>
        <p className="text-sm text-slate-600">
          Berdasarkan grafik garis tren Surplus per kg dan grafik perbandingan di atas, jelaskan bagaimana jarak tujuan dan kondisi jalan memengaruhi biaya angkut serta keuntungan petani Desa Karangharjo!
        </p>
        <textarea
          id="misi4-interpretasi"
          rows={4}
          value={interpretasi}
          onChange={(e) => onUpdateInterpretasi(e.target.value)}
          placeholder="Contoh: Dari grafik garis tren terlihat bahwa saat uji pindah ke Kota Jember (32 km) dengan kondisi jalan rusak, Surplus per kg turun drastis atau rugi, sedangkan di Pasar Silo (12 km) surplus tetap tinggi..."
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
        />
      </div>
    </div>
  );
};
