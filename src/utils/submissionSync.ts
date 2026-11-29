import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import {
  db,
  ensureStudentAuth,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { LabTrial, LessonState } from '../types/lesson';
import { calculateQuizScore } from './pdfExport';

const SESSION_ID_KEY = 'lkpd_ips7_karangharjo_session_id';
const SUBMISSIONS_COLLECTION = 'submissions';

// Konstanta batas panjang & pola harus selaras 100% dengan firebase-blueprint.json dan firestore.rules
export const SUBMISSION_LIMITS = {
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  idMax: 128,
  namaMax: 100,
  kelasMax: 20,
  absenMax: 10,
  sekolahMax: 150,
  tanggalMax: 40,
  misi1Max: 1500,
  misi3VarMax: 500,
  misi3CatatanMax: 1500,
  misi4Max: 2000,
  misi5StrategiMax: 200,
  misi5TextMax: 2000,
  misi6TextMax: 2000,
  badgesMax: 10,
  badgeItemMax: 50,
  tabsMax: 10,
  tabItemMax: 40,
  labTrialsMax: 20,
  mapKeysMax: 10,
} as const;

export interface StudentSubmissionRecord {
  id: string;
  ownerUid: string;
  nama: string;
  kelas: string;
  absen: string;
  sekolah: string;
  tanggal: string;
  currentStep: number;
  maxUnlockedStep: number;
  status: 'aktif' | 'selesai';
  points: number;
  earnedBadges: string[];
  misi1Pertanyaan: string;
  misi1DugaanAwal: string;
  misi2TabsVisited: string[];
  misi2Matching: { [key: string]: string };
  misi2MatchingChecked: boolean;
  misi3VariabelBebas: string;
  misi3VariabelTerikat: string;
  misi3VariabelKontrol: string;
  misi3Catatan: string;
  labTrials: LabTrial[];
  misi4Interpretasi: string;
  misi5StrategiUtama: string;
  misi5Rancangan: string;
  misi5AlasanData: string;
  misi5Prediksi: string;
  misi6KesimpulanHipotesis: string;
  misi6SilsilahKeluarga: string;
  misi6RefleksiKeuangan: string;
  misi7Answers: { [key: string]: number };
  misi7Submitted: boolean;
  quizScore: number;
  quizCorrectCount: number;
  quizTotal: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

function clampStr(val: string | undefined, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function clampNonEmpty(val: string | undefined, fallback: string, maxLen: number): string {
  const cleaned = clampStr(val, maxLen);
  return cleaned.length > 0 ? cleaned : fallback.slice(0, maxLen);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, SUBMISSION_LIMITS.idMax);
  return cleaned.length > 0 ? cleaned : 'sub_default';
}

export function getOrCreateSessionId(uid: string): string {
  try {
    const existing = localStorage.getItem(SESSION_ID_KEY);
    if (
      existing &&
      SUBMISSION_LIMITS.idPattern.test(existing) &&
      existing.length <= SUBMISSION_LIMITS.idMax &&
      existing.startsWith(`sub_${sanitizeId(uid).slice(0, 24)}_`)
    ) {
      return existing;
    }
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
  const suffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const newId = sanitizeId(`sub_${sanitizeId(uid).slice(0, 24)}_${suffix}`);
  try {
    localStorage.setItem(SESSION_ID_KEY, newId);
  } catch {
    // Abaikan
  }
  return newId;
}

export function resetSessionId(): void {
  try {
    localStorage.removeItem(SESSION_ID_KEY);
  } catch {
    // Abaikan
  }
}

function buildSanitizedUpdatablePayload(state: LessonState, status: 'aktif' | 'selesai') {
  const quiz = calculateQuizScore(state.misi7Answers);

  const sanitizedBadges = state.earnedBadges
    .slice(0, SUBMISSION_LIMITS.badgesMax)
    .map((b) => clampStr(b, SUBMISSION_LIMITS.badgeItemMax))
    .filter(Boolean);

  const sanitizedTabs = state.misi2TabsVisited
    .slice(0, SUBMISSION_LIMITS.tabsMax)
    .map((t) => clampStr(t, SUBMISSION_LIMITS.tabItemMax))
    .filter(Boolean);

  const sanitizedMatching: { [k: string]: string } = {};
  Object.entries(state.misi2Matching || {})
    .slice(0, SUBMISSION_LIMITS.mapKeysMax)
    .forEach(([k, v]) => {
      const cleanKey = clampStr(k, 30);
      if (cleanKey) sanitizedMatching[cleanKey] = clampStr(v, 50);
    });

  const sanitizedAnswers: { [k: string]: number } = {};
  Object.entries(state.misi7Answers || {})
    .slice(0, SUBMISSION_LIMITS.mapKeysMax)
    .forEach(([k, v]) => {
      const cleanKey = clampStr(k, 30);
      if (cleanKey && Number.isInteger(v)) sanitizedAnswers[cleanKey] = v;
    });

  const sanitizedTrials = (state.labTrials || []).slice(0, SUBMISSION_LIMITS.labTrialsMax).map((t) => ({
    id: clampStr(t.id, 60),
    percobaanKe: Math.max(1, Math.round(t.percobaanKe || 1)),
    tujuanWilayah: t.tujuanWilayah === 'jember' ? 'jember' : 'silo',
    namaTujuan: clampStr(t.namaTujuan, 100),
    jarakKm: Number(t.jarakKm || 0),
    jarakPetaCm: Number(t.jarakPetaCm || 0),
    faktorJalan: Number(t.faktorJalan || 1),
    selisihHargaPerKg: Number(t.selisihHargaPerKg || 0),
    biayaAngkutPerKg: Number(t.biayaAngkutPerKg || 0),
    surplusBersihPerKg: Number(t.surplusBersihPerKg || 0),
    statusInteraksi: clampStr(t.statusInteraksi, 60),
    pendapatanKeluarga: Number(t.pendapatanKeluarga || 0),
    persenTersier: Number(t.persenTersier || 0),
    rasioTabunganPersen: Number(t.rasioTabunganPersen || 0),
  }));

  return {
    nama: clampNonEmpty(state.identity.nama, 'Siswa', SUBMISSION_LIMITS.namaMax),
    kelas: clampNonEmpty(state.identity.kelas, '7A', SUBMISSION_LIMITS.kelasMax),
    absen: clampNonEmpty(state.identity.absen, '-', SUBMISSION_LIMITS.absenMax),
    sekolah: clampNonEmpty(state.identity.sekolah, 'SMP AL FALAH', SUBMISSION_LIMITS.sekolahMax),
    tanggal: clampNonEmpty(state.identity.tanggal, '-', SUBMISSION_LIMITS.tanggalMax),
    currentStep: Math.min(8, Math.max(0, Math.round(state.currentStep))),
    maxUnlockedStep: Math.min(8, Math.max(0, Math.round(state.maxUnlockedStep))),
    status,
    points: Math.min(2000, Math.max(0, Math.round(state.points || 0))),
    earnedBadges: sanitizedBadges,
    misi1Pertanyaan: clampStr(state.misi1Pertanyaan, SUBMISSION_LIMITS.misi1Max),
    misi1DugaanAwal: clampStr(state.misi1DugaanAwal, SUBMISSION_LIMITS.misi1Max),
    misi2TabsVisited: sanitizedTabs,
    misi2Matching: sanitizedMatching,
    misi2MatchingChecked: Boolean(state.misi2MatchingChecked),
    misi3VariabelBebas: clampStr(state.misi3VariabelBebas, SUBMISSION_LIMITS.misi3VarMax),
    misi3VariabelTerikat: clampStr(state.misi3VariabelTerikat, SUBMISSION_LIMITS.misi3VarMax),
    misi3VariabelKontrol: clampStr(state.misi3VariabelKontrol, SUBMISSION_LIMITS.misi3VarMax),
    misi3Catatan: clampStr(state.misi3Catatan, SUBMISSION_LIMITS.misi3CatatanMax),
    labTrials: sanitizedTrials,
    misi4Interpretasi: clampStr(state.misi4Interpretasi, SUBMISSION_LIMITS.misi4Max),
    misi5StrategiUtama: clampStr(state.misi5StrategiUtama, SUBMISSION_LIMITS.misi5StrategiMax),
    misi5Rancangan: clampStr(state.misi5Rancangan, SUBMISSION_LIMITS.misi5TextMax),
    misi5AlasanData: clampStr(state.misi5AlasanData, SUBMISSION_LIMITS.misi5TextMax),
    misi5Prediksi: clampStr(state.misi5Prediksi, SUBMISSION_LIMITS.misi5TextMax),
    misi6KesimpulanHipotesis: clampStr(state.misi6KesimpulanHipotesis, SUBMISSION_LIMITS.misi6TextMax),
    misi6SilsilahKeluarga: clampStr(state.misi6SilsilahKeluarga, SUBMISSION_LIMITS.misi6TextMax),
    misi6RefleksiKeuangan: clampStr(state.misi6RefleksiKeuangan, SUBMISSION_LIMITS.misi6TextMax),
    misi7Answers: sanitizedAnswers,
    misi7Submitted: Boolean(state.misi7Submitted),
    quizScore: Math.min(100, Math.max(0, Math.round(quiz.score))),
    quizCorrectCount: Math.min(10, Math.max(0, Math.round(quiz.correctCount))),
    quizTotal: Math.min(10, Math.max(1, Math.round(quiz.total))),
    updatedAt: serverTimestamp(),
  };
}

export interface SyncResult {
  synced: boolean;
  sessionId?: string;
  anonymousDisabled?: boolean;
  locked?: boolean;
}

export async function saveStudentProgress(state: LessonState): Promise<SyncResult> {
  if (!state.identity.nama.trim() || !state.identity.absen.trim()) {
    return { synced: false };
  }

  const authResult = await ensureStudentAuth();
  if (!authResult.user) {
    return {
      synced: false,
      anonymousDisabled: Boolean(authResult.anonymousDisabled),
    };
  }

  const uid = sanitizeId(authResult.user.uid);
  const sessionId = getOrCreateSessionId(uid);
  const docPath = `${SUBMISSIONS_COLLECTION}/${sessionId}`;
  const docRef = doc(db, SUBMISSIONS_COLLECTION, sessionId);

  let existingSnap;
  try {
    existingSnap = await getDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, docPath);
  }

  const targetStatus: 'aktif' | 'selesai' =
    state.currentStep >= 8 && state.misi7Submitted && state.maxUnlockedStep >= 7
      ? 'selesai'
      : 'aktif';

  if (!existingSnap.exists()) {
    const createPayload = {
      id: sessionId,
      ownerUid: uid,
      ...buildSanitizedUpdatablePayload(state, 'aktif'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(docRef, createPayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, docPath);
    }

    if (targetStatus === 'selesai') {
      try {
        await updateDoc(docRef, buildSanitizedUpdatablePayload(state, 'selesai'));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, docPath);
      }
    }

    return { synced: true, sessionId, locked: targetStatus === 'selesai' };
  }

  const existingData = existingSnap.data();
  if (existingData?.status === 'selesai') {
    return { synced: true, sessionId, locked: true };
  }

  try {
    await updateDoc(docRef, buildSanitizedUpdatablePayload(state, targetStatus));
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, docPath);
  }

  return { synced: true, sessionId, locked: targetStatus === 'selesai' };
}

export function subscribeSubmissionsForTeacher(
  onData: (records: StudentSubmissionRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, SUBMISSIONS_COLLECTION),
    orderBy('updatedAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const rows: StudentSubmissionRecord[] = snapshot.docs.map((d) => ({
        ...(d.data() as StudentSubmissionRecord),
        id: d.id,
      }));
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, SUBMISSIONS_COLLECTION);
    }
  );
}

export async function deleteSubmissionByAdmin(submissionId: string): Promise<void> {
  const path = `${SUBMISSIONS_COLLECTION}/${submissionId}`;
  try {
    await deleteDoc(doc(db, SUBMISSIONS_COLLECTION, submissionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
