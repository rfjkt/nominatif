#!/bin/sh
# Entrypoint: tunggu MongoDB siap, seed database, lalu jalankan Next.js

echo "⏳ Menunggu MongoDB siap..."
until node -e "
const mongoose = require('mongoose');
mongoose.connect(process.env.MONGODB_URI)
  .then(() => { console.log('MongoDB OK'); mongoose.disconnect(); process.exit(0); })
  .catch(() => process.exit(1));
" 2>/dev/null; do
  echo "   MongoDB belum siap, coba lagi dalam 3 detik..."
  sleep 3
done

echo "🌱 Menjalankan seed database..."
cd /app && npx tsx scripts/seed.ts || echo "⚠️  Seed sudah pernah dijalankan atau gagal, lanjut..."

echo "🚀 Menjalankan aplikasi Next.js (Mode: $NODE_ENV)..."
case "$NODE_ENV" in
  development)
    npm run dev
    ;;
  *)
    exec node server.js
    ;;
esac
