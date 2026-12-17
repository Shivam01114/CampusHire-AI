import mongoose from 'mongoose';

const turnSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['interviewer', 'candidate'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const interviewSessionSchema = new mongoose.Schema(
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
    resumeScanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ResumeScan',
    },
    status: {
      type: String,
      enum: ['active', 'completed'],
      default: 'active',
    },
    turns: {
      type: [turnSchema],
      default: [],
    },
  },
  { timestamps: true }
);

const InterviewSession = mongoose.model('InterviewSession', interviewSessionSchema);

export default InterviewSession;
