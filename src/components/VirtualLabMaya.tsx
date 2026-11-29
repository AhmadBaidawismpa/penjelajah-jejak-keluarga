import React, { useState } from 'react';
import {
  MapPin,
  Truck,
  Wallet,
  PlusCircle,
  Trash2,
  Info,
  CheckCircle2,
  AlertTriangle,
  XOctagon,
} from 'lucide-react';
import { LESSON_CONFIG } from '../config/lessonConfig';
import { LabTrial } from '../types/lesson';
import { MascotGuide } from './MascotGuide';

interface VirtualLabMayaProps {
  trials: LabTrial[];
  variabelBebas: string;
  variabelTerikat: string;
  variabelKontrol: string;
  catatan: string;
  onAddTrial: (trial: LabTrial) => void;
  onRemoveTrial: (id: string) => void;
  onUpdateField: (field: 'variabelBebas' | 'variabelTerikat' | 'variabelKontrol' | 'catatan', value: string) => void;
  onPlayTone: (type: 'click' | 'record' | 'error') => void;
}

export const VirtualLabMaya: React.FC<VirtualLabMayaProps> = ({
  trials,
  variabelBebas,
  variabelTerikat,
  variabelKontrol,
  catatan,
  onAddTrial,
  onRemoveTrial,
  onUpdateField,
  onPlayTone,
}) => {
  // Parameter Kontrol Simulasi Lab Maya
  const [tujuanWilayah, setTujuanWilayah] = useState<'silo' | 'jember'>('silo');
  const [faktorJalan, setFaktorJalan] = useState<number>(1.2); // 1.0 (aspal mulus) - 1.8 (terjal berlubang)
  const [selisihHargaPerKg, setSelisihHargaPerKg] = useState<number>(3600); // Rp 1.500 - Rp 6.000
  const [pendapatanKeluarga, setPendapatanKeluarga] = useState<number>(2600000); // Rp 1.500.000 - Rp 5.000.000
  const [persenTersier, setPersenTersier] = useState<number>(15); // 5% - 45%

  // Model Ilmiah Peta & Interaksi Antarwilayah (Edward Ullman)
  const wilayahObj = LESSON_CONFIG.simulasi.wilayah[tujuanWilayah];
  const jarakKm = wilayahObj.jarakKm;
  // J_nyata (km) = (J_peta (cm) * 50.000) / 100.000 => J_peta (cm) = J_nyata * 2
  const jarakPetaCm = Math.round((jarakKm * 100000) / LESSON_CONFIG.simulasi.skalaPeta);
  const biayaAngkutPerKg = Math.round(
    jarakKm * LESSON_CONFIG.simulasi.tarifDasarPerKmKg * faktorJalan
  );
  const surplusBersihPerKg = selisihHargaPerKg - biayaAngkutPerKg;

  let statusInteraksi: LabTrial['statusInteraksi'] = 'Kuat (Menguntungkan)';
  if (surplusBersihPerKg <= 0) {
    statusInteraksi = 'Lemah (Rugi Ongkos)';
  } else if (surplusBersihPerKg < 1000) {
    statusInteraksi = 'Sedang (Tipis)';
  }

  // Model Ilmiah Literasi Finansial Keluarga
  const biayaPrimer = LESSON_CONFIG.simulasi.biayaPrimerMinimal;
  const biayaSekunderSosial = Math.round(
    (LESSON_CONFIG.simulasi.persenSekunderSosial / 100) * pendapatanKeluarga
  );
  const biayaTersier = Math.round((persenTersier / 100) * pendapatanKeluarga);
  const saldoTabungan = pendapatanKeluarga - (biayaPrimer + biayaSekunderSosial + biayaTersier);
  const rasioTabunganPersen = Math.round((saldoTabungan / pendapatanKeluarga) * 100);

  const kondisiJalanLabel =
    faktorJalan <= 1.15
      ? 'Aspal Baik'
      : faktorJalan <= 1.45
      ? 'Berbatu Sedang'
      : 'Terjal Berlubang';

  const handleRecordData = () => {
    onPlayTone('record');
    const newTrial: LabTrial = {
      id: `trial-${Date.now()}`,
      percobaanKe: trials.length + 1,
      tujuanWilayah,
      namaTujuan: tujuanWilayah === 'silo' ? 'Pasar Silo' : 'Kota Jember',
      jarakKm,
      jarakPetaCm,
      faktorJalan: Number(faktorJalan.toFixed(1)),
      selisihHargaPerKg,
      biayaAngkutPerKg,
      surplusBersihPerKg,
      statusInteraksi,
      pendapatanKeluarga,
      persenTersier,
      rasioTabunganPersen,
    };
    onAddTrial(newTrial);
  };

  return (
    <div className="space-y-6">
      <MascotGuide
        mascot="raka"
        message="Selamat datang di Lab Maya Karangharjo! Ubah slider kondisi jalan, selisih harga, tujuan pasar, serta anggaran keluarga. Amati pergerakan jalur pada peta lalu klik 'Rekam Data' minimal 3 kali percobaan berbeda."
        hint1="Coba bandingkan pengiriman ke Pasar Silo (12 km) dan Kota Jember (32 km) pada kondisi jalan berlubang (faktor 1,6–1,8)."
        hint2="Lihat kapan keuntungan bersih (Surplus/kg) berubah menjadi negatif (Rugi Ongkos) dan bagaimana porsi keinginan (Tersier %) memengaruhi rasio tabungan minimal 10%."
        onPlayClick={() => onPlayTone('click')}
      />

      {/* Two-Zone Sandbox Layout: Stage (65%) + Control Deck (35%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT / TOP ZONE: Interactive Visual Stage */}
        <div className="lg:col-span-7 space-y-5">
          {/* Peta Interaktif Interaksi Keruangan */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  Peta Interaksi Keruangan: Lereng Argopuro – Jember
                </h3>
                <p className="text-xs text-slate-600 font-mono-data">
                  Skala Peta 1 : 50.000 · 1 cm = 0,5 km · Data Simulasi
                </p>
              </div>

              {/* Dual-coded status indicator (Icon + Text, never hue-only) */}
              <div
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                  statusInteraksi === 'Kuat (Menguntungkan)'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                    : statusInteraksi === 'Sedang (Tipis)'
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-rose-300 bg-rose-50 text-rose-900'
                }`}
              >
                {statusInteraksi === 'Kuat (Menguntungkan)' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : statusInteraksi === 'Sedang (Tipis)' ? (
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <XOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{statusInteraksi}</span>
              </div>
            </div>

            {/* SVG Interactive Map */}
            <div className="rounded-lg border border-slate-200 bg-[#EEF5EE] overflow-hidden">
              <svg
                viewBox="0 0 640 310"
                className="w-full h-auto block"
                role="img"
                aria-label="Peta simulasi interaksi antarwilayah Desa Karangharjo, Pasar Kecamatan Silo, dan Kota Jember"
              >
                {/* Kontur Topografi Lereng Argopuro / Gumitir */}
                <defs>
                  <linearGradient id="argopuroGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#d1fae5" />
                    <stop offset="60%" stopColor="#ecfdf5" />
                    <stop offset="100%" stopColor="#f8fafc" />
                  </linearGradient>
                </defs>
                <rect width="640" height="310" fill="url(#argopuroGrad)" />

                {/* Garis Astronomis Lintang & Bujur */}
                <line x1="0" y1="90" x2="640" y2="90" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth="0.8" />
                <line x1="0" y1="210" x2="640" y2="210" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth="0.8" />
                <line x1="160" y1="0" x2="160" y2="310" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth="0.8" />
                <line x1="420" y1="0" x2="420" y2="310" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth="0.8" />
                <text x="10" y="84" fontSize="9.5" fill="#475569" fontFamily="monospace">
                  8°10&apos; LS
                </text>
                <text x="10" y="204" fontSize="9.5" fill="#475569" fontFamily="monospace">
                  8°14&apos; LS
                </text>
                <text x="165" y="16" fontSize="9.5" fill="#475569" fontFamily="monospace">
                  113°42&apos; BT
                </text>
                <text x="425" y="16" fontSize="9.5" fill="#475569" fontFamily="monospace">
                  113°52&apos; BT
                </text>

                {/* Ilustrasi Gunung Argopuro di Timur Laut */}
                <path
                  d="M 470 110 L 545 32 L 620 110 Z"
                  fill="#86efac"
                  stroke="#15803d"
                  strokeWidth="1.5"
                />
                <path d="M 522 58 L 545 32 L 568 58 L 555 54 L 545 62 L 534 53 Z" fill="#dcfce7" />
                <text x="545" y="124" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#14532d">
                  Peg. Argopuro / Gumitir
                </text>

                {/* Rute Karangharjo -> Pasar Silo */}
                <path
                  d="M 505 185 Q 415 215 335 190"
                  fill="none"
                  stroke={tujuanWilayah === 'silo' ? '#cbd5e1' : '#e2e8f0'}
                  strokeWidth={6 + (faktorJalan - 1) * 2}
                  strokeLinecap="round"
                />
                <path
                  d="M 505 185 Q 415 215 335 190"
                  fill="none"
                  stroke={
                    surplusBersihPerKg > 1000
                      ? '#15803d'
                      : surplusBersihPerKg > 0
                      ? '#d97706'
                      : '#dc2626'
                  }
                  strokeWidth={tujuanWilayah === 'silo' ? 4 : 2}
                  className={tujuanWilayah === 'silo' && surplusBersihPerKg > 0 ? 'animate-route-flow' : ''}
                />

                {/* Rute Pasar Silo -> Kota Jember */}
                <path
                  d="M 335 190 Q 225 140 115 160"
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth="6"
                  strokeLinecap="round"
                  opacity={tujuanWilayah === 'jember' ? 1 : 0.45}
                />
                {tujuanWilayah === 'jember' && (
                  <path
                    d="M 335 190 Q 225 140 115 160"
                    fill="none"
                    stroke={
                      surplusBersihPerKg > 1000
                        ? '#15803d'
                        : surplusBersihPerKg > 0
                        ? '#d97706'
                        : '#dc2626'
                    }
                    strokeWidth="4"
                    className={surplusBersihPerKg > 0 ? 'animate-route-flow' : ''}
                  />
                )}

                {/* Node 1: Desa Karangharjo (Asal) */}
                <g transform="translate(505, 185)">
                  <circle r="18" fill="#15803d" stroke="#ffffff" strokeWidth="3" />
                  <text y="4" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
                    KH
                  </text>
                  <rect x="-78" y="24" width="156" height="44" rx="6" fill="#ffffff" stroke="#bbf7d0" />
                  <text y="39" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
                    Desa Karangharjo
                  </text>
                  <text y="53" textAnchor="middle" fontSize="9.5" fill="#475569">
                    480 mdpl · Surplus Kopi &amp; Sayur
                  </text>
                </g>

                {/* Node 2: Pasar Kecamatan Silo */}
                <g
                  transform="translate(335, 190)"
                  onClick={() => {
                    setTujuanWilayah('silo');
                    onPlayTone('click');
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <circle
                    r={tujuanWilayah === 'silo' ? 19 : 15}
                    fill={tujuanWilayah === 'silo' ? '#d97706' : '#0284c7'}
                    stroke="#ffffff"
                    strokeWidth="3"
                  />
                  <text y="4" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff">
                    SL
                  </text>
                  <rect x="-72" y="24" width="144" height="42" rx="6" fill="#ffffff" stroke="#fde68a" />
                  <text y="39" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">
                    Pasar Kec. Silo
                  </text>
                  <text y="53" textAnchor="middle" fontSize="9.5" fill="#475569">
                    12 km (24 cm peta) · Antara
                  </text>
                </g>

                {/* Node 3: Kota Jember */}
                <g
                  transform="translate(115, 160)"
                  onClick={() => {
                    setTujuanWilayah('jember');
                    onPlayTone('click');
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <circle
                    r={tujuanWilayah === 'jember' ? 19 : 15}
                    fill={tujuanWilayah === 'jember' ? '#d97706' : '#475569'}
                    stroke="#ffffff"
                    strokeWidth="3"
                  />
                  <text y="4" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff">
                    JB
                  </text>
                  <rect x="-72" y="24" width="144" height="42" rx="6" fill="#ffffff" stroke="#cbd5e1" />
                  <text y="39" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">
                    Kota Jember
                  </text>
                  <text y="53" textAnchor="middle" fontSize="9.5" fill="#475569">
                    32 km (64 cm peta) · Pusat
                  </text>
                </g>

                {/* Kompas Utara (Orientasi Peta) */}
                <g transform="translate(42, 46)">
                  <circle r="18" fill="#ffffff" stroke="#cbd5e1" />
                  <polygon points="0,-13 4,0 -4,0" fill="#dc2626" />
                  <polygon points="0,13 4,0 -4,0" fill="#64748b" />
                  <text y="-21" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">
                    U
                  </text>
                </g>

                {/* Skala Batang Peta */}
                <g transform="translate(22, 275)">
                  <rect x="0" y="0" width="50" height="6" fill="#0f172a" />
                  <rect x="50" y="0" width="50" height="6" fill="#ffffff" stroke="#0f172a" />
                  <text x="0" y="18" fontSize="9" fontFamily="monospace" fill="#334155">
                    0 km
                  </text>
                  <text x="50" y="18" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#334155">
                    5 km
                  </text>
                  <text x="100" y="18" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#334155">
                    10 km (Skala 1:50.000)
                  </text>
                </g>
              </svg>
            </div>

            {/* Panel Metrik Langsung (Tabular Numerals) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs text-slate-600">Jarak Nyata / Peta</p>
                <p className="font-mono-data text-base font-bold text-slate-900 mt-0.5">
                  {jarakKm} km · {jarakPetaCm} cm
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs text-slate-600">Biaya Angkut / kg</p>
                <p className="font-mono-data text-base font-bold text-slate-900 mt-0.5">
                  Rp {biayaAngkutPerKg.toLocaleString('id-ID')}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs text-slate-600">Selisih Harga / kg</p>
                <p className="font-mono-data text-base font-bold text-slate-900 mt-0.5">
                  Rp {selisihHargaPerKg.toLocaleString('id-ID')}
                </p>
              </div>
              <div
                className={`rounded-lg border p-3 ${
                  surplusBersihPerKg > 0
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-rose-200 bg-rose-50'
                }`}
              >
                <p className="text-xs text-slate-700">Surplus Bersih / kg</p>
                <p
                  className={`font-mono-data text-base font-bold mt-0.5 ${
                    surplusBersihPerKg > 0 ? 'text-emerald-900' : 'text-rose-900'
                  }`}
                >
                  Rp {surplusBersihPerKg.toLocaleString('id-ID')}
                </p>
              </div>
            </div>
          </div>

          {/* Simulasi Anggaran & Literasi Finansial Keluarga */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
                <Wallet className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                Simulasi Anggaran Keluarga Petani Karangharjo
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                  rasioTabunganPersen >= 10
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                    : rasioTabunganPersen >= 0
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-rose-300 bg-rose-50 text-rose-900'
                }`}
              >
                {rasioTabunganPersen >= 10
                  ? 'Sehat (Tabungan >= 10%)'
                  : rasioTabunganPersen >= 0
                  ? 'Waspada (Tabungan < 10%)'
                  : 'Defisit (Pengeluaran Berlebih)'}
              </span>
            </div>

            {/* Batang Proporsi Anggaran */}
            <div className="space-y-2">
              <div className="h-6 w-full rounded-lg overflow-hidden bg-slate-100 border border-slate-200 flex">
                <div
                  style={{ width: `${Math.min(100, (biayaPrimer / pendapatanKeluarga) * 100)}%` }}
                  className="bg-emerald-700 h-full transition-all"
                  title="Kebutuhan Primer"
                />
                <div
                  style={{
                    width: `${Math.min(
                      100,
                      (biayaSekunderSosial / pendapatanKeluarga) * 100
                    )}%`,
                  }}
                  className="bg-sky-600 h-full transition-all"
                  title="Kebutuhan Sekunder & Sosial"
                />
                <div
                  style={{ width: `${Math.min(100, persenTersier)}%` }}
                  className="bg-amber-500 h-full transition-all"
                  title="Keinginan / Tersier"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-slate-700 pt-1">
                <div>
                  <span className="font-semibold text-emerald-800">Primer:</span>{' '}
                  <span className="font-mono-data">Rp {biayaPrimer.toLocaleString('id-ID')}</span>
                </div>
                <div>
                  <span className="font-semibold text-sky-800">Sekunder (15%):</span>{' '}
                  <span className="font-mono-data">Rp {biayaSekunderSosial.toLocaleString('id-ID')}</span>
                </div>
                <div>
                  <span className="font-semibold text-amber-800">Tersier ({persenTersier}%):</span>{' '}
                  <span className="font-mono-data">Rp {biayaTersier.toLocaleString('id-ID')}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-900">Tabungan ({rasioTabunganPersen}%):</span>{' '}
                  <span className="font-mono-data font-bold">
                    Rp {saldoTabungan.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT / BOTTOM ZONE: Control Deck & Asumsi */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-5">
            <h3 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
              <Truck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Panel Variabel Eksperimen
            </h3>

            {/* Segmented Control Tujuan Pasar */}
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                1. Tujuan Distribusi Hasil Kebun
              </span>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setTujuanWilayah('silo');
                    onPlayTone('click');
                  }}
                  className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors min-h-[40px] ${
                    tujuanWilayah === 'silo'
                      ? 'bg-white text-emerald-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pasar Silo (12 km)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTujuanWilayah('jember');
                    onPlayTone('click');
                  }}
                  className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors min-h-[40px] ${
                    tujuanWilayah === 'jember'
                      ? 'bg-white text-emerald-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Kota Jember (32 km)
                </button>
              </div>
            </div>

            {/* Slider Kondisi Jalan */}
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
                <label htmlFor="slider-jalan">2. Faktor Kondisi Jalan Lereng</label>
                <span className="font-mono-data text-emerald-900">
                  {faktorJalan.toFixed(1)}x ({kondisiJalanLabel})
                </span>
              </div>
              <input
                id="slider-jalan"
                type="range"
                min="1.0"
                max="1.8"
                step="0.1"
                value={faktorJalan}
                onChange={(e) => setFaktorJalan(parseFloat(e.target.value))}
                className="w-full h-2.5 rounded-lg bg-slate-200"
              />
              <div className="flex justify-between text-[11px] text-slate-500 font-mono-data mt-1">
                <span>1.0x (Mulus)</span>
                <span>1.4x (Sedang)</span>
                <span>1.8x (Rusak/Terjal)</span>
              </div>
            </div>

            {/* Slider Selisih Harga Komoditas */}
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
                <label htmlFor="slider-harga">3. Selisih Harga Kopi Antarwilayah</label>
                <span className="font-mono-data text-emerald-900">
                  Rp {selisihHargaPerKg.toLocaleString('id-ID')}/kg
                </span>
              </div>
              <input
                id="slider-harga"
                type="range"
                min="1500"
                max="6000"
                step="300"
                value={selisihHargaPerKg}
                onChange={(e) => setSelisihHargaPerKg(parseInt(e.target.value, 10))}
                className="w-full h-2.5 rounded-lg bg-slate-200"
              />
              <div className="flex justify-between text-[11px] text-slate-500 font-mono-data mt-1">
                <span>Rp 1.500/kg</span>
                <span>Rp 3.600/kg</span>
                <span>Rp 6.000/kg</span>
              </div>
            </div>

            {/* Slider Pendapatan & Keinginan Tersier */}
            <div className="border-t border-slate-100 pt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
                  <label htmlFor="slider-pendapatan">4. Pendapatan Bulanan Keluarga</label>
                  <span className="font-mono-data text-emerald-900">
                    Rp {pendapatanKeluarga.toLocaleString('id-ID')}
                  </span>
                </div>
                <input
                  id="slider-pendapatan"
                  type="range"
                  min="1500000"
                  max="5000000"
                  step="100000"
                  value={pendapatanKeluarga}
                  onChange={(e) => setPendapatanKeluarga(parseInt(e.target.value, 10))}
                  className="w-full h-2.5 rounded-lg bg-slate-200"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
                  <label htmlFor="slider-tersier">5. Porsi Pengeluaran Keinginan (Tersier)</label>
                  <span className="font-mono-data text-amber-800">{persenTersier}%</span>
                </div>
                <input
                  id="slider-tersier"
                  type="range"
                  min="5"
                  max="45"
                  step="5"
                  value={persenTersier}
                  onChange={(e) => setPersenTersier(parseInt(e.target.value, 10))}
                  className="w-full h-2.5 rounded-lg bg-slate-200"
                />
              </div>
            </div>

            {/* Tombol Rekam Data */}
            <button
              type="button"
              onClick={handleRecordData}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors min-h-[44px]"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Rekam Data ke Tabel ({trials.length} / min. 3)
            </button>
          </div>

          {/* Asumsi & Keterbatasan Simulasi (Wajib terlihat siswa) */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
            <h4 className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
              <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
              Asumsi &amp; Keterbatasan Simulasi
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-800 leading-relaxed list-disc pl-4">
              {LESSON_CONFIG.simulasi.asumsiSimulasi.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Tabel Data Percobaan (Berlabel Data Simulasi) */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-slate-900 text-base sm:text-lg">
              Tabel Data Hasil Eksperimen Lab Maya
            </h3>
            <p className="text-xs text-amber-800 font-semibold">
              Label: Data Simulasi Edukatif · Minimal rekam 3 percobaan dengan variasi parameter berbeda
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th className="py-2.5 px-3 font-semibold">Uji</th>
                <th className="py-2.5 px-3 font-semibold">Tujuan</th>
                <th className="py-2.5 px-3 font-semibold">Jarak</th>
                <th className="py-2.5 px-3 font-semibold">Kondisi Jalan</th>
                <th className="py-2.5 px-3 font-semibold">Selisih/kg</th>
                <th className="py-2.5 px-3 font-semibold">Ongkos/kg</th>
                <th className="py-2.5 px-3 font-semibold">Surplus/kg</th>
                <th className="py-2.5 px-3 font-semibold">Tabungan</th>
                <th className="py-2.5 px-3 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {trials.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-6 text-center text-slate-500">
                    Belum ada data percobaan. Atur slider di atas lalu tekan tombol &ldquo;Rekam Data ke Tabel&rdquo;.
                  </td>
                </tr>
              ) : (
                trials.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-mono-data font-semibold">#{t.percobaanKe}</td>
                    <td className="py-2.5 px-3">{t.namaTujuan}</td>
                    <td className="py-2.5 px-3 font-mono-data">{t.jarakKm} km</td>
                    <td className="py-2.5 px-3 font-mono-data">{t.faktorJalan.toFixed(1)}x</td>
                    <td className="py-2.5 px-3 font-mono-data">
                      Rp {t.selisihHargaPerKg.toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-3 font-mono-data">
                      Rp {t.biayaAngkutPerKg.toLocaleString('id-ID')}
                    </td>
                    <td
                      className={`py-2.5 px-3 font-mono-data font-semibold ${
                        t.surplusBersihPerKg > 0 ? 'text-emerald-800' : 'text-rose-800'
                      }`}
                    >
                      Rp {t.surplusBersihPerKg.toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-3 font-mono-data">{t.rasioTabunganPersen}%</td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          onPlayTone('click');
                          onRemoveTrial(t.id);
                        }}
                        aria-label={`Hapus data percobaan ${t.percobaanKe}`}
                        className="inline-flex items-center justify-center rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Isian Identifikasi Variabel Eksperimen */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <h3 className="font-display font-bold text-slate-900 text-base sm:text-lg">
          Identifikasi Variabel &amp; Catatan Pengamatan (Wajib Diisi)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="var-bebas" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Variabel Bebas (yang kamu ubah-ubah)
            </label>
            <input
              id="var-bebas"
              type="text"
              value={variabelBebas}
              onChange={(e) => onUpdateField('variabelBebas', e.target.value)}
              placeholder="Contoh: Tujuan pasar, kondisi jalan, porsi tersier"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>
          <div>
            <label htmlFor="var-terikat" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Variabel Terikat (hasil yang diukur)
            </label>
            <input
              id="var-terikat"
              type="text"
              value={variabelTerikat}
              onChange={(e) => onUpdateField('variabelTerikat', e.target.value)}
              placeholder="Contoh: Biaya angkut, surplus bersih/kg, rasio tabungan"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>
          <div>
            <label htmlFor="var-kontrol" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Variabel Kontrol (yang dibuat tetap)
            </label>
            <input
              id="var-kontrol"
              type="text"
              value={variabelKontrol}
              onChange={(e) => onUpdateField('variabelKontrol', e.target.value)}
              placeholder="Contoh: Tarif dasar Rp 150/km/kg & kebutuhan primer"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>
        </div>

        <div>
          <label htmlFor="lab-catatan" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Catatan Pengamatan Singkat
          </label>
          <textarea
            id="lab-catatan"
            rows={3}
            value={catatan}
            onChange={(e) => onUpdateField('catatan', e.target.value)}
            placeholder="Tuliskan pola apa yang terlihat ketika jarak jauh atau kondisi jalan rusak..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
          />
        </div>
      </div>
    </div>
  );
};
