"use client";

import { useState, useEffect, useCallback } from "react";
import type { NewsArticle } from "@/lib/supabase";

interface UseArchiveReturn {
  items: NewsArticle[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
}

export function useArchive(): UseArchiveReturn {
  const [items, setItems] = useState<NewsArticle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/archive");
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to load archive");
      }
      const data = await res.json();
      setItems(data.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteItem = useCallback(async (id: string) => {
    const res = await fetch("/api/archive", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Delete failed");
    }
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { items, isLoading, error, refresh, deleteItem };
}
