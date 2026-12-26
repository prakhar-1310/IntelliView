"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { getRememberedPage } from "../lib/returnPage";

/** Sends signed-in visitors from the home page to the page they wanted to open, or to their dashboard. */
export default function RedirectSignedIn() {
  const { isSignedIn } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (isSignedIn) router.replace(getRememberedPage() ?? "/dashboard");
  }, [isSignedIn, router]);

  return null;
}
