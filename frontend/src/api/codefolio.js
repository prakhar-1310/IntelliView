import axiosInstance from "../lib/axios";

export const codefolioApi = {
  getUsernames: async () => (await axiosInstance.get("/codefolio/usernames")).data.usernames,

  saveUsernames: async (usernames) =>
    (await axiosInstance.post("/codefolio/usernames", usernames)).data.usernames,

  /** @param {"leetcode"|"codeforces"} platform */
  getStats: async (platform, username) =>
    (await axiosInstance.get("/codefolio/platform", { params: { platform, username } })).data.stats,
};
