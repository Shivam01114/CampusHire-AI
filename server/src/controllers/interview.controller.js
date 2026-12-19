import mongoose from 'mongoose';
import InterviewSession from '../models/InterviewSession.js';
import JobRole from '../models/JobRole.js';
import {
  evaluateInterviewAnswer,
  generateInterviewQuestion,
} from '../services/llm.service.js';

const MAX_INTERVIEW_TURNS = 5;

export async function startInterview(req, res, next) {
  try {
    const { jobRoleId } = req.body;

    const jobRole = await JobRole.findOne({ _id: jobRoleId, isActive: true }).lean();
    if (!jobRole) {
      return res.status(404).json({
        success: false,
        message: 'Active job role not found',
      });
    }

    const firstQuestion = await generateInterviewQuestion({
      jobRole,
      previousTurns: [],
    });

    const createdSession = await InterviewSession.create({
      userId: req.user._id,
      jobRoleId: jobRole._id,
      status: 'in_progress',
      turns: [{ question: firstQuestion }],
    });

    const populated = await InterviewSession.findById(createdSession._id)
      .populate('jobRoleId', 'title company requiredSkills')
      .lean();

    return res.status(201).json({
      success: true,
      data: populated || createdSession,
    });
  } catch (error) {
    return next(error);
  }
}

export async function submitAnswer(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid interview session ID',
      });
    }

    const session = await InterviewSession.findById(id).populate(
      'jobRoleId',
      'title company requiredSkills description'
    );

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Interview session not found',
      });
    }

    if (String(session.userId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not own this interview session',
      });
    }

    if (session.status !== 'in_progress') {
      return res.status(400).json({
        success: false,
        message: 'This interview session is already completed',
      });
    }

    const currentTurn = session.turns[session.turns.length - 1];
    if (!currentTurn) {
      return res.status(400).json({
        success: false,
        message: 'Interview session has no active question',
      });
    }

    const { answer } = req.body;
    const evaluation = await evaluateInterviewAnswer({
      jobRole: session.jobRoleId,
      question: currentTurn.question,
      answer,
    });

    currentTurn.answer = answer;
    currentTurn.score = evaluation.score;
    currentTurn.feedback = evaluation.feedback;

    if (session.turns.length < MAX_INTERVIEW_TURNS) {
      const nextQuestion = await generateInterviewQuestion({
        jobRole: session.jobRoleId,
        previousTurns: session.turns,
      });
      session.turns.push({ question: nextQuestion });
    } else {
      session.status = 'completed';
      const totalScore = session.turns.reduce((sum, turn) => sum + (turn.score || 0), 0);
      session.overallScore = Math.round((totalScore / session.turns.length) * 10);
    }

    await session.save();

    return res.status(200).json({
      success: true,
      data: session,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyInterviews(req, res, next) {
  try {
    const sessions = await InterviewSession.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('jobRoleId', 'title company')
      .lean();

    return res.status(200).json({
      success: true,
      data: sessions,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getInterviewById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid interview session ID',
      });
    }

    const session = await InterviewSession.findById(id)
      .populate('jobRoleId', 'title company requiredSkills')
      .lean();

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Interview session not found',
      });
    }

    if (String(session.userId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not own this interview session',
      });
    }

    return res.status(200).json({
      success: true,
      data: session,
    });
  } catch (error) {
    return next(error);
  }
}
