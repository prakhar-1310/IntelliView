import axiosInstance from "../lib/axios";

/** ID of the best video for the search, or null if there is none. */
export const findYoutubeVideo = async (query) =>
  (await axiosInstance.get("/youtube/search", { params: { q: query } })).data.videoId;
