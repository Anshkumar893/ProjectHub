import mongoose from 'mongoose';

const userSessionSchema = new mongoose.Schema(
  {
    user_id: { type: String, required: true, index: true },
    session_token: { type: String, required: true, unique: true, index: true },
    expires_at: { type: Date, required: true },
  },
  { timestamps: { createdAt: 'created_at' } }
);

userSessionSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('UserSession', userSessionSchema, 'user_sessions');
