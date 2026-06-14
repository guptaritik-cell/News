import { useState, useCallback } from "react";
import type { NewsItem } from "@/components/news/NewsCard";

interface FetchNewsParams {
  categories: string[];
  count: number;
  freshness: string;
}

interface FetchNewsResult {
  savedCount: number;
}

interface UseFetchNewsReturn {
  items: NewsItem[];
  isLoading: boolean;
  error: string | null;
  fetchNews: (params: FetchNewsParams) => Promise<FetchNewsResult | undefined>;
  reset: () => void;
}

export function useFetchNews(): UseFetchNewsReturn {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNews = useCallback(async (params: FetchNewsParams): Promise<FetchNewsResult | undefined> => {
    setIsLoading(true);
    setError(null);
    setItems([]);

    try {
      const response = await fetch("/api/fetch-news", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch news");
      }

      setItems(data.items || []);
      return { savedCount: data.savedCount ?? 0 };
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred";
      setError(message);
      return undefined;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setItems([]);
    setError(null);
    setIsLoading(false);
  }, []);

  return { items, isLoading, error, fetchNews, reset };
}
