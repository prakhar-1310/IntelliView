import { collection } from "./db.js";

export const MONTHLY_RUNS = 5000; // Vercel's free plan

const thisMonth = () => new Date().toISOString().slice(0, 7);

export async function countRun() {
  await (await collection("usage")).updateOne({ _id: thisMonth() }, { $inc: { runs: 1 } }, { upsert: true });
}

export async function getRunsThisMonth() {
  return (await (await collection("usage")).findOne({ _id: thisMonth() }))?.runs ?? 0;
}
