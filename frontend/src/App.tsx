import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { getHealth, getSquadProjection, type HealthResponse } from "@/lib/api";

export function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [projection, setProjection] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const runSmokeCheck = useCallback(async (isCancelled?: () => boolean) => {
    setLoading(true);
    setError(null);

    try {
      const [healthData, projectionData] = await Promise.all([
        getHealth(),
        getSquadProjection(2483950, 5),
      ]);
      if (isCancelled?.()) return;
      setHealth(healthData);
      setProjection(projectionData);
    } catch (err) {
      if (isCancelled?.()) return;
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      if (!isCancelled?.()) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      void runSmokeCheck(() => cancelled);
    });

    return () => {
      cancelled = true;
    };
  }, [runSmokeCheck]);

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">FplHorizon Smoke Check</h1>
          <p className="text-sm text-neutral-500">
            Backend: {import.meta.env.VITE_API_BASE_URL ?? "https://fpl-squad-planner.onrender.com"}
          </p>
        </div>
        <Button onClick={() => void runSmokeCheck()} disabled={loading}>
          {loading ? "Checking..." : "Re-run Check"}
        </Button>
      </div>

      {error && (
        <pre className="overflow-auto rounded border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          {error}
        </pre>
      )}

      {health && (
        <section className="rounded border p-4">
          <h2 className="mb-2 font-medium">/api/health</h2>
          <pre className="overflow-auto text-xs">{JSON.stringify(health, null, 2)}</pre>
        </section>
      )}

      {projection !== null && (
        <section className="rounded border p-4">
          <h2 className="mb-2 font-medium">/api/managers/2483950/projection</h2>
          <pre className="overflow-auto text-xs">{JSON.stringify(projection, null, 2)}</pre>
        </section>
      )}
    </main>
  );
}

export default App;
