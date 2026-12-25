import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-4xl font-light text-primary">Page not found</h1>
      <p className="text-black/60 font-light">This page does not exist or has moved.</p>
      <Link href="/" className="ui-btn ui-btn-primary">
        Go home
      </Link>
    </main>
  );
}
