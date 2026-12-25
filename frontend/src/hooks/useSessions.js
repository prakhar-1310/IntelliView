import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { sessionApi } from "../api/sessions";

export const useCreateSession = () => {
  const result = useMutation({
    mutationKey: ["createSession"],
    mutationFn: sessionApi.createSession,
    onSuccess: () => toast.success("Session created successfully!"),
    onError: (error) => toast.error(error.response?.data?.message || "Failed to create room"),
  });

  return result;
};

export const useActiveSessions = () => {
  const result = useQuery({
    queryKey: ["activeSessions"],
    queryFn: sessionApi.getActiveSessions,
  });

  return result;
};

export const useMyActiveSessions = () => {
  const result = useQuery({
    queryKey: ["myActiveSessions"],
    queryFn: sessionApi.getMyActiveSessions,
  });

  return result;
};

export const useMyRecentSessions = () => {
  const result = useQuery({
    queryKey: ["myRecentSessions"],
    queryFn: sessionApi.getMyRecentSessions,
  });

  return result;
};

export const useSessionById = (id) => {
  const result = useQuery({
    queryKey: ["session", id],
    queryFn: () => sessionApi.getSessionById(id),
    enabled: !!id,
    // check every 5 seconds whether the session changed, unless it could not be opened at all
    refetchInterval: (query) => (query.state.data || query.state.status !== "error" ? 5000 : false),
    retry: (failureCount, error) => error.response?.status !== 404 && failureCount < 3,
  });

  return result;
};

export const useJoinSession = () => {
  const result = useMutation({
    mutationKey: ["joinSession"],
    mutationFn: sessionApi.joinSession,
    onSuccess: () => toast.success("Joined session successfully!"),
    onError: (error) => toast.error(error.response?.data?.message || "Failed to join session"),
  });

  return result;
};

export const useJoinSessionByCode = () => {
  const result = useMutation({
    mutationKey: ["joinSessionByCode"],
    mutationFn: (data) => sessionApi.joinSessionByCode(data.code),
    onSuccess: () => toast.success("Joined session successfully!"),
    onError: (error) => toast.error(error.response?.data?.message || "Failed to join session"),
  });

  return result;
};

export const useEndSession = () => {
  const result = useMutation({
    mutationKey: ["endSession"],
    mutationFn: sessionApi.endSession,
    onSuccess: () => toast.success("Session ended successfully!"),
    onError: (error) => toast.error(error.response?.data?.message || "Failed to end session"),
  });

  return result;
};

export const useLeaveSession = () => {
  const result = useMutation({
    mutationKey: ["leaveSession"],
    mutationFn: sessionApi.leaveSession,
    onSuccess: () => toast.success("Left session successfully!"),
    onError: (error) => toast.error(error.response?.data?.message || "Failed to leave session"),
  });

  return result;
};

export const useAdminActiveSessions = () => {
  const result = useQuery({
    queryKey: ["adminActiveSessions"],
    queryFn: sessionApi.getAdminActiveSessions,
    refetchInterval: 5000, // poll every 5 seconds for live status
  });

  return result;
};

export const useAdminCancelSession = () => {
  const queryClient = useQueryClient();
  const result = useMutation({
    mutationKey: ["adminCancelSession"],
    mutationFn: sessionApi.cancelSessionAdmin,
    onSuccess: (data) => {
      toast.success(data.message || "Session cancelled by admin!");
      queryClient.invalidateQueries({ queryKey: ["adminActiveSessions"] });
      queryClient.invalidateQueries({ queryKey: ["activeSessions"] });
      queryClient.invalidateQueries({ queryKey: ["myActiveSessions"] });
    },
    onError: (error) => toast.error(error.response?.data?.message || "Failed to cancel session"),
  });

  return result;
};