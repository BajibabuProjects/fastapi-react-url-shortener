
import React, { useState, useEffect } from "react";
import { getAllUrls, copyToClipboard } from "@/services/urlService";
import { ShortenedUrl } from "@/types/url";
import { Clipboard } from "lucide-react";
import { Button } from "@/components/ui/button";

const UrlHistory: React.FC = () => {
  const [urls, setUrls] = useState<ShortenedUrl[]>([]);
  
  useEffect(() => {
    // Get all URLs from storage
    setUrls(getAllUrls().sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ));
    
    // Setup interval to refresh the list every 5 seconds
    const interval = setInterval(() => {
      setUrls(getAllUrls().sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ));
    }, 5000);
    
    return () => clearInterval(interval);
  }, []);
  
  if (urls.length === 0) {
    return null;
  }
  
  const handleCopy = (shortCode: string) => {
    const baseUrl = window.location.origin;
    copyToClipboard(`${baseUrl}/r/${shortCode}`);
  };
  
  // Format date to a readable format
  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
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
          </div>
        ))}
      </div>
    </div>
  );
};

export default UrlHistory;
