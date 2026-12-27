import axiosInstance from "../lib/axios";

export const activityApi = {
  getStats: async () => {
    // so that a day begins at midnight where the user is
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    const response = await axiosInstance.get("/activity", { params: { timezone: timeZone } });
    return response.data;
  },
};
