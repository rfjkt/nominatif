import mongoose, { Schema, Document } from 'mongoose';

export interface ISatuan extends Document {
  kode: string;
  nama: string;
  urutan: number;
}

const SatuanSchema = new Schema<ISatuan>(
  {
    kode: { type: String, required: true, trim: true, uppercase: true },
    nama: { type: String, required: true, trim: true },
    urutan: { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

SatuanSchema.index({ urutan: 1 });

export default mongoose.models.Satuan || mongoose.model<ISatuan>('Satuan', SatuanSchema);
