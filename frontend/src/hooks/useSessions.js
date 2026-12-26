import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { sessionApi } from "../api/sessions";

const REFRESH_MS = 5000;

const useSessionMutation = (mutationFn, successMessage, errorMessage, options) =>
  useMutation({
    mutationFn,
    onSuccess: () => toast.success(successMessage),
    // the rate limit answers with "error", everything else with "message"
    onError: ({ response }) => toast.error(response?.data?.message || response?.data?.error || errorMessage),
    ...options,
  });

export const useActiveSessionCount = () =>
  useQuery({ queryKey: ["activeSessions"], queryFn: sessionApi.getActiveSessionCount });

export const useMyActiveSessions = () =>
  useQuery({ queryKey: ["myActiveSessions"], queryFn: sessionApi.getMyActiveSessions });

export const useMyRecentSessions = () =>
  useQuery({ queryKey: ["myRecentSessions"], queryFn: sessionApi.getMyRecentSessions });

export const useSessionById = (id) =>
  useQuery({
    queryKey: ["session", id],
    queryFn: () => sessionApi.getSessionById(id),
    // keep checking whether the session changed, unless it could not be opened at all
    refetchInterval: (query) => (query.state.data || query.state.status !== "error" ? REFRESH_MS : false),
    retry: (failureCount, error) => error.response?.status !== 404 && failureCount < 3,
  });

export const useAdminActiveSessions = () =>
  useQuery({
    queryKey: ["adminActiveSessions"],
    queryFn: sessionApi.getAdminActiveSessions,
    refetchInterval: REFRESH_MS,
  });

export const useCreateSession = () =>
  useSessionMutation(sessionApi.createSession, "Session created successfully!", "Failed to create room");

export const useJoinSession = () =>
  useSessionMutation(sessionApi.joinSession, "Joined session successfully!", "Failed to join session");

export const useJoinSessionByCode = () =>
  useSessionMutation(sessionApi.joinSessionByCode, "Joined session successfully!", "Failed to join session");

export const useEndSession = () =>
  useSessionMutation(sessionApi.endSession, "Session ended successfully!", "Failed to end session");

export const useInviteToSession = () =>
  useSessionMutation(sessionApi.inviteToSession, "Invitation sent!", "Failed to send the invitation");

export const useLeaveSession = () =>
  useSessionMutation(sessionApi.leaveSession, "Left session successfully!", "Failed to leave session");

export const useAdminCancelSession = () => {
  const queryClient = useQueryClient();
  return useSessionMutation(
    sessionApi.cancelSessionAdmin,
    "Session cancelled by admin successfully",
    "Failed to cancel session",
    { onSettled: () => queryClient.invalidateQueries({ queryKey: ["adminActiveSessions"] }) }
  );
};
