import axiosInstance from "../lib/axios";

const data = (request) => request.then((response) => response.data);

export const interviewApi = {
  generateQuestions: ({ topic, difficulty, count }) =>
    data(axiosInstance.post("/grok/interview/questions", { topic, difficulty, count })),

  evaluateAnswers: ({ topic, difficulty, questionsAndAnswers, videoFrames }) =>
    data(axiosInstance.post("/grok/interview/evaluate", { topic, difficulty, questionsAndAnswers, videoFrames })),

  saveReport: (report) => data(axiosInstance.post("/interview/save", report)),

  getHistory: () => data(axiosInstance.get("/interview/history")),

  getById: (id) => data(axiosInstance.get(`/interview/${id}`)),
};
