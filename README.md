# Portal Resmi KKN Kelompok 37 Desa Cibeber
Universitas Islam KH. Ruhiat Cipasung • Desa Cibeber, Kecamatan Manonjaya, Kabupaten Tasikmalaya.

## Cara Publikasi ke Internet (Gratis via GitHub & Vercel)

1. **Upload Folder Ini ke GitHub**
   - Login ke https://github.com lalu klik **New repository** (nama: `portal-kknt37-cibeber`).
   - Klik **uploading an existing file**, ekstrak file ZIP ini terlebih dahulu, lalu seret semua file/folder di dalam `portal-kknt37-cibeber` (bukan folder luarnya) ke GitHub → klik **Commit changes**.

2. **Deploy di Vercel**
   - Login ke https://vercel.com menggunakan akun GitHub.
   - Klik **Add New → Project** → pilih `portal-kknt37-cibeber` → klik **Import**.
   - Buka bagian **Environment Variables**, lalu tambahkan 2 variabel dari Supabase:
     - `VITE_SUPABASE_URL` = Project URL Supabase Anda
     - `VITE_SUPABASE_ANON_KEY` = Publishable / Anon Public Key Supabase Anda
   - Klik **Deploy** dan tunggu ±1 menit.

3. **Login Dashboard Admin**
   - Buka link website hasil deploy Vercel.
   - Klik tombol **Login Admin** di pojok kanan atas.
   - Masukkan email dan password admin yang sudah Anda buat di **Supabase → Authentication → Users**.
   - Setiap perubahan (foto kebersamaan, nama Kepala Desa, berita, keuangan, absensi) otomatis tersimpan online di Supabase!
