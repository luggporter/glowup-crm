import { InputType, Field, ID } from '@nestjs/graphql';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsNotEmpty,
  MaxLength,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CampaignStatus, Channel } from '../entities/enums';

@InputType()
export class CreateTemplateInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  name!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  rawHtml!: string;
}

@InputType()
export class CreateCampaignInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  name!: string;

  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  templateId?: string;
}

@InputType()
export class SetCampaignTemplateInput {
  @Field(() => ID)
  @IsString()
  @IsNotEmpty()
  campaignId!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  name!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  rawHtml!: string;
}

@InputType()
export class UpdateCampaignStatusInput {
  @Field(() => ID)
  @IsString()
  @IsNotEmpty()
  id!: string;

  @Field(() => CampaignStatus)
  @IsEnum(CampaignStatus)
  status!: CampaignStatus;
}

@InputType()
export class FormFieldInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  key!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  label!: string;

  @Field()
  @IsIn(['text', 'email', 'tel', 'textarea'])
  type!: string;

  @Field()
  @IsBoolean()
  required!: boolean;
}

@InputType()
export class CreateCreatorInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  name!: string;
}

@InputType()
export class UpdateCreatorInput {
  @Field(() => ID)
  @IsString()
  @IsNotEmpty()
  id!: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  name!: string;
}

@InputType()
export class CreateCreatorLinkInput {
  @Field(() => ID)
  @IsString()
  @IsNotEmpty()
  campaignId!: string;

  @Field(() => ID)
  @IsString()
  @IsNotEmpty()
  creatorId!: string;

  @Field(() => Channel)
  @IsEnum(Channel)
  channel!: Channel;
}

@InputType()
export class CreateFormInput {
  @Field(() => ID)
  @IsString()
  @IsNotEmpty()
  campaignId!: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  publicSlug?: string;

  @Field(() => [FormFieldInput])
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FormFieldInput)
  fields!: FormFieldInput[];
}
