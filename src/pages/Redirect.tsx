
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getUrlByShortCode, recordClick } from "@/services/urlService";

const Redirect: React.FC = () => {
  const { shortCode } = useParams<{ shortCode: string }>();
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(3);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    if (!shortCode) {
      setError("Invalid URL");
      return;
    }
    
    console.log("Redirecting with shortCode:", shortCode);
    const url = getUrlByShortCode(shortCode);
    
    if (!url) {
      setError("URL not found or has expired");
      return;
    }
    
    // Make sure originalUrl is valid
    try {
      // Add protocol if missing
      let urlToRedirect = url.originalUrl;
      if (!urlToRedirect.startsWith('http://') && !urlToRedirect.startsWith('https://')) {
        urlToRedirect = 'https://' + urlToRedirect;
      }
      
      setOriginalUrl(urlToRedirect);
      recordClick(shortCode);
      
      // Countdown before redirect
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            console.log("Redirecting to:", urlToRedirect);
            // Direct redirect to the original URL
            window.location.href = urlToRedirect;
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
      return () => clearInterval(timer);
    } catch (error) {
      console.error("Error redirecting:", error);
      setError("Invalid destination URL");
      return;
    }
  }, [shortCode, navigate]);
  
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full p-8 bg-white rounded-lg shadow-lg text-center">
        {error ? (
          <>
            <div className="text-red-500 text-xl font-bold mb-4">{error}</div>
            <p className="mb-6">The URL you are trying to visit does not exist or has expired.</p>
            <button
              onClick={() => navigate("/")}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
            >
              Go to Home
            </button>
          </>
        ) : (
          <>
            <div className="text-2xl font-bold mb-4">Redirecting...</div>
            <div className="mb-6">
              <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-600 transition-all duration-1000 ease-linear"
                  style={{ width: `${((3 - countdown) / 3) * 100}%` }}
                ></div>
              </div>
              <p className="mt-2 text-gray-600">Redirecting in {countdown} seconds</p>
            </div>
            
            <div className="text-gray-700 mb-6">
              <p className="mb-2">You are being redirected to:</p>
              <div className="text-blue-600 font-medium truncate">
                {originalUrl}
              </div>
            </div>
            
            <div className="flex flex-col md:flex-row gap-2 justify-center">
              <button
                onClick={() => originalUrl && (window.location.href = originalUrl)}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
              >
                Redirect Now
              </button>
              <button
                onClick={() => navigate("/")}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Redirect;
