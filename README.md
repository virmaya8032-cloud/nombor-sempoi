# Nombor Sempoi — Deploy percuma (Firebase Spark + GitHub Actions)

Semua komponen guna pelan percuma:

| Bahagian | Dijalankan di | Fungsi |
|---|---|---|
| `public/` | Firebase Hosting | App Nombor Sempoi di https://sempoinombor.web.app |
| `firestore.rules` | Firestore | Simpan keputusan; semua orang boleh baca, hanya pengemaskini boleh tulis |
| `updater/` | GitHub Actions | Ambil keputusan setiap malam dan tulis ke Firestore |
| `.github/workflows/kemaskini.yml` | GitHub Actions | Jadual: 7:17, 7:47, 8:17, 8:47, 9:17, 10:17, 11:17 malam |

## A. Firebase Console

1. Projek **sempoinombor** → **Build → Firestore Database → Create database**.
2. Lokasi **asia-southeast1 (Singapore)**, mod **production**, tekan **Create**.
3. **Project settings (ikon gear) → Service accounts → Generate new private key**. Simpan fail JSON itu baik-baik. Jangan kongsi dan jangan masukkan ke dalam repo.

## B. Komputer

```
npm install -g firebase-tools
firebase login
```

Ekstrak zip, kemudian dari folder `nombor-sempoi-firebase`:

```
cd updater
npm install
npm test
```

`npm test` paparkan keputusan yang berjaya dibaca dan senarai "Tidak dijumpai". Kalau banyak tidak dijumpai, hantar hasilnya kepada Claude sebelum teruskan.

Deploy app dan peraturan Firestore:

```
cd ..
firebase deploy
```

App kini di **https://sempoinombor.web.app** (masih kosong sehingga langkah C).

## C. GitHub

1. Cipta akaun di github.com (kalau belum ada).
2. **New repository** → nama `nombor-sempoi` → pilih **Private** → **Create**.
3. Muat naik semua isi folder `nombor-sempoi-firebase` (termasuk folder `.github`). Cara paling mudah: **uploading an existing file** dan seret semua fail serta folder.
   - Pastikan folder `.github/workflows/kemaskini.yml` ikut dimuat naik. Di Windows, folder bermula dengan titik kadang tersembunyi; hidupkan "Hidden items" dalam File Explorer.
4. Repo → **Settings → Secrets and variables → Actions → New repository secret**:
   - Name: `FIREBASE_SERVICE_ACCOUNT`
   - Secret: buka fail JSON dari langkah A3 dengan Notepad, salin **semua** isinya, tampal di sini.
5. Repo → **Actions** → pilih **Kemaskini keputusan** → **Run workflow** → tandakan **Import data awal** → **Run workflow**.
6. Tunggu tanda ✓ hijau, kemudian buka https://sempoinombor.web.app. Keputusan sepatutnya muncul.

Selepas itu kemaskini berjalan sendiri setiap malam.

## Kos

- Firestore percuma: 50,000 bacaan dan 20,000 tulisan sehari. App ini guna jauh lebih sedikit kecuali pengguna sangat ramai.
- GitHub Actions repo private: 2,000 minit percuma sebulan. App ini guna sekitar 200–300 minit sebulan.

## Masalah biasa

- **App tak berubah selepas deploy:** Incognito atau Ctrl+F5.
- **Workflow merah (gagal):** buka larian itu dan baca baris "Ralat". Kalau "FIREBASE_SERVICE_ACCOUNT tidak ditetapkan", semak nama secret di langkah C4.
- **Keputusan lewat beberapa minit:** jadual GitHub Actions kadang-kadang lewat 5–15 minit masa sibuk. Ini normal.
- **Keputusan tidak masuk:** buka larian terakhir dalam tab Actions. Kalau "tidak dijumpai" panjang, laman sumber dah ubah susun atur; jalankan `npm test` dan hantar hasilnya kepada Claude.

## Nota

App ini maklumat tidak rasmi. Laman sumber (check4d.org) mungkin ada syarat penggunaan tentang pengambilan data automatik; semak sebelum app dibuka kepada orang awam.
