
import React, { useState, useEffect } from "react";
import EmailHeader from "@/components/EmailHeader";
import EmailList from "@/components/EmailList";
import EmailContent from "@/components/EmailContent";
import TestButtons from "@/components/TestButtons";
import { Email, TempEmailAccount } from "@/types/email";
import { createTempEmailAccount, extendEmailLifetime } from "@/services/emailService";

const Index = () => {
  const [account, setAccount] = useState<TempEmailAccount>(createTempEmailAccount());
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [timeLeft, setTimeLeft] = useState<string>("");

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const diff = account.expiresAt.getTime() - now.getTime();
      
      if (diff <= 0) {
        setAccount(createTempEmailAccount());
        setSelectedEmail(null);
      } else {
        const minutes = Math.floor(diff / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        setTimeLeft(`${minutes}:${seconds.toString().padStart(2, "0")}`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [account]);

  const handleExtendLifetime = () => {
    setAccount(extendEmailLifetime(account));
  };

  return (
    <div className="min-h-screen bg-brand-gray p-4">
      <div className="container max-w-6xl mx-auto">
        <header className="py-6">
          <h1 className="text-3xl font-bold text-center text-gray-800">
            10 Minute Mail Clone
          </h1>
          <p className="text-center text-gray-600 mt-2">
            Disposable temporary email - protect your privacy
          </p>
        </header>

        <main>
          <EmailHeader 
            account={account} 
            onExtend={handleExtendLifetime} 
            timeLeft={timeLeft} 
          />
          
          <TestButtons 
            account={account} 
            onAccountUpdate={setAccount} 
          />
          
          <div className="grid md:grid-cols-2 gap-6">
            <EmailList 
              account={account} 
              onAccountUpdate={setAccount} 
              selectedEmail={selectedEmail} 
              onSelectEmail={setSelectedEmail} 
            />
            
            <EmailContent email={selectedEmail} />
          </div>
        </main>

        <footer className="py-8 text-center text-gray-500 text-sm">
          <p>© {new Date().getFullYear()} Temporary Email Service - For demonstration purposes</p>
          <p className="mt-2">This is a clone of 10minutemail.com created for educational purposes</p>
        </footer>
      </div>
    </div>
  );
};

export default Index;
