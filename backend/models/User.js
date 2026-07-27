import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const userSchema = new mongoose.Schema(
  {
    user_id: {
      type: String,
      required: true,
      unique: true,
      default: () => `user_${uuidv4().replace(/-/g, '').substring(0, 12)}`,
      index: true,
    },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    name: { type: String, required: true },
    picture: { type: String, default: null },
    bio: { type: String, default: null },
    headline: { type: String, default: null },
    location: { type: String, default: null },
    website: { type: String, default: null },
    github: { type: String, default: null },
    skills: { type: [String], default: [] },
    experience_level: {
      type: String,
      enum: ['BEGINNER', 'INTERMEDIATE', 'EXPERT'],
      default: 'BEGINNER',
    },
    followers_count: { type: Number, default: 0 },
    projects_count: { type: Number, default: 0 },
    bookmarks_count: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('User', userSchema, 'users');
