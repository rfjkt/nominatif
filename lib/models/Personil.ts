import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IPersonil extends Document {
  event_id: Types.ObjectId;
  satuan_id: Types.ObjectId;
  no_urut_satuan: number;
  no_global: number;
  nama: string;
  pangkat: string;
  nrp: string;
  jabatan: string;
  jumlah_hari: number;
  uang_saku: number;
  pajak_pph21: number;
  jumlah_diterima: number;
}

const PersonilSchema = new Schema<IPersonil>(
  {
    event_id: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    satuan_id: { type: Schema.Types.ObjectId, ref: 'Satuan', required: true },
    no_urut_satuan: { type: Number, required: true },
    no_global: { type: Number, required: true },
    nama: { type: String, required: true, trim: true },
    pangkat: { type: String, required: true, trim: true },
    nrp: { type: String, required: true, trim: true },
    jabatan: { type: String, required: true, trim: true },
    jumlah_hari: { type: Number, required: true, min: 1 },
    uang_saku: { type: Number, required: true },
    pajak_pph21: { type: Number, required: true },
    jumlah_diterima: { type: Number, required: true },
  },
  { timestamps: true }
);

PersonilSchema.index({ event_id: 1, satuan_id: 1, no_urut_satuan: 1 });

export default mongoose.models.Personil || mongoose.model<IPersonil>('Personil', PersonilSchema);
