import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const timelineUpdateSchema = new mongoose.Schema(
  {
    update_id: {
      type: String,
      required: true,
      unique: true,
      default: () => `upd_${uuidv4().replace(/-/g, '').substring(0, 12)}`,
      index: true,
    },
    project_id: { type: String, required: true, index: true },
    author_id: { type: String, required: true, index: true },
    title: { type: String, required: true },
    content: { type: String, required: true },
    media: { type: [String], default: [] },
    ai_summary: { type: String, default: null },
    reactions_count: { type: Number, default: 0 },
    comments_count: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

timelineUpdateSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('TimelineUpdate', timelineUpdateSchema, 'timeline_updates');
