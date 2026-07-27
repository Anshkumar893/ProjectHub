import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

export const MILESTONE_STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];

const milestoneSchema = new mongoose.Schema(
  {
    milestone_id: {
      type: String,
      required: true,
      unique: true,
      default: () => `mile_${uuidv4().replace(/-/g, '').substring(0, 12)}`,
      index: true,
    },
    project_id: { type: String, required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, default: null },
    status: { type: String, enum: MILESTONE_STATUSES, default: 'PENDING' },
    order: { type: Number, default: 0 },
    estimated_date: { type: Date, default: null },
    completed_date: { type: Date, default: null },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

milestoneSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Milestone', milestoneSchema, 'milestones');
