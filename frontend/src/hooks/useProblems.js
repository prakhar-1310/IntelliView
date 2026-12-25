import { useQuery } from "@tanstack/react-query";
import { problemApi } from "../api/problems";

const NONE = [];
const numbered = ({ problems }) => problems.map((problem, i) => ({ ...problem, sequenceNumber: i + 1 }));

/** All problems the user can see, numbered in the order they are listed. */
export function useProblems(options) {
  const { data = NONE, ...query } = useQuery({
    queryKey: ["problems"],
    queryFn: problemApi.getProblems,
    select: numbered,
    ...options,
  });
  return { problems: data, ...query };
}
