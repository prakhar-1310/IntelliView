import { useSyncExternalStore } from "react";

const QUERY = "(max-width: 1023px)";

const subscribe = (onChange) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

const isCompact = () => window.matchMedia(QUERY).matches;
const onServer = () => false; // there is no screen to measure while rendering on the server

/** True on phones and small tablets, where side-by-side panels do not fit. */
export const useIsCompact = () => useSyncExternalStore(subscribe, isCompact, onServer);
