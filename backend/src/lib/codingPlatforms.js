import axios from "axios";

const toDate = (unixSeconds) => new Date(unixSeconds * 1000).toISOString().split("T")[0];

async function queryLeetCode(query, username) {
  const response = await axios.post(
    "https://leetcode.com/graphql/",
    { query, variables: { username } },
    { headers: { "Content-Type": "application/json", Referer: "https://leetcode.com" } }
  );
  return response.data?.data;
}

const PROFILE_QUERY = `
  query getUserProfile($username: String!) {
    matchedUser(username: $username) {
      submitStats { acSubmissionNum { difficulty count } }
      userCalendar { totalActiveDays submissionCalendar }
      badges { id name displayName icon hoverText }
    }
  }
`;

const CONTEST_QUERY = `
  query getUserContestRanking($username: String!) {
    userContestRanking(username: $username) { attendedContestsCount rating }
  }
`;

/** @returns {Promise<object|null>} null when the user does not exist or LeetCode is unreachable */
export async function getLeetCodeStats(username) {
  try {
    const [profile, contest] = await Promise.all([
      queryLeetCode(PROFILE_QUERY, username),
      // contest data fails for some users; the rest of their profile is still useful
      queryLeetCode(CONTEST_QUERY, username).catch(() => null),
    ]);

    const user = profile?.matchedUser;
    if (!user) return null;

    const solved = (difficulty) =>
      user.submitStats.acSubmissionNum.find((s) => s.difficulty === difficulty)?.count || 0;
    const [easy, medium, hard] = [solved("Easy"), solved("Medium"), solved("Hard")];

    // JSON text: { "<unix time>": submissions }
    const calendar = JSON.parse(user.userCalendar?.submissionCalendar || "{}");
    const ranking = contest?.userContestRanking;

    return {
      problemsSolved: easy + medium + hard,
      easy,
      medium,
      hard,
      activeDays: user.userCalendar?.totalActiveDays || 0,
      activeDates: Object.keys(calendar).filter((time) => calendar[time] > 0).map(toDate),
      rating: Math.round(ranking?.rating || 0),
      contests: ranking?.attendedContestsCount || 0,
      badges: (user.badges || []).map((badge) => ({
        ...badge,
        icon: badge.icon?.startsWith("http") ? badge.icon : `https://leetcode.com${badge.icon}`,
      })),
    };
  } catch (error) {
    console.error("LeetCode API error:", error.message);
    return null;
  }
}

/** @returns {Promise<object|null>} null when the user does not exist or Codeforces is unreachable */
export async function getCodeForcesStats(username) {
  const handle = encodeURIComponent(username);
  const query = async (path) => (await axios.get(`https://codeforces.com/api/${path}`)).data.result;

  try {
    // one after another: Codeforces limits how often it can be called
    const [user] = await query(`user.info?handles=${handle}`);
    const contests = await query(`user.rating?handle=${handle}`);
    const submissions = await query(`user.status?handle=${handle}&from=1&count=10000`);

    const solved = submissions
      .filter((s) => s.verdict === "OK")
      .map((s) => `${s.problem.contestId}-${s.problem.index}`);
    const activeDates = [...new Set(submissions.map((s) => toDate(s.creationTimeSeconds)))];

    return {
      problemsSolved: new Set(solved).size,
      activeDays: activeDates.length,
      activeDates,
      rating: user.rating || 0,
      maxRating: user.maxRating || 0,
      rank: user.rank || "Unrated",
      contests: contests.length,
    };
  } catch (error) {
    console.error("Codeforces API error:", error.message);
    return null;
  }
}
