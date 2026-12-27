import crypto from "crypto";
import Activity from "../models/Activity.js";
import { ACTIVITY_TOPIC, isKafkaConfigured, sendEvent } from "./kafka.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const KEEP_DAYS = 400;

/** Saves an event. Doing it twice changes nothing. */
export async function saveActivity({ id, user, type, at, problem, language, isAccepted }) {
  const time = new Date(at);
  try {
    await Activity.create({
      _id: id,
      user,
      type,
      at: time,
      problem,
      language,
      isAccepted,
      expiresAt: isAccepted ? undefined : new Date(time.getTime() + KEEP_DAYS * DAY_MS),
    });
  } catch (error) {
    if (error.code !== 11000) throw error; // 11000: this event is already saved
  }
}

/**
 * Reports something a user did. It goes to Kafka, and activityConsumer.js saves it. If Kafka is not set up or
 * not reachable, it is saved right here. Never throws, so there is no need to wait for it.
 * @param {object} activity { user, type }, and maybe { id, problem, language, isAccepted }
 */
export async function recordActivity({ id = crypto.randomUUID(), user, ...details }) {
  const event = { id, user: user.toString(), at: new Date().toISOString(), ...details };

  if (isKafkaConfigured) {
    try {
      return await sendEvent(ACTIVITY_TOPIC, event.user, event);
    } catch (error) {
      console.error("Kafka did not take an event, so it is saved directly:", error.message);
    }
  }
  await saveActivity(event).catch((error) => console.error("Could not save an activity:", error.message));
}

// These IDs are always the same for the same thing. So joining twice, or importing old data, counts once.
export const recordLiveInterview = (sessionId, userIds) =>
  Promise.all(
    userIds.map((user) => recordActivity({ id: `live:${sessionId}:${user}`, user, type: "live_interview" }))
  );
export const recordMockInterview = (interview) =>
  recordActivity({ id: `mock:${interview._id}`, user: interview.user, type: "mock_interview" });

/** Days are texts like "2026-12-27", which sort and compare correctly. */
const nextDay = (day) => new Date(Date.parse(day) + DAY_MS).toISOString().slice(0, 10);
const previousDay = (day) => new Date(Date.parse(day) - DAY_MS).toISOString().slice(0, 10);

/** @param {string[]} days active days, oldest first */
export function getStreaks(days, today) {
  let best = 0;
  let length = 0;
  days.forEach((day, i) => {
    length = i > 0 && nextDay(days[i - 1]) === day ? length + 1 : 1;
    best = Math.max(best, length);
  });

  // today is not over yet, so a streak that reached yesterday still counts
  const isAlive = [today, previousDay(today)].includes(days.at(-1));
  return { current: isAlive ? length : 0, best };
}

function isTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat("en", { timeZone });
    return Boolean(timeZone);
  } catch {
    return false;
  }
}

/** Everything the activity card on the dashboard shows. Days begin at midnight where the user is. */
export async function getActivityStats(user, requestedTimeZone) {
  const timeZone = isTimeZone(requestedTimeZone) ? requestedTimeZone : "UTC";
  // "en-CA" writes a date as 2026-12-27
  const toDay = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });

  const [activities, solved, liveInterviews, mockInterviews] = await Promise.all([
    Activity.find({ user }, "-_id at").sort({ at: 1 }).lean(),
    Activity.distinct("problem", { user, isAccepted: true }),
    Activity.countDocuments({ user, type: "live_interview" }),
    Activity.countDocuments({ user, type: "mock_interview" }),
  ]);

  const counts = new Map();
  for (const { at } of activities) {
    const day = toDay.format(at);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }

  const today = toDay.format(new Date());
  const streaks = getStreaks([...counts.keys()], today);
  return {
    today,
    days: [...counts].map(([date, count]) => ({ date, count })),
    currentStreak: streaks.current,
    bestStreak: streaks.best,
    problemsSolved: solved.length,
    liveInterviews,
    mockInterviews,
  };
}
