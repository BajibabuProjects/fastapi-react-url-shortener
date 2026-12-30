
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { shortenUrl, copyToClipboard } from "@/services/urlService";
import { Link, Clipboard, Clock } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ShortenedUrl } from "@/types/url";

const UrlShortener: React.FC = () => {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<ShortenedUrl | null>(null);
  const shortenedUrl = result ? `/r/${result.shortCode}` : "";
  const [isLoading, setIsLoading] = useState(false);
  const queryClient = useQueryClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!url.trim()) return;
    
    setIsLoading(true);
    setResult(null);
    try {
      const result = await shortenUrl(url.trim());
      setResult(result);
      toast.success("Your short link is ready");
      void queryClient.invalidateQueries({ queryKey: ["urls"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to shorten URL");
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleCopy = () => {
    if (shortenedUrl) {
      const fullUrl = `${window.location.origin}${shortenedUrl}`;
      void copyToClipboard(fullUrl);
    }
  };
  
  return (
    <div className="max-w-xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-bold text-gray-800">Shorten Your URL</h2>
        <p className="text-gray-600 mt-2">Paste your long URL below to create a shorter, more manageable link</p>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-grow">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <Link className="h-5 w-5 text-gray-400" />
            </div>
            <Input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Enter your long URL here"
              aria-label="URL to shorten"
              className="pl-10"
              disabled={isLoading}
            />
          </div>
          <Button 
            type="submit"
            disabled={isLoading || !url.trim()}
            className="md:w-auto w-full"
          >
            {isLoading ? "Shortening..." : "Shorten URL"}
          </Button>
        </div>
      </form>
      
      {shortenedUrl && (
        <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="text-gray-700 font-medium mb-2 md:mb-0">
              <a 
                href={shortenedUrl} 
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                {`${window.location.host}${shortenedUrl}`}
              </a>
            </div>
            <Button variant="outline" onClick={handleCopy} className="flex items-center gap-2">
              <Clipboard className="h-4 w-4" />
              <span>Copy</span>
            </Button>
          </div>
          <div className="mt-2 flex items-center text-xs text-gray-500">
            <Clock className="h-3 w-3 mr-1" />
            <span>Expires {result?.expiresAt.toLocaleString()}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default UrlShortener;
