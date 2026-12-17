import mongoose from 'mongoose';

const resumeScanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    jobRoleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobRole',
      required: true,
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'complete', 'failed'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

resumeScanSchema.index({ userId: 1, createdAt: -1 });

const ResumeScan = mongoose.model('ResumeScan', resumeScanSchema);

export default ResumeScan;
