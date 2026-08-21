import mongoose, { Schema, Document } from 'mongoose';

export interface ISession extends Document {
  user_id: mongoose.Types.ObjectId;
  refreshToken: string;
  userAgent?: string;
  ipAddress?: string;
  deviceType?: string;
  expiresAt: Date;
  isRevoked: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SessionSchema = new Schema<ISession>(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    refreshToken: { type: String, required: true }, // Hashed token
    userAgent: { type: String },
    ipAddress: { type: String },
    deviceType: { type: String },
    expiresAt: { type: Date, required: true, index: { expires: 0 } }, // Auto delete when expired
    isRevoked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.models.Session || mongoose.model<ISession>('Session', SessionSchema);
