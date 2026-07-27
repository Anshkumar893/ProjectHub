import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

export const PROJECT_STATUSES = [
  'IDEA', 'PLANNING', 'RESEARCH', 'DESIGN', 'BACKEND', 'FRONTEND',
  'INTEGRATION', 'TESTING', 'DEPLOYMENT', 'MAINTENANCE', 'COMPLETED', 'ARCHIVED'
];

const projectSchema = new mongoose.Schema(
  {
    project_id: {
      type: String,
      required: true,
      unique: true,
      default: () => `proj_${uuidv4().replace(/-/g, '').substring(0, 12)}`,
      index: true,
    },
    owner_id: { type: String, required: true, index: true },
    title: { type: String, required: true },
    short_description: { type: String, required: true },
    full_description: { type: String, default: null },
    cover_image: { type: String, default: null },
    repository_url: { type: String, default: null },
    demo_url: { type: String, default: null },
    technology_stack: { type: [String], default: [], index: true },
    category: { type: String, default: null, index: true },
    visibility: {
      type: String,
      enum: ['PUBLIC', 'PRIVATE'],
      default: 'PUBLIC',
      index: true,
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: 'IDEA',
      index: true,
    },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    followers_count: { type: Number, default: 0 },
    updates_count: { type: Number, default: 0 },
    bookmarks_count: { type: Number, default: 0 },
    tags: { type: [String], default: [] },
    ai_summary: { type: String, default: null },
    started_at: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

projectSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Project', projectSchema, 'projects');
