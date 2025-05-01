
import React from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TempEmailAccount } from "@/types/email";
import { simulateReceiveEmail } from "@/services/emailService";

interface TestButtonsProps {
  account: TempEmailAccount;
  onAccountUpdate: (updatedAccount: TempEmailAccount) => void;
}

const TestButtons: React.FC<TestButtonsProps> = ({ account, onAccountUpdate }) => {
  const handleSimulateEmail = () => {
    onAccountUpdate(simulateReceiveEmail(account));
  };

  return (
    <div className="mb-6">
      <Button 
        variant="outline" 
        className="flex items-center"
        onClick={handleSimulateEmail}
      >
        <Send className="h-4 w-4 mr-2" />
        <span>Simulate Receiving Email</span>
      </Button>
      <p className="text-xs text-gray-500 mt-2">
        For demo purposes: Click to simulate receiving a new email
      </p>
    </div>
  );
};

export default TestButtons;
