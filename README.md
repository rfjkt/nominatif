# Nominatif Polri — Sistem Daftar Nominatif Uang Saku

Aplikasi web manajemen **Daftar Nominatif Uang Saku** Kepolisian Negara Republik Indonesia untuk kegiatan pengamanan khusus.

---

## 🚀 Quick Start (Docker)

### Prerequisites
- Docker Desktop terinstall dan berjalan
- Port `3000` dan `27017` tersedia

### 1. Clone & Jalankan

```bash
# Jalankan dengan Docker Compose
docker compose up -d

# Tunggu ~60 detik sampai container siap, lalu seed database:
docker compose exec app npm run seed

# Buka browser
open http://localhost:3000
```

### 2. Login Default
| Username | Password |
|---|---|
| `admin` | `admin123` |

---

## 🛠️ Development Lokal (tanpa Docker)

### Prerequisites
- Node.js 20+
- MongoDB berjalan di localhost:27017

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.local .env.local   # sudah ada, tidak perlu copy

# Seed database
npm run seed

# Jalankan development server
npm run dev
```

Buka `http://localhost:3000`

---

## 📁 Struktur Folder

```
app/
├── login/                    # Halaman login
├── dashboard/
│   ├── page.tsx              # Dashboard utama (statistik)
│   ├── events/               # Manajemen event
│   │   ├── page.tsx          # Daftar event
│   │   ├── new/page.tsx      # Buat event baru
│   │   └── [id]/
│   │       ├── page.tsx      # Detail event
│   │       ├── upload/       # Upload Excel
│   │       └── preview/      # Preview dokumen
│   └── settings/
│       ├── pajak/            # Aturan pajak PPH21
│       └── satuan/           # Satuan/unit
├── print/[id]/               # Clean print view (untuk PDF)
└── api/                      # REST API routes

lib/
├── mongodb.ts                # Database connection
├── models/                   # Mongoose schemas
│   ├── User.ts
│   ├── Event.ts
│   ├── Personil.ts
│   ├── TaxRule.ts
│   └── Satuan.ts
└── utils/
    ├── excelParser.ts        # SheetJS parser
    ├── taxCalculator.ts      # Kalkulasi PPH21
    ├── pdfGenerator.ts       # Puppeteer PDF
    └── formatters.ts         # Format Rupiah, tanggal

scripts/
└── seed.ts                   # Seed data awal
```

---

## 📋 Fitur Lengkap

### ✅ Auth & Keamanan
- Login username + password (hashed bcrypt)
- Session JWT via NextAuth.js
- Semua halaman dashboard & API terlindungi

### ✅ Manajemen Event
- CRUD event (judul, tanggal, nominal uang saku)
- Konfigurasi kepala biro & bendahara per event
- Status draft / published
- Statistik personil per event

### ✅ Upload Data Excel
- Download template `.xlsx` dengan contoh data
- Drag-and-drop upload
- Preview tabel sebelum simpan
- Validasi: NRP unik, pangkat dikenali, jumlah hari valid
- Kalkulasi otomatis: uang saku, pajak PPH21, jumlah diterima
- Re-upload otomatis mengganti data lama

### ✅ Preview & Cetak Dokumen
- Preview lengkap sesuai template resmi Polri
- Penomoran global kontinyu & reset per satuan
- Subtotal per satuan dan grand total
- Kolom tanda tangan
- Tombol **Print / Export PDF** (menggunakan fitur bawaan browser `window.print` untuk menghasilkan file PDF yang sangat ringan dan native, ukuran A4 Landscape)

### ✅ Pengaturan Pajak PPH21
- Tabel tarif per pangkat, dikelompokkan per golongan
- Inline edit / tambah / hapus aturan

### ✅ Pengaturan Satuan
- CRUD satuan/unit (kode, nama, urutan dalam dokumen)
- Satuan baru otomatis dibuat saat upload Excel jika belum ada

---

## 🗃️ Template Excel

Kolom yang digunakan:
| Kolom | Keterangan |
|---|---|
| `SATUAN` | Kode satuan (harus ada di daftar satuan) |
| `NAMA` | Nama lengkap personil |
| `PANGKAT` | Pangkat (harus ada di aturan pajak) |
| `NRP` | Nomor Registrasi Polisi (unik per event) |
| `JABATAN` | Jabatan/fungsi |
| `JUMLAH_HARI` | Jumlah hari kegiatan |

Download template: `/api/template` (setelah login)

---

## 🐳 Docker Compose Details

```yaml
services:
  app:   # Next.js 14 + Puppeteer, port 3000
  mongo: # MongoDB 7, port 27017
```

Data MongoDB disimpan di named volume `mongo_data` (persisten).

---

## 🔑 Environment Variables

| Variable | Default | Keterangan |
|---|---|---|
| `MONGODB_URI` | `mongodb://mongo:27017/nominatif` | URI MongoDB |
| `NEXTAUTH_SECRET` | `polda_nominatif_super_secret_2026` | Secret JWT session |
| `NEXTAUTH_URL` | `http://localhost:3000` | Base URL app |

---

## 📜 API Endpoints

| Method | Endpoint | Deskripsi |
|---|---|---|
| POST | `/api/auth/[...nextauth]` | Login/logout |
| GET/POST | `/api/events` | Daftar/buat event |
| GET/PUT/DELETE | `/api/events/[id]` | CRUD event |
| GET/DELETE | `/api/events/[id]/personil` | Personil per event |
| POST | `/api/events/[id]/upload` | Upload Excel |
| GET/POST | `/api/settings/pajak` | Aturan pajak |
| PUT/DELETE | `/api/settings/pajak/[id]` | Edit/hapus pajak |
| GET/POST | `/api/settings/satuan` | Satuan |
| PUT/DELETE | `/api/settings/satuan/[id]` | Edit/hapus satuan |
| GET | `/api/export/[id]` | Download PDF |
| GET | `/api/template` | Download template Excel |

---

## 🏗️ Tech Stack

- **Framework**: Next.js 14 (App Router, TypeScript)
- **Styling**: Tailwind CSS
- **Auth**: NextAuth.js v4 (JWT)
- **Database**: MongoDB 7 + Mongoose
- **Excel**: SheetJS (xlsx)
- **PDF/Cetak**: CSS `@media print` native browser
- **Container**: Docker + Docker Compose

---

*Dibuat untuk Kepolisian Negara Republik Indonesia — 2026*
