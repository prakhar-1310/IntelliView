"use client";

import { useState } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";

export default function Providers({ children }) {
  // created per visitor: a shared client would leak cached data between users on the server
  const [queryClient] = useState(() => new QueryClient());

  return (
    <ClerkProvider publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      <Toaster containerStyle={{ top: 88 }} toastOptions={{ duration: 3000 }} />
    </ClerkProvider>
  );
}
