
import { Email, TempEmailAccount } from "@/types/email";
import { toast } from "sonner";

// Generate a random email address
export const generateRandomEmail = (): string => {
  const randomString = Math.random().toString(36).substring(2, 12);
  return `${randomString}@temp-mail.org`;
};

// Create a new temporary email account
export const createTempEmailAccount = (): TempEmailAccount => {
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + 10); // Expires in 10 minutes
  
  return {
    emailAddress: generateRandomEmail(),
    expiresAt,
    messages: []
  };
};

// Extend email lifetime
export const extendEmailLifetime = (account: TempEmailAccount): TempEmailAccount => {
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + 10); // Add 10 more minutes
  
  toast.success("Email lifetime extended by 10 minutes");
  
  return {
    ...account,
    expiresAt
  };
};

// Copy email address to clipboard
export const copyEmailToClipboard = (emailAddress: string): void => {
  navigator.clipboard.writeText(emailAddress)
    .then(() => {
      toast.success("Email address copied to clipboard");
    })
    .catch(() => {
      toast.error("Failed to copy email address");
    });
};

// Simulate receiving an email (for demo purposes)
export const simulateReceiveEmail = (account: TempEmailAccount): TempEmailAccount => {
  const senders = [
    "newsletter@company.com",
    "support@service.org",
    "noreply@socialnetwork.com",
    "info@store.com",
    "alerts@bank.com"
  ];
  
  const subjects = [
    "Welcome to our service!",
    "Your account has been created",
    "Verify your email address",
    "Your order confirmation",
    "Security alert: new login"
  ];
  
  const bodies = [
    "Thank you for signing up for our service. We're excited to have you on board!",
    "Your account has been successfully created. You can now access all features.",
    "Please verify your email address by clicking the link below to complete registration.",
    "We've received your order and it's being processed. Here are your order details...",
    "We noticed a new login to your account. If this wasn't you, please secure your account immediately."
  ];
  
  const randomIndex = Math.floor(Math.random() * senders.length);
  
  const newEmail: Email = {
    id: Math.random().toString(36).substring(2, 15),
    from: senders[randomIndex],
    subject: subjects[randomIndex],
    body: bodies[randomIndex],
    receivedAt: new Date(),
    read: false
  };
  
  toast.info(`New email from ${newEmail.from}`);
  
  return {
    ...account,
    messages: [newEmail, ...account.messages]
  };
};

// Mark an email as read
export const markEmailAsRead = (account: TempEmailAccount, emailId: string): TempEmailAccount => {
  return {
    ...account,
    messages: account.messages.map(email => 
      email.id === emailId ? { ...email, read: true } : email
    )
  };
};

// Delete an email
export const deleteEmail = (account: TempEmailAccount, emailId: string): TempEmailAccount => {
  toast.info("Email deleted");
  
  return {
    ...account,
    messages: account.messages.filter(email => email.id !== emailId)
  };
};
