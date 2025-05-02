
import { ShortenedUrl } from "@/types/url";
import { toast } from "sonner";

// Store URLs in local storage for the demo
const STORAGE_KEY = "shortened_urls";

// Set expiration time to 24 hours (in milliseconds)
const EXPIRATION_TIME = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

// Generate a random short code
export const generateShortCode = (): string => {
  const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  const length = 6;
  
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  
  return result;
};

// Get all shortened URLs and filter out expired ones
export const getAllUrls = (): ShortenedUrl[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const urls = stored ? JSON.parse(stored) : [];
    
    // Convert date strings back to Date objects
    urls.forEach((url: ShortenedUrl) => {
      if (typeof url.createdAt === 'string') {
        url.createdAt = new Date(url.createdAt);
      }
    });
    
    // Filter out expired URLs
    const now = new Date().getTime();
    const validUrls = urls.filter((url: ShortenedUrl) => {
      const createdTime = new Date(url.createdAt).getTime();
      return now - createdTime < EXPIRATION_TIME;
    });
    
    // If we filtered out some URLs, save the updated list
    if (validUrls.length < urls.length) {
      saveUrls(validUrls);
    }
    
    return validUrls;
  } catch (error) {
    console.error("Error getting URLs:", error);
    return [];
  }
};

// Save URLs to storage
const saveUrls = (urls: ShortenedUrl[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(urls));
  } catch (error) {
    console.error("Error saving URLs:", error);
  }
};

// Create a new shortened URL
export const shortenUrl = (originalUrl: string): ShortenedUrl => {
  // Validate URL
  try {
    // Add protocol if missing
    if (!originalUrl.startsWith('http://') && !originalUrl.startsWith('https://')) {
      originalUrl = 'https://' + originalUrl;
    }
    
    // Check if valid URL
    new URL(originalUrl);
  } catch (e) {
    toast.error("Please enter a valid URL");
    throw new Error("Invalid URL");
  }
  
  // Clean up expired URLs before adding a new one
  const urls = getAllUrls();
  
  // Check if URL already exists
  const existing = urls.find(url => url.originalUrl === originalUrl);
  if (existing) {
    toast.info("URL already shortened");
    return existing;
  }
  
  const newUrl: ShortenedUrl = {
    id: Date.now().toString(),
    originalUrl,
    shortCode: generateShortCode(),
    createdAt: new Date(),
    clicks: 0
  };
  
  urls.push(newUrl);
  saveUrls(urls);
  
  toast.success("URL shortened successfully");
  return newUrl;
};

// Get URL by short code
export const getUrlByShortCode = (shortCode: string): ShortenedUrl | undefined => {
  console.log("Looking for shortCode:", shortCode);
  const urls = getAllUrls();
  const foundUrl = urls.find(url => url.shortCode === shortCode);
  console.log("Found URL:", foundUrl);
  return foundUrl;
};

// Record a click on a shortened URL
export const recordClick = (shortCode: string): ShortenedUrl | undefined => {
  const urls = getAllUrls();
  const urlIndex = urls.findIndex(url => url.shortCode === shortCode);
  
  if (urlIndex !== -1) {
    urls[urlIndex].clicks += 1;
    saveUrls(urls);
    return urls[urlIndex];
  }
  
  return undefined;
};

// Copy shortened URL to clipboard
export const copyToClipboard = (url: string): void => {
  navigator.clipboard.writeText(url)
    .then(() => {
      toast.success("Copied to clipboard");
    })
    .catch(() => {
      toast.error("Failed to copy URL");
    });
};
