
import React from "react";
import { Email } from "@/types/email";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

interface EmailContentProps {
  email: Email | null;
}

const EmailContent: React.FC<EmailContentProps> = ({ email }) => {
  if (!email) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 flex-1 flex items-center justify-center text-gray-500">
        <p>Select an email to view its content</p>
      </div>
    );
  }

  const formatDate = (date: Date) => {
    return date.toLocaleString();
  };

  return (
    <Card className="flex-1">
      <CardHeader>
        <div className="space-y-2">
          <h3 className="text-xl font-semibold">{email.subject}</h3>
          <div className="text-sm text-gray-500">
            <p><span className="font-medium">From:</span> {email.from}</p>
            <p><span className="font-medium">Received:</span> {formatDate(email.receivedAt)}</p>
          </div>
        </div>
      </CardHeader>
      <Separator />
      <CardContent className="pt-4">
        <div className="prose prose-sm max-w-none">
          <p>{email.body}</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default EmailContent;
