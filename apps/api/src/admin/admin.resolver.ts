import { Resolver, Query, Mutation, Args, ID, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { clientIp } from '../common/audit.service';
import { extractFormFields } from '../common/extract-fields';
import { AdminService } from './admin.service';
import { StatsService } from './stats.service';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { CurrentOperator } from '../auth/current-operator.decorator';
import { AuthenticatedOperator } from '../auth/jwt.strategy';
import {
  HtmlTemplateModel,
  CampaignModel,
  FormModel,
  FormFieldModel,
  CreatorModel,
  DistributionLinkModel,
  SubmissionModel,
  LeadContactModel,
  AuditLogModel,
  CampaignStatsModel,
  CreatorStatModel,
} from './models';
import {
  CreateTemplateInput,
  CreateCampaignInput,
  UpdateCampaignStatusInput,
  CreateFormInput,
  CreateCreatorInput,
  UpdateCreatorInput,
  CreateCreatorLinkInput,
  SetCampaignTemplateInput,
} from './dto';

@Resolver()
@UseGuards(GqlAuthGuard)
export class AdminResolver {
  constructor(
    private readonly admin: AdminService,
    private readonly stats: StatsService,
  ) {}

  @Query(() => [HtmlTemplateModel])
  templates(@CurrentOperator() op: AuthenticatedOperator) {
    return this.admin.listTemplates(op.id);
  }

  @Query(() => [FormFieldModel])
  extractFormFields(@Args('rawHtml') rawHtml: string) {
    return extractFormFields(rawHtml);
  }

  @Query(() => [CampaignModel])
  campaigns(@CurrentOperator() op: AuthenticatedOperator) {
    return this.admin.listCampaigns(op.id);
  }

  @Query(() => CampaignModel)
  campaign(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('id', { type: () => ID }) id: string,
  ) {
    return this.admin.getCampaign(op.id, id);
  }

  @Query(() => FormModel)
  form(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('campaignId', { type: () => ID }) campaignId: string,
  ) {
    return this.admin.getForm(op.id, campaignId);
  }

  @Query(() => [DistributionLinkModel])
  links(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('campaignId', { type: () => ID }) campaignId: string,
  ) {
    return this.admin.listLinks(op.id, campaignId);
  }

  @Query(() => [SubmissionModel])
  submissions(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('campaignId', { type: () => ID }) campaignId: string,
  ) {
    return this.admin.listSubmissions(op.id, campaignId);
  }

  @Query(() => LeadContactModel)
  leadContact(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('submissionId', { type: () => ID }) submissionId: string,
    @Context() ctx: { req: Request },
  ) {
    return this.admin.revealLead(op.id, submissionId, clientIp(ctx.req));
  }

  @Query(() => String)
  exportLeadsCsv(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('campaignId', { type: () => ID }) campaignId: string,
    @Context() ctx: { req: Request },
  ) {
    return this.admin.exportLeadsCsv(op.id, campaignId, clientIp(ctx.req));
  }

  @Query(() => [AuditLogModel])
  auditLogs(@CurrentOperator() op: AuthenticatedOperator) {
    return this.admin.listAuditLogs(op.id);
  }

  @Query(() => CampaignStatsModel)
  campaignStats(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('campaignId', { type: () => ID }) campaignId: string,
  ) {
    return this.stats.campaignStats(op.id, campaignId);
  }

  @Query(() => [CreatorModel])
  creators(@CurrentOperator() op: AuthenticatedOperator) {
    return this.admin.listCreators(op.id);
  }

  @Query(() => [CreatorStatModel])
  creatorStats(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('campaignId', { type: () => ID }) campaignId: string,
  ) {
    return this.stats.creatorStats(op.id, campaignId);
  }

  @Mutation(() => HtmlTemplateModel)
  createTemplate(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('input') input: CreateTemplateInput,
  ) {
    return this.admin.createTemplate(op.id, input.name, input.rawHtml);
  }

  @Mutation(() => CampaignModel)
  createCampaign(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('input') input: CreateCampaignInput,
  ) {
    return this.admin.createCampaign(op.id, input.name, input.templateId);
  }

  @Mutation(() => CampaignModel)
  setCampaignTemplate(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('input') input: SetCampaignTemplateInput,
  ) {
    return this.admin.setCampaignTemplate(
      op.id,
      input.campaignId,
      input.name,
      input.rawHtml,
    );
  }

  @Mutation(() => CampaignModel)
  toggleCampaignFavorite(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('campaignId', { type: () => ID }) campaignId: string,
  ) {
    return this.admin.toggleCampaignFavorite(op.id, campaignId);
  }

  @Mutation(() => CampaignModel)
  updateCampaignStatus(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('input') input: UpdateCampaignStatusInput,
  ) {
    return this.admin.updateCampaignStatus(op.id, input.id, input.status);
  }

  @Mutation(() => FormModel)
  createForm(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('input') input: CreateFormInput,
  ) {
    return this.admin.createForm(
      op.id,
      input.campaignId,
      input.fields,
      input.publicSlug,
    );
  }

  @Mutation(() => [DistributionLinkModel])
  generateLinks(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('campaignId', { type: () => ID }) campaignId: string,
  ) {
    return this.admin.generateLinks(op.id, campaignId);
  }

  @Mutation(() => CreatorModel)
  createCreator(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('input') input: CreateCreatorInput,
  ) {
    return this.admin.createCreator(op.id, input.name);
  }

  @Mutation(() => CreatorModel)
  updateCreator(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('input') input: UpdateCreatorInput,
  ) {
    return this.admin.updateCreator(op.id, input.id, input.name);
  }

  @Mutation(() => Boolean)
  deleteCreator(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('id', { type: () => ID }) id: string,
  ) {
    return this.admin.deleteCreator(op.id, id);
  }

  @Mutation(() => DistributionLinkModel)
  createCreatorLink(
    @CurrentOperator() op: AuthenticatedOperator,
    @Args('input') input: CreateCreatorLinkInput,
  ) {
    return this.admin.createCreatorLink(
      op.id,
      input.campaignId,
      input.creatorId,
      input.channel,
    );
  }
}
