import { useSyncExternalStore } from "react";

const query = window.matchMedia("(max-width: 1023px)");

const subscribe = (onChange) => {
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** True on phones and small tablets, where side-by-side panels do not fit. */
export const useIsCompact = () => useSyncExternalStore(subscribe, () => query.matches);
