
import React, { useState, useEffect } from "react";
import { getAllUrls, copyToClipboard } from "@/services/urlService";
import { ShortenedUrl } from "@/types/url";
import { Clipboard, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

const UrlHistory: React.FC = () => {
  const [urls, setUrls] = useState<ShortenedUrl[]>([]);
  
  useEffect(() => {
    // Get all URLs from storage
    const loadUrls = () => {
      const allUrls = getAllUrls().sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      console.log("Loaded URLs:", allUrls);
      setUrls(allUrls);
    };
    
    loadUrls();
    
    // Setup interval to refresh the list every 5 seconds
    const interval = setInterval(loadUrls, 5000);
    
    return () => clearInterval(interval);
  }, []);
  
  if (urls.length === 0) {
    return null;
  }
  
  const handleCopy = (shortCode: string) => {
    const baseUrl = window.location.origin;
    const fullUrl = `${baseUrl}/r/${shortCode}`;
    console.log("Copying from history:", fullUrl);
    copyToClipboard(fullUrl);
  };
  
  // Format date to a readable format
  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };
  
  // Calculate time remaining until expiration
  const getTimeRemaining = (createdAt: Date) => {
    const created = new Date(createdAt).getTime();
    const now = new Date().getTime();
    const elapsed = now - created;
    const dayInMs = 24 * 60 * 60 * 1000;
    
    if (elapsed >= dayInMs) return "Expired";
    
    const hoursLeft = Math.floor((dayInMs - elapsed) / (60 * 60 * 1000));
    const minutesLeft = Math.floor(((dayInMs - elapsed) % (60 * 60 * 1000)) / (60 * 1000));
    
    return `${hoursLeft}h ${minutesLeft}m remaining`;
  };
  
  return (
    <div className="max-w-xl mx-auto mt-8 p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-xl font-bold text-gray-800 mb-4">Your Recent URLs</h2>
      
      <div className="space-y-4">
        {urls.slice(0, 5).map((url) => (
          <div key={url.id} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex flex-col md:flex-row justify-between mb-2">
              <div className="truncate max-w-[300px]">
                <span className="text-sm font-semibold text-gray-600">Original: </span>
                <a 
                  href={url.originalUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline text-sm"
                >
                  {url.originalUrl}
                </a>
              </div>
              <div className="text-xs text-gray-500 mt-1 md:mt-0">
                {formatDate(url.createdAt)}
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <span className="text-sm font-semibold text-gray-600 mr-2">Short URL: </span>
                <a 
                  href={`/r/${url.shortCode}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline text-sm"
                >
                  {`${window.location.host}/r/${url.shortCode}`}
                </a>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500">{url.clicks} clicks</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleCopy(url.shortCode)}
                  className="h-8 w-8 p-0"
                  aria-label="Copy URL"
                >
                  <Clipboard className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            <div className="mt-1 flex items-center text-xs text-gray-500">
              <Clock className="h-3 w-3 mr-1" />
              <span>{getTimeRemaining(url.createdAt)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UrlHistory;
