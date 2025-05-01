
import React from "react";
import { Mail, Trash2 } from "lucide-react";
import { Email, TempEmailAccount } from "@/types/email";
import { deleteEmail, markEmailAsRead } from "@/services/emailService";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface EmailListProps {
  account: TempEmailAccount;
  onAccountUpdate: (updatedAccount: TempEmailAccount) => void;
  selectedEmail: Email | null;
  onSelectEmail: (email: Email) => void;
}

const EmailList: React.FC<EmailListProps> = ({ 
  account, 
  onAccountUpdate, 
  selectedEmail, 
  onSelectEmail 
}) => {
  const { messages } = account;

  const handleEmailClick = (email: Email) => {
    if (!email.read) {
      onAccountUpdate(markEmailAsRead(account, email.id));
    }
    onSelectEmail(email);
  };

  const handleDeleteEmail = (email: Email, e: React.MouseEvent) => {
    e.stopPropagation();
    onAccountUpdate(deleteEmail(account, email.id));
    if (selectedEmail && selectedEmail.id === email.id) {
      onSelectEmail(null as unknown as Email);
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-6 flex-1 overflow-hidden">
      <h2 className="text-xl font-semibold text-gray-800 mb-4">Inbox</h2>
      
      {messages.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <Mail className="mx-auto h-12 w-12 text-gray-300 mb-3" />
          <p>Your inbox is empty</p>
          <p className="text-sm mt-2">Waiting for new messages...</p>
        </div>
      ) : (
        <div className="space-y-1 max-h-[300px] overflow-y-auto">
          {messages.map((email) => (
            <div key={email.id}>
              <div 
                className={`p-3 rounded-md flex items-center cursor-pointer hover:bg-gray-50 transition-colors ${
                  selectedEmail?.id === email.id ? 'bg-brand-gray' : ''
                } ${!email.read ? 'font-medium' : ''}`}
                onClick={() => handleEmailClick(email)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center">
                    {!email.read && (
                      <div className="h-2 w-2 bg-brand-blue rounded-full mr-2 animate-pulse-glow"></div>
                    )}
                    <p className="text-sm truncate">
                      {email.from}
                    </p>
                  </div>
                  <p className="text-sm font-medium truncate">{email.subject}</p>
                  <p className="text-xs text-gray-500">{formatTime(email.receivedAt)}</p>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={(e) => handleDeleteEmail(email, e)}
                  className="opacity-70 hover:opacity-100"
                  aria-label="Delete email"
                >
                  <Trash2 className="h-4 w-4 text-gray-500" />
                </Button>
              </div>
              <Separator className="my-1" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default EmailList;
