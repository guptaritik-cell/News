"use client";

import { useState, useCallback } from "react";

export interface GeneratedPost {
  variant: number;
  label: string;
  content: string;
  hashtags: string[];
  characterCount: number;
  engagementAngle: string;
  isWithinLimit: boolean;
}

export interface CreatePostParams {
  platform: string;
  tone: string;
  newsContext: string;
  includeHashtags: boolean;
  includeEmojis: boolean;
  variants?: number;
}

interface UseCreatePostReturn {
  posts: GeneratedPost[];
  isLoading: boolean;
  error: string | null;
  platformName: string;
  characterLimit: number;
  createPost: (params: CreatePostParams) => Promise<void>;
  reset: () => void;
}

export function useCreatePost(): UseCreatePostReturn {
  const [posts, setPosts] = useState<GeneratedPost[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [platformName, setPlatformName] = useState("");
  const [characterLimit, setCharacterLimit] = useState(280);

  const createPost = useCallback(async (params: CreatePostParams) => {
    setIsLoading(true);
    setError(null);
    setPosts([]);

    try {
      const response = await fetch("/api/create-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate posts");
      }

      setPosts(data.posts);
      setPlatformName(data.platform);
      setCharacterLimit(data.characterLimit);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error occurred");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setPosts([]);
    setError(null);
    setIsLoading(false);
  }, []);

  return { posts, isLoading, error, platformName, characterLimit, createPost, reset };
}
