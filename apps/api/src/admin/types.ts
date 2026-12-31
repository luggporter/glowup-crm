import { Channel } from '../entities/enums';

export interface FormFieldInputShape {
  key: string;
  label: string;
  type: string;
  required: boolean;
}

export interface CreatorModel {
  id: string;
  name: string;
  createdAt: Date;
}

export interface DistributionLinkModel {
  id: string;
  campaignId: string;
  channel: Channel;
  token: string;
  url: string;
  creatorId?: string;
  creatorName?: string;
  createdAt: Date;
}

export interface CreatorStatModel {
  creatorId?: string;
  creatorName: string;
  visits: number;
  visitors: number;
  submissions: number;
  conversionRate: number;
}

export interface SubmissionModel {
  id: string;
  campaignId: string;
  channel: Channel;
  visitorId: string;
  email?: string;
  name?: string;
  phone?: string;
  createdAt: Date;
}

export interface LeadContactModel {
  id: string;
  email?: string;
  name?: string;
  phone?: string;
  payloadJson: string;
}

export interface AuditLogModel {
  id: string;
  action: string;
  targetType?: string;
  targetId?: string;
  metaJson?: string;
  createdAt: Date;
}
