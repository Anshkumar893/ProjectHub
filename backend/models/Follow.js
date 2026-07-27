import mongoose from 'mongoose';

const followSchema = new mongoose.Schema(
  {
    user_id: { type: String, required: true, index: true },
    project_id: { type: String, required: true, index: true },
  },
  { timestamps: { createdAt: 'created_at' } }
);

followSchema.index({ user_id: 1, project_id: 1 }, { unique: true });

followSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Follow', followSchema, 'follows');
