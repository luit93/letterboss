export interface Letter {
  id?: string;
  recipientName: string;
  recipientDepartment: string;
  recipientBodyType: string; // Department, Minister's Office, District Administration, etc.
  recipientAddress: string;
  governmentLevel: 'State' | 'Central' | 'Municipal';
  state: string;
  district: string;
  cityTown: string;
  subject: string;
  issueCategory: string;
  issueDescription: string;
  actionRequested: string;
  dateSent: Date | string;
  expectedResponseDate?: Date | string | null;
  expectedActionDate?: Date | string | null;
  expectedResolutionDate?: Date | string | null;
  status: 'Open' | 'Awaiting Response' | 'In Progress' | 'Resolved' | 'Closed';
  caseResolved: boolean;
  resolutionDate?: Date | string | null;
  tags: string[];
  referenceNumbers: string[]; // outward no., docket no., speed post tracking
  attachments: Attachment[];
  createdAt?: Date | string;
  updatedAt?: Date | string;
  userId?: string;
}

export interface Attachment {
  storagePath: string;
  fileName: string;
  fileType: string;
  size: number;
  downloadURL?: string;
}

export interface Response {
  id?: string;
  dateReceived: Date | string;
  channel: 'Email' | 'Post' | 'In-person' | 'Phone' | 'Other';
  summary: string;
  attachments: Attachment[];
  updatesToStatus?: string;
  createdAt?: Date | string;
}

export interface NotificationSettings {
  emailAddresses: string[];
  enabled: boolean;
}

export type LetterFilter = {
  state?: string;
  recipientDepartment?: string;
  issueCategory?: string;
  status?: string;
  dateFrom?: Date;
  dateTo?: Date;
  searchText?: string;
};

