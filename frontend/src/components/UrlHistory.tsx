
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { getAllUrls, copyToClipboard, fullShortUrl } from "@/services/urlService";
import { Clipboard, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

const UrlHistory: React.FC = () => {
  const { data: urls = [], isPending, error, refetch } = useQuery({
    queryKey: ["urls"],
    queryFn: getAllUrls,
    refetchInterval: 10000,
    retry: 1,
  });

  if (isPending) {
    return <p className="mt-6 text-center text-gray-500" role="status">Loading your links...</p>;
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto mt-8 p-6 bg-white rounded-lg shadow-md" role="alert">
        <p className="text-red-600">{error.message}</p>
        <Button variant="outline" className="mt-3" onClick={() => void refetch()}>Retry</Button>
      </div>
    );
  }
  
  if (urls.length === 0) {
    return null;
  }
  
  const handleCopy = (shortCode: string) => {
    void copyToClipboard(fullShortUrl(shortCode));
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
  const getTimeRemaining = (expiresAt: Date) => {
    const remaining = expiresAt.getTime() - Date.now();
    if (remaining <= 0) return "Expired";
    const hoursLeft = Math.floor(remaining / (60 * 60 * 1000));
    const minutesLeft = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
    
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
              <span>{getTimeRemaining(url.expiresAt)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UrlHistory;
