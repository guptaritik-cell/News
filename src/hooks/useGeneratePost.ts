"use client";
import { useState, useCallback } from "react";

export interface GeneratedPostItem {
  platform: string;
  platformName: string;
  content: string;
  characterCount: number;
  characterLimit: number;
  wordCount: number;
  estimatedReach: "Low" | "Medium" | "High" | "Viral";
  reachReason: string;
  isOverLimit: boolean;
}

export interface GenerateParams {
  title: string;
  summary: string;
  platforms: string[];
  customInstructions: string;
}

export function useGeneratePost() {
  const [posts, setPosts] = useState<GeneratedPostItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(async (params: GenerateParams) => {
    setIsLoading(true);
    setError(null);
    setPosts([]);
    try {
      const res = await fetch("/api/generate-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");
      setPosts(data.posts);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const regenerateSingle = useCallback(
    async (platform: string, params: GenerateParams): Promise<GeneratedPostItem | null> => {
      try {
        const res = await fetch("/api/generate-post", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...params, platforms: [platform] }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        const newPost = data.posts[0] as GeneratedPostItem;
        setPosts((prev) => prev.map((p) => (p.platform === platform ? newPost : p)));
        return newPost;
      } catch {
        return null;
      }
    },
    []
  );

  return { posts, isLoading, error, generate, regenerateSingle };
}
