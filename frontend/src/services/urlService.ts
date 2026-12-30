import { ShortenedUrl } from "@/types/url";
import { toast } from "sonner";

type ApiUrl = Omit<ShortenedUrl, "createdAt" | "expiresAt"> & {
  createdAt: string;
  expiresAt: string;
};

function fromApi(url: ApiUrl): ShortenedUrl {
  return {
    ...url,
    createdAt: new Date(url.createdAt),
    expiresAt: new Date(url.expiresAt),
  };
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, { ...options, credentials: "same-origin" });
  } catch {
    throw new Error("Cannot reach the server. Please try again.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = body?.detail;
    const message = typeof detail === "string"
      ? detail
      : Array.isArray(detail)
        ? "Please enter a valid HTTP or HTTPS URL without spaces or credentials."
        : "The server could not complete the request. Please try again.";
    throw new Error(message);
  }
  return response.json();
}

export async function getAllUrls(): Promise<ShortenedUrl[]> {
  const urls = await request<ApiUrl[]>("/api/urls");
  return urls.map(fromApi);
}

export async function shortenUrl(originalUrl: string): Promise<ShortenedUrl> {
  const url = await request<ApiUrl>("/api/urls", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ originalUrl }),
  });
  return fromApi(url);
}

export function fullShortUrl(shortCode: string): string {
  return `${window.location.origin}/r/${encodeURIComponent(shortCode)}`;
}

export async function copyToClipboard(url: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Copied to clipboard");
  } catch {
    toast.error("Failed to copy URL");
  }
}
