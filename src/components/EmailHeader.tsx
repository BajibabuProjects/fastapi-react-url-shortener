
import React from "react";
import { Clock, Clipboard, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { copyEmailToClipboard, extendEmailLifetime } from "@/services/emailService";
import { TempEmailAccount } from "@/types/email";

interface EmailHeaderProps {
  account: TempEmailAccount;
  onExtend: () => void;
  timeLeft: string;
}

const EmailHeader: React.FC<EmailHeaderProps> = ({ account, onExtend, timeLeft }) => {
  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-4">Temporary Email Address</h1>
      
      <div className="flex flex-col md:flex-row md:items-center mb-4">
        <div className="flex-1 mb-4 md:mb-0">
          <div className="bg-gray-100 p-3 rounded-lg flex items-center justify-between">
            <span className="text-lg font-medium text-brand-blue break-all">
              {account.emailAddress}
            </span>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => copyEmailToClipboard(account.emailAddress)}
              aria-label="Copy email address"
            >
              <Clipboard className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        <div className="flex space-x-3">
          <div className="flex items-center bg-brand-gray p-3 rounded-lg">
            <Clock className="h-4 w-4 text-gray-600 mr-2" />
            <span className="text-sm font-medium">
              {timeLeft}
            </span>
          </div>
          
          <Button 
            variant="outline" 
            onClick={onExtend} 
            className="flex items-center"
            aria-label="Extend email lifetime"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            <span>Add 10 Min</span>
          </Button>
        </div>
      </div>
      
      <p className="text-sm text-gray-600">
        Your temporary email address will automatically receive incoming emails and expire after the time shown above.
      </p>
    </div>
  );
};

export default EmailHeader;
