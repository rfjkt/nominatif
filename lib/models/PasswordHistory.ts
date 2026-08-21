import mongoose, { Schema, Document } from 'mongoose';

export interface IPasswordHistory extends Document {
  user_id: mongoose.Types.ObjectId;
  passwordHash: string;
  createdAt: Date;
}

const PasswordHistorySchema = new Schema<IPasswordHistory>(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: { updatedAt: false } }
);

export default mongoose.models.PasswordHistory || mongoose.model<IPasswordHistory>('PasswordHistory', PasswordHistorySchema);
