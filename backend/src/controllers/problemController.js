import crypto from "crypto";
import Problem from "../models/Problem.js";
import { isAdminUser } from "../middleware/adminMiddleware.js";

/** Problems a user may see: the public ones and their own. Older problems have no isPublic field. */
export const visibleTo = (user) => ({ $or: [{ isPublic: { $ne: false } }, { createdBy: user._id }] });

const isDuplicateId = (error) => error.code === 11000;
const duplicateId = (res) => res.status(409).json({ message: "A problem with this ID already exists" });
const notFound = (res) => res.status(404).json({ message: "Problem not found" });

export async function createProblem(req, res) {
  const { _id, ...data } = req.body;
  // Only admins publish to everyone; other problems stay private to their creator's sessions
  const isPublic = isAdminUser(req.user) && data.isPublic !== false;
  const problem = { ...data, isPublic, createdBy: req.user._id };

  try {
    res.status(201).json({ problem: await Problem.create(problem) });
  } catch (error) {
    if (!isDuplicateId(error)) throw error;
    if (isPublic) return duplicateId(res);

    // the AI often picks an ID that is taken, and nobody chose it, so just make it unique
    problem.id = `${problem.id}-${crypto.randomBytes(4).toString("hex")}`;
    res.status(201).json({ problem: await Problem.create(problem) });
  }
}

export async function getProblems(req, res) {
  res.json({ problems: await Problem.find(visibleTo(req.user)).sort({ createdAt: -1 }) });
}

export async function getProblemById(req, res) {
  const filter = isAdminUser(req.user) ? {} : visibleTo(req.user);
  const problem = await Problem.findOne({ _id: req.params.id, ...filter });
  if (!problem) return notFound(res);

  res.json({ problem });
}

export async function updateProblem(req, res) {
  const { createdBy, ...updates } = req.body; // the creator never changes

  try {
    const problem = await Problem.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!problem) return notFound(res);

    res.json({ problem });
  } catch (error) {
    if (isDuplicateId(error)) return duplicateId(res);
    throw error;
  }
}

export async function deleteProblem(req, res) {
  await Problem.findByIdAndDelete(req.params.id);
  res.json({ message: "Problem deleted successfully" });
}
