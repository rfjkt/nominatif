import mongoose, { Schema, Document } from 'mongoose';

export interface IEvent extends Document {
  title: string;
  date: string;
  uang_saku_per_hari: number;
  status: 'draft' | 'published';
  kepala_biro: {
    nama: string;
    nrp: string;
    jabatan: string;
  };
  bendahara: {
    nama: string;
    nrp: string;
    jabatan: string;
  };
  instansi: {
    nama: string;
    daerah: string;
    biro: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const EventSchema = new Schema<IEvent>(
  {
    title: { type: String, required: true, trim: true },
    date: { type: String, required: true },
    uang_saku_per_hari: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    kepala_biro: {
      nama: { type: String, default: '' },
      nrp: { type: String, default: '' },
      jabatan: { type: String, default: '' },
    },
    bendahara: {
      nama: { type: String, default: '' },
      nrp: { type: String, default: '' },
      jabatan: { type: String, default: '' },
    },
    instansi: {
      nama: { type: String, default: 'KEPOLISIAN NEGARA REPUBLIK INDONESIA' },
      daerah: { type: String, default: 'DAERAH METROPOLITAN JAKARTA RAYA' },
      biro: { type: String, default: 'BIRO OPERASI' },
    },
  },
  { timestamps: true }
);

export default mongoose.models.Event || mongoose.model<IEvent>('Event', EventSchema);
