
export interface Email {
  id: string;
  from: string;
  subject: string;
  body: string;
  receivedAt: Date;
  read: boolean;
}

export interface TempEmailAccount {
  emailAddress: string;
  expiresAt: Date;
  messages: Email[];
}
