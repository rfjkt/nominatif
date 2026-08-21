import mongoose, { Schema, Document } from 'mongoose';
import './Role';
import './Satuan';

export interface IUser extends Document {
  fullName: string;
  username: string;
  email?: string;
  phone?: string;
  nrp?: string;
  jabatan?: string;
  satuan_id?: mongoose.Types.ObjectId;
  role_id?: mongoose.Types.ObjectId;
  password?: string;
  status: 'active' | 'inactive' | 'locked';
  forcePasswordChange: boolean;
  loginAttempts: number;
  lockUntil?: Date;
  lastLogin?: Date;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, lowercase: true, trim: true, sparse: true },
    phone: { type: String, trim: true },
    nrp: { type: String, unique: true, sparse: true, trim: true },
    jabatan: { type: String, trim: true },
    satuan_id: { type: Schema.Types.ObjectId, ref: 'Satuan', index: true },
    role_id: { type: Schema.Types.ObjectId, ref: 'Role', index: true },
    password: { type: String }, // Optional for SSO in future
    status: { type: String, enum: ['active', 'inactive', 'locked'], default: 'active' },
    forcePasswordChange: { type: Boolean, default: false },
    loginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date },
    lastLogin: { type: Date },
    deletedAt: { type: Date, index: true }, // Soft delete
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
