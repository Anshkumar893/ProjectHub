import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

export const NOTIFICATION_TYPES = ['FOLLOW', 'MILESTONE', 'UPDATE', 'COMMENT'];

const notificationSchema = new mongoose.Schema(
  {
    notification_id: {
      type: String,
      required: true,
      unique: true,
      default: () => `notif_${uuidv4().replace(/-/g, '').substring(0, 12)}`,
      index: true,
    },
    recipient_id: { type: String, required: true, index: true },
    sender_id: { type: String, default: null },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    entity_type: { type: String, required: true },
    entity_id: { type: String, required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
    read_at: { type: Date, default: null },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

notificationSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Notification', notificationSchema, 'notifications');
