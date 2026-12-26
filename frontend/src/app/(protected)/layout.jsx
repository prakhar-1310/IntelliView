"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import toast from "react-hot-toast";
import { forgetPage, rememberPage } from "../../lib/returnPage";

/** Every page in this folder needs a signed-in user; others go to the home page. */
export default function ProtectedLayout({ children }) {
  const { isLoaded, isSignedIn } = useUser();
  const router = useRouter();
  const wasSignedInRef = useRef(false);

  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn) {
      wasSignedInRef.current = true;
      forgetPage();
      return;
    }
    // not after signing out: the next person on this computer must not land in this page
    if (!wasSignedInRef.current) {
      rememberPage();
      toast("Please sign in to open this page.", { id: "sign-in" });
    }
    router.replace("/");
  }, [isLoaded, isSignedIn, router]);

  return isLoaded && isSignedIn ? children : null;
}
