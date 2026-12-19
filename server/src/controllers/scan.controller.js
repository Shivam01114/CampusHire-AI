import { PDFParse } from 'pdf-parse';
import JobRole from '../models/JobRole.js';
import ResumeScan from '../models/ResumeScan.js';
import { analyzeResumeWithLLM } from '../services/llm.service.js';

async function extractPdfText(buffer) {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return (result?.text || '').trim();
  } finally {
    await parser.destroy();
  }
}

export async function createScan(req, res, next) {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({
        success: false,
        message: 'A PDF resume file is required',
      });
    }

    const { jobRoleId } = req.body;

    const jobRole = await JobRole.findOne({ _id: jobRoleId, isActive: true }).lean();
    if (!jobRole) {
      return res.status(404).json({
        success: false,
        message: 'Active job role not found',
      });
    }

    let resumeText;
    try {
      resumeText = await extractPdfText(req.file.buffer);
    } catch {
      return res.status(400).json({
        success: false,
        message: 'Unable to read text from the uploaded PDF file',
      });
    }

    if (!resumeText) {
      return res.status(400).json({
        success: false,
        message: 'Uploaded PDF contains no extractable text',
      });
    }

    const analysis = await analyzeResumeWithLLM({ resumeText, jobRole });

    const createdScan = await ResumeScan.create({
      userId: req.user._id,
      jobRoleId: jobRole._id,
      fileName: req.file.originalname || 'resume.pdf',
      status: 'complete',
      heuristicScore: analysis.heuristicScore,
      matchedSkills: analysis.matchedSkills,
      missingSkills: analysis.missingSkills,
      feedback: analysis.feedback,
    });

    const populatedScan = await ResumeScan.findById(createdScan._id)
      .populate('jobRoleId', 'title company requiredSkills')
      .lean();

    return res.status(201).json({
      success: true,
      data: populatedScan || createdScan,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyScans(req, res, next) {
  try {
    const scans = await ResumeScan.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('jobRoleId', 'title company requiredSkills')
      .lean();

    return res.status(200).json({
      success: true,
      data: scans,
    });
  } catch (error) {
    return next(error);
  }
}
