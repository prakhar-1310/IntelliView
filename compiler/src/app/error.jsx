"use client";

export default function ErrorPage({ reset }) {
  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="card max-w-md text-center space-y-4">
        <h1 className="card-title">The page could not be loaded</h1>
        <p className="text-sm">
          This is usually the database. Check MONGODB_URI in the project settings, and that MongoDB Atlas allows
          connections from anywhere (Network Access).
        </p>
        <button onClick={reset} className="btn btn-primary">
          Try again
        </button>
      </div>
    </main>
  );
}
