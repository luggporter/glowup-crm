import {
  ObjectType,
  Field,
  ID,
  Int,
  Float,
  registerEnumType,
} from '@nestjs/graphql';
import { Channel, CampaignStatus } from '../entities/enums';

registerEnumType(Channel, { name: 'Channel' });
registerEnumType(CampaignStatus, { name: 'CampaignStatus' });

@ObjectType('Operator')
export class OperatorModel {
  @Field(() => ID)
  id!: string;

  @Field()
  email!: string;

  @Field({ nullable: true })
  createdAt?: Date;
}

@ObjectType('HtmlTemplate')
export class HtmlTemplateModel {
  @Field(() => ID)
  id!: string;

  @Field()
  name!: string;

  @Field()
  rawHtml!: string;

  @Field()
  safeHtml!: string;

  @Field()
  createdAt!: Date;
}

@ObjectType('Campaign')
export class CampaignModel {
  @Field(() => ID)
  id!: string;

  @Field()
  name!: string;

  @Field(() => CampaignStatus)
  status!: CampaignStatus;

  @Field(() => ID, { nullable: true })
  templateId?: string | null;

  @Field()
  isFavorite!: boolean;

  @Field()
  createdAt!: Date;
}

@ObjectType('FormField')
export class FormFieldModel {
  @Field()
  key!: string;

  @Field()
  label!: string;

  @Field()
  type!: string;

  @Field()
  required!: boolean;
}

@ObjectType('Form')
export class FormModel {
  @Field(() => ID)
  id!: string;

  @Field(() => ID)
  campaignId!: string;

  @Field()
  publicSlug!: string;

  @Field(() => [FormFieldModel])
  fields!: FormFieldModel[];

  @Field()
  createdAt!: Date;
}

@ObjectType('Creator')
export class CreatorModel {
  @Field(() => ID)
  id!: string;

  @Field()
  name!: string;

  @Field()
  createdAt!: Date;
}

@ObjectType('DistributionLink')
export class DistributionLinkModel {
  @Field(() => ID)
  id!: string;

  @Field(() => ID)
  campaignId!: string;

  @Field(() => Channel)
  channel!: Channel;

  @Field()
  token!: string;

  @Field()
  url!: string;

  @Field(() => ID, { nullable: true })
  creatorId?: string;

  @Field({ nullable: true })
  creatorName?: string;

  @Field()
  createdAt!: Date;
}

@ObjectType('Submission')
export class SubmissionModel {
  @Field(() => ID)
  id!: string;

  @Field(() => ID)
  campaignId!: string;

  @Field(() => Channel)
  channel!: Channel;

  @Field()
  visitorId!: string;

  @Field({ nullable: true })
  email?: string;

  @Field({ nullable: true })
  name?: string;

  @Field({ nullable: true })
  phone?: string;

  @Field()
  createdAt!: Date;
}

@ObjectType('LeadContact')
export class LeadContactModel {
  @Field(() => ID)
  id!: string;

  @Field({ nullable: true })
  email?: string;

  @Field({ nullable: true })
  name?: string;

  @Field({ nullable: true })
  phone?: string;

  @Field()
  payloadJson!: string;
}

@ObjectType('AuditLog')
export class AuditLogModel {
  @Field(() => ID)
  id!: string;

  @Field()
  action!: string;

  @Field({ nullable: true })
  targetType?: string;

  @Field({ nullable: true })
  targetId?: string;

  @Field({ nullable: true })
  metaJson?: string;

  @Field()
  createdAt!: Date;
}

@ObjectType('ChannelStat')
export class ChannelStatModel {
  @Field(() => Channel)
  channel!: Channel;

  @Field(() => Int)
  visits!: number;

  @Field(() => Int)
  visitors!: number;

  @Field(() => Int)
  submissions!: number;

  @Field(() => Float)
  conversionRate!: number;
}

@ObjectType('CampaignStats')
export class CampaignStatsModel {
  @Field(() => ID)
  campaignId!: string;

  @Field(() => Int)
  visits!: number;

  @Field(() => Int)
  visitors!: number;

  @Field(() => Int)
  submissions!: number;

  @Field(() => Float)
  conversionRate!: number;

  @Field(() => [ChannelStatModel])
  byChannel!: ChannelStatModel[];
}

@ObjectType('CreatorStat')
export class CreatorStatModel {
  @Field(() => ID, { nullable: true })
  creatorId?: string;

  @Field()
  creatorName!: string;

  @Field(() => Int)
  visits!: number;

  @Field(() => Int)
  visitors!: number;

  @Field(() => Int)
  submissions!: number;

  @Field(() => Float)
  conversionRate!: number;
}
