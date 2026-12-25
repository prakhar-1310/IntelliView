import { useQuery } from "@tanstack/react-query";
import { useUser } from "@clerk/nextjs";
import axiosInstance from "../lib/axios";

/**
 * Whether the signed-in user is an admin, as decided by the backend (ADMIN_EMAILS).
 * This only controls what is shown; the backend checks every admin request itself.
 */
export function useIsAdmin() {
  const { user } = useUser();
  const { data, isLoading } = useQuery({
    queryKey: ["me", user?.id],
    queryFn: async () => (await axiosInstance.get("/users/me")).data,
    enabled: Boolean(user),
    staleTime: Infinity,
  });

  return { isAdmin: Boolean(data?.isAdmin), isLoading: !user || isLoading };
}
