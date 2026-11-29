# Security Specification: Penjelajah Jejak Keluarga & Nusantara

## Data Invariants
1. Setiap dokumen `submissions/{submissionId}` wajib memiliki `ownerUid == request.auth.uid` saat dibuat (`create`), serta `id == submissionId`.
2. `ownerUid`, `id`, dan `createdAt` bersifat immutable (tidak dapat diubah setelah dibuat).
3. `createdAt` (saat `create`) dan `updatedAt` (saat `create` dan `update`) wajib bernilai `request.time`.
4. Siswa hanya boleh membaca (`get`, `list`) dan memperbarui (`update`) dokumen miliknya sendiri (`ownerUid == request.auth.uid`), tidak pernah dokumen siswa lain.
5. Setelah `status == 'selesai'`, dokumen terkunci dari perubahan siswa (Terminal State Locking).
6. Hanya Guru/Admin terverifikasi (`isBootstrappedAdmin()` atau `/admins/{uid}`) yang dapat membaca seluruh rekap `submissions` dan menghapus entri uji coba.

## The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Create**: Create `/submissions/sub_1` without `request.auth`.
2. **Identity Spoofing**: Create `/submissions/sub_2` with `ownerUid: "other_user_uid"` != `request.auth.uid`.
3. **Path ID Poisoning**: Create `/submissions/bad$id` failing `^[a-zA-Z0-9_\-]+$`.
4. **Shadow Field Injection**: Create `/submissions/sub_3` including ghost key `isAdmin: true`.
5. **Missing Required Field**: Create `/submissions/sub_4` omitting `nama` or `createdAt`.
6. **Client-Forged Timestamp**: Create `/submissions/sub_5` with client `Date` instead of `request.time`.
7. **String Resource Exhaustion**: Update `/submissions/sub_6` with 5,000-character `misi1Pertanyaan` (> 1500).
8. **Array Resource Exhaustion**: Update `/submissions/sub_7` with 25 `labTrials` (> 20).
9. **Terminal State Bypass**: Student attempts `update` on a submission whose existing `status == 'selesai'`.
10. **Immutable Field Mutation**: Student attempts to change `ownerUid` or `createdAt` during `update`.
11. **Cross-Student Read / List Scraping**: Anonymous student executes `get` or `list` without `ownerUid == request.auth.uid` filter.
12. **Unverified Admin Email Spoof**: User with `email: "abay200391@gmail.com"` and `email_verified: false` attempts to list all submissions.
