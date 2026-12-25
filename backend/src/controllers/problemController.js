import crypto from "crypto";
import Problem from "../models/Problem.js";
import { isAdminUser } from "../middleware/adminMiddleware.js";

/** Problems a user may see: the public ones and their own. Older problems have no isPublic field. */
export const visibleTo = (user) => ({ $or: [{ isPublic: { $ne: false } }, { createdBy: user._id }] });

const isDuplicateId = (error) => error.code === 11000;

function sendError(res, error, action) {
  if (isDuplicateId(error)) {
    return res.status(409).json({ message: "A problem with this ID already exists" });
  }
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ message: error.message });
  }
  console.log(`Error in ${action} controller:`, error.message);
  res.status(500).json({ message: "Internal Server Error" });
}

export async function createProblem(req, res) {
  try {
    const { _id, ...data } = req.body;
    // Only admins publish to everyone; other problems stay private to their creator's sessions
    const isPublic = isAdminUser(req.user) && data.isPublic !== false;
    const problem = { ...data, isPublic, createdBy: req.user._id };

    try {
      return res.status(201).json({ problem: await Problem.create(problem) });
    } catch (error) {
      // the AI often picks an ID that is taken, and nobody chose it, so just make it unique
      if (isPublic || !isDuplicateId(error)) throw error;
      problem.id = `${problem.id}-${crypto.randomBytes(4).toString("hex")}`;
      res.status(201).json({ problem: await Problem.create(problem) });
    }
  } catch (error) {
    sendError(res, error, "createProblem");
  }
}

export async function getProblems(req, res) {
  try {
    const problems = await Problem.find(visibleTo(req.user)).sort({ createdAt: -1 });
    res.status(200).json({ problems });
  } catch (error) {
    sendError(res, error, "getProblems");
  }
}

export async function deleteProblem(req, res) {
  try {
    await Problem.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: "Problem deleted successfully" });
  } catch (error) {
    sendError(res, error, "deleteProblem");
  }
}

export async function updateProblem(req, res) {
  try {
    const updates = { ...req.body };
    delete updates.createdBy; // the creator never changes

    const problem = await Problem.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!problem) return res.status(404).json({ message: "Problem not found" });
    res.status(200).json({ problem });
  } catch (error) {
    sendError(res, error, "updateProblem");
  }
}

export async function getProblemById(req, res) {
  try {
    const filter = isAdminUser(req.user) ? {} : visibleTo(req.user);
    const problem = await Problem.findOne({ _id: req.params.id, ...filter });
    if (!problem) return res.status(404).json({ message: "Problem not found" });
    res.status(200).json({ problem });
  } catch (error) {
    sendError(res, error, "getProblemById");
  }
}
