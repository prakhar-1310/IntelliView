import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "@clerk/nextjs";
import toast from "react-hot-toast";
import { codefolioApi } from "../api/codefolio";

const HALF_HOUR = 30 * 60 * 1000;

async function loadPlatform(platform, username) {
  if (!username) return null;
  try {
    return await codefolioApi.getStats(platform, username);
  } catch (error) {
    toast.error(error.response?.data?.message || `Could not load your ${platform} data`);
    return null;
  }
}

/** The user's platform usernames and their statistics. A platform that could not be loaded is null. */
export function useCodeFolio() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const usernamesKey = ["codefolioUsernames", user?.id];

  const usernamesQuery = useQuery({
    queryKey: usernamesKey,
    queryFn: codefolioApi.getUsernames,
    enabled: Boolean(user),
  });
  const { leetcode, codeforces } = usernamesQuery.data ?? {};

  const statsQuery = useQuery({
    queryKey: ["codefolioStats", leetcode, codeforces],
    queryFn: async () => {
      const [lc, cf] = await Promise.all([
        loadPlatform("leetcode", leetcode),
        loadPlatform("codeforces", codeforces),
      ]);
      return { leetcode: lc, codeforces: cf };
    },
    enabled: Boolean(leetcode || codeforces),
    // the platforms are slow and limit how often they can be asked
    staleTime: HALF_HOUR,
    gcTime: HALF_HOUR,
  });

  const saveMutation = useMutation({
    mutationFn: codefolioApi.saveUsernames,
    onSuccess: (saved) => {
      queryClient.setQueryData(usernamesKey, saved);
      queryClient.invalidateQueries({ queryKey: ["codefolioStats"] });
      toast.success("Settings saved!");
    },
    onError: () => toast.error("Your settings could not be saved. Please try again."),
  });

  return {
    usernames: usernamesQuery.data,
    stats: statsQuery.data,
    isLoading: usernamesQuery.isPending || statsQuery.isLoading,
    saveUsernames: saveMutation.mutate,
  };
}
