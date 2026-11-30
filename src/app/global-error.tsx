'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body className="bg-black text-white flex items-center justify-center min-h-screen">
        <div className="text-center p-6 space-y-4">
          <h2 className="text-xl font-bold">Something went wrong</h2>
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2 bg-blue-600 rounded-xl text-white font-bold text-sm"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
