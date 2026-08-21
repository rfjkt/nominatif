import mongoose, { Schema, Document } from 'mongoose';

export interface ITaxRule extends Document {
  pangkat: string;
  golongan: 'PERWIRA' | 'BINTARA' | 'TAMTAMA';
  pph21_rate: number;
  keterangan: string;
}

const TaxRuleSchema = new Schema<ITaxRule>(
  {
    pangkat: { type: String, required: true, trim: true, uppercase: true },
    golongan: { type: String, enum: ['PERWIRA', 'BINTARA', 'TAMTAMA'], required: true },
    pph21_rate: { type: Number, required: true, min: 0, max: 1 },
    keterangan: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.models.TaxRule || mongoose.model<ITaxRule>('TaxRule', TaxRuleSchema);
