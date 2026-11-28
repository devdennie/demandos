"use client";

import { useEffect, useState } from "react";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const STATIC_DEMO = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  if (STATIC_DEMO) {
    const { DemoError, handleDemoRequest } = await import("@/lib/demo/handle");
    try {
      return await handleDemoRequest<T>(path, init);
    } catch (error) {
      if (error instanceof DemoError) throw new ApiError(error.status, error.message);
      throw error;
    }
  }

  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      0,
      "The DemandOS API is not responding. Retry in a moment. On a local machine, start the backend on port 8741.",
    );
  }

  if (!response.ok) {
    let detail = response.statusText || "The request failed.";
    try {
      const body = (await response.json()) as { detail?: unknown };
      if (typeof body.detail === "string" && body.detail.trim()) {
        detail = body.detail;
      }
    } catch {
      /* The body was not JSON. */
    }
    throw new ApiError(response.status, detail);
  }

  return (await response.json()) as T;
}

export function useResource<T>(path: string | null) {
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    api<T>(path)
      .then((next) => {
        if (!cancelled) {
          setData(next);
          setError(null);
          setStatus("ready");
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setStatus("error");
          setError(reason instanceof Error ? reason.message : "Something went wrong.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [path, tick]);

  return {
    status: path ? status : "ready",
    data,
    error,
    reload: () => setTick((value) => value + 1),
  };
}
