# BloodCare

BloodCare adalah project DarahSiaga berbasis Laravel + React untuk web dan Flutter untuk mobile.

## Struktur

- `backend` - Laravel API, database, dan dashboard React (`resources/js`).
- *(Catatan: aplikasi Flutter `mobile` belum tersedia pada direktori workspace ini).*

## Modul Awal

- Manajemen pendonor.
- Monitoring stok darah per fasilitas kesehatan.
- Detail kantong darah.
- Pencarian stok darah berdasarkan golongan, rhesus, dan jumlah kantong.
- Permintaan darah darurat.
- Notifikasi donor yang cocok.
- Laporan dashboard stok, permintaan aktif, stok menipis, dan donor aktif.
- Log aktivitas.

## Database Lokal Cepat

Default development bisa memakai SQLite lokal agar aplikasi langsung jalan tanpa Laragon/MySQL.

Konfigurasi `.env` backend:

```env
DB_CONNECTION=sqlite
DB_DATABASE=database/database.sqlite
```

Pastikan file `backend/database/database.sqlite` ada. Jika belum ada, buat file kosong dengan nama tersebut.

## Database Laragon

Jika ingin memakai MySQL/MariaDB dari Laragon, gunakan database `bloodcare`.

Jika Laragon sudah berjalan, database bisa dibuat lewat terminal:

```bash
C:\laragon\bin\mysql\mysql-8.4.3-winx64\bin\mysql.exe -uroot -e "CREATE DATABASE IF NOT EXISTS bloodcare CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

Konfigurasi `.env` backend:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=bloodcare
DB_USERNAME=root
DB_PASSWORD=
```

## Role Utama

- `super_admin` - Mengawasi seluruh sistem, mengelola user, admin PMI, admin faskes, fasilitas kesehatan, master golongan darah, monitoring stok, permintaan, laporan, dan log aktivitas.
- `admin_pmi` - Mengelola stok PMI, kantong darah, pendonor, permintaan masuk, dan notifikasi donor.
- `admin_faskes` - Mengelola stok lokal fasilitas sendiri, data pasien permintaan darah, pencarian stok/donor, status permintaan, riwayat permintaan, dan laporan fasilitas.
- `pendonor` - Mendaftar akun sendiri, mengisi profil donor, mengatur status donor, melihat notifikasi, riwayat, dan lokasi donor terdekat.
- Publik tanpa login - Mencari stok darah dan kontak fasilitas secara terbatas.

## Akun Seed

Semua akun memakai password `password`.

- `superadmin@bloodcare.test` - Super Admin.
- `admin.pmi@bloodcare.test` - Admin PMI.
- `admin.rs@bloodcare.test` - Admin Faskes RSUD.
- `admin.puskesmas@bloodcare.test` - Admin Faskes Puskesmas.
- `admin.klinik@bloodcare.test` - Admin Faskes Klinik.
- `andi@bloodcare.test` - Pendonor O+.
- `siti@bloodcare.test` - Pendonor B+.

## Menjalankan Backend Web

```bash
cd backend
php artisan migrate --seed
npm run build
php artisan serve --host=127.0.0.1 --port=8001
```

Gunakan `php artisan migrate:fresh --seed` hanya jika memang ingin menghapus seluruh data lokal dan membuat ulang dari awal.

Halaman login tersedia di `http://127.0.0.1:8001/login`.

Setelah login, user otomatis diarahkan ke halaman role miliknya. Root `http://127.0.0.1:8001` menampilkan portal informasi publik untuk tamu, atau mengarah ke halaman role jika session masih aktif (gunakan `http://127.0.0.1:8001/?portal=1` untuk melihat portal publik saat sedang login).

## Halaman Web Per Role

Halaman di bawah ini membutuhkan login. User non-super-admin akan diarahkan kembali ke halaman role miliknya jika membuka role lain. Setiap halaman memiliki fitur operasional berbeda, bukan hanya deskripsi role.

- `super_admin`: dashboard pengawasan, tambah/edit/hapus user, tambah/edit/hapus fasilitas kesehatan, master golongan darah, monitoring semua stok dan permintaan, laporan sistem, dan log aktivitas.
- `admin_pmi`: dashboard stok PMI, tambah/edit/hapus stok darah, kelola kantong darah, proses permintaan dari faskes, daftarkan dan perbarui pendonor, kirim notifikasi donor, dan lihat laporan PMI.
- `admin_faskes`: dashboard faskes, update stok lokal, cari stok darah terdekat, cari pendonor, buat permintaan dengan data pasien, pantau status, edit permintaan yang masih menunggu, lihat riwayat dan laporan fasilitas.
- `pendonor`: registrasi mandiri, kelola profil donor, ubah status donor lengkap, lihat notifikasi, riwayat donor, dan cari lokasi donor terdekat.
- Publik tanpa login: cari stok darah dan lihat kontak fasilitas dari halaman utama.

URL role:

- `http://127.0.0.1:8001/roles/super-admin`
- `http://127.0.0.1:8001/roles/admin-pmi`
- `http://127.0.0.1:8001/roles/admin-faskes`
- `http://127.0.0.1:8001/roles/pendonor`

## Endpoint API Utama

- `GET /api/dashboard`
- `GET /api/references`
- `GET /api/access-matrix`
- `GET /api/role-dashboard` (mendukung `per_page`, `*_page`, dan `*_search` untuk pagination & pencarian server-side)
- `GET /api/fasilitas-kesehatan/publik`
- `GET /api/kebutuhan-darah`
- `GET /api/info-donor`
- `POST /register` - registrasi pendonor mandiri (dilengkapi rate limiter + notifikasi verifikasi email via `MAIL_MAILER=log`)
- `POST /forgot-password` & `POST /reset-password` - lupa & reset kata sandi (email via dummy/log mailer)
- `GET /email/verify/{id}/{hash}` & `POST /email/verification-notification` - verifikasi email akun
- `PATCH /api/pendonor/me/profile` - butuh permission `view_own_donor_history`
- `PATCH /api/pendonor/me/status` - butuh permission `view_own_donor_history`
- `PATCH /api/notifikasi/{id}/read` & `PATCH /api/notifikasi/read-all`
- `POST /api/users` - butuh permission `manage_users`
- `PATCH /api/users/{id}` - butuh permission `manage_users`
- `DELETE /api/users/{id}` - butuh permission `manage_users`
- `POST /api/fasilitas-kesehatan` - butuh permission `manage_facilities`
- `PATCH /api/fasilitas-kesehatan/{id}` - butuh permission `manage_facilities`
- `DELETE /api/fasilitas-kesehatan/{id}` - butuh permission `manage_facilities`
- `POST /api/golongan-darah` - butuh permission `manage_roles`
- `PATCH /api/golongan-darah/{id}` - butuh permission `manage_roles`
- `DELETE /api/golongan-darah/{id}` - butuh permission `manage_roles`
- `POST /api/stok-darah` - butuh permission `manage_blood_stock`
- `PATCH /api/stok-darah/{id}` - butuh permission `manage_blood_stock`
- `DELETE /api/stok-darah/{id}` - butuh permission `manage_blood_stock`
- `POST /api/kantong-darah` - butuh permission `manage_blood_bags`
- `PATCH /api/kantong-darah/{id}` - butuh permission `manage_blood_bags`
- `DELETE /api/kantong-darah/{id}` - butuh permission `manage_blood_bags`
- `POST /api/pendonor` - butuh permission `manage_donors`
- `PATCH /api/pendonor/{id}` - butuh permission `manage_donors`
- `POST /api/donor-darah` - catat riwayat donor darah, butuh permission `manage_donors`
- `GET /api/stok-darah/search?golongan=B&rhesus=+&jumlah_kantong=3`
- `GET /api/pendonor/search?golongan=O&rhesus=+&lokasi=Semarang` - tidak menampilkan nomor HP pendonor untuk akses publik.
- `POST /api/permintaan-darah/darurat` - butuh permission `create_blood_requests`
- `PATCH /api/permintaan-darah/{id}` - butuh permission `create_blood_requests`; hanya untuk permintaan milik faskes sendiri yang masih `menunggu`.
- `PATCH /api/permintaan-darah/{id}/cancel` - batalkan permintaan `menunggu` milik faskes sendiri, butuh permission `create_blood_requests`.
- `PATCH /api/permintaan-darah/{id}/status` - butuh permission `process_blood_requests`; status `selesai` otomatis mengurangi stok darah fasilitas pemroses serta menandai kantong darah FEFO sebagai `digunakan` jika tersedia.
- `POST /api/notifikasi/matching-donors` - butuh permission `send_notifications` (mengirim notifikasi in-app dan email dummy/log).

## Persiapan Produksi

Salin `backend/.env.production.example` menjadi `.env`, isi `APP_KEY` (`php artisan key:generate`), gunakan MySQL/PostgreSQL, aktifkan HTTPS, serta konfigurasikan SMTP sungguhan pada `MAIL_MAILER=smtp` (untuk pengembangan lokal tetap dapat memakai `MAIL_MAILER=log` sebagai dummy email).
