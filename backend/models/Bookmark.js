import mongoose from 'mongoose';

const bookmarkSchema = new mongoose.Schema(
  {
    user_id: { type: String, required: true, index: true },
    project_id: { type: String, required: true, index: true },
  },
  { timestamps: { createdAt: 'created_at' } }
);

bookmarkSchema.index({ user_id: 1, project_id: 1 }, { unique: true });

bookmarkSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Bookmark', bookmarkSchema, 'bookmarks');
