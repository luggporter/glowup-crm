import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Form, FormField } from '../entities/form.entity';
import { Campaign } from '../entities/campaign.entity';
import { HtmlTemplate } from '../entities/html-template.entity';
import { DistributionLink } from '../entities/distribution-link.entity';
import { Visit } from '../entities/visit.entity';
import { Submission } from '../entities/submission.entity';
import { Channel, CampaignStatus } from '../entities/enums';
import { hashIp } from '../common/hash';
import {
  encryptPii,
  piiHash,
  normalizeEmail,
  normalizePhone,
} from '../common/crypto';
import { randomToken } from '../common/token';
import { isBotUserAgent } from '../common/bot';

export interface FormDefinition {
  slug: string;
  campaignName: string;
  fields: FormField[];
}

export interface RenderData {
  slug: string;
  campaignName: string;
  safeHtml: string;
  fields: FormField[];
}

export interface Attribution {
  channel: Channel;
  linkId: string | null;
}

@Injectable()
export class PublicService {
  constructor(
    @InjectRepository(Form)
    private readonly forms: Repository<Form>,
    @InjectRepository(Campaign)
    private readonly campaigns: Repository<Campaign>,
    @InjectRepository(HtmlTemplate)
    private readonly templates: Repository<HtmlTemplate>,
    @InjectRepository(DistributionLink)
    private readonly links: Repository<DistributionLink>,
    @InjectRepository(Visit)
    private readonly visits: Repository<Visit>,
    @InjectRepository(Submission)
    private readonly submissions: Repository<Submission>,
  ) {}

  private async loadLive(
    slug: string,
  ): Promise<{ form: Form; campaign: Campaign }> {
    const form = await this.forms.findOne({ where: { publicSlug: slug } });
    if (!form) throw new NotFoundException('폼을 찾을 수 없습니다.');
    const campaign = await this.campaigns.findOne({
      where: { id: form.campaignId },
    });
    if (!campaign || campaign.status !== CampaignStatus.live) {
      throw new NotFoundException('폼을 찾을 수 없습니다.');
    }
    return { form, campaign };
  }

  async getFormDefinition(slug: string): Promise<FormDefinition> {
    const { form, campaign } = await this.loadLive(slug);
    return {
      slug: form.publicSlug,
      campaignName: campaign.name,
      fields: form.fields,
    };
  }

  async getRenderData(slug: string): Promise<RenderData> {
    const { form, campaign } = await this.loadLive(slug);
    const template = await this.templates.findOne({
      where: { id: campaign.templateId },
    });
    return {
      slug: form.publicSlug,
      campaignName: campaign.name,
      safeHtml: template?.safeHtml ?? '',
      fields: form.fields,
    };
  }

  async resolveRedirect(token: string): Promise<string> {
    const link = await this.links.findOne({ where: { token } });
    if (!link) throw new NotFoundException('링크를 찾을 수 없습니다.');
    const form = await this.forms.findOne({
      where: { campaignId: link.campaignId },
    });
    if (!form) throw new NotFoundException('링크를 찾을 수 없습니다.');
    await this.loadLive(form.publicSlug);
    return form.publicSlug;
  }

  async recordVisit(
    slug: string,
    input: {
      token?: string;
      visitorId?: string;
      ip?: string;
      userAgent?: string;
    },
  ): Promise<{ visitorId: string; channel: Channel }> {
    const { campaign } = await this.loadLive(slug);
    const visitorId = input.visitorId?.trim() || randomToken('vid', 8);
    const { channel, linkId } = await this.resolveAttribution(
      campaign.id,
      input.token,
      visitorId,
    );
    const visit = this.visits.create({
      campaignId: campaign.id,
      linkId,
      channel,
      visitorId,
      ipHash: hashIp(input.ip),
      userAgent: input.userAgent?.slice(0, 512) ?? null,
      isBot: isBotUserAgent(input.userAgent),
    });
    await this.visits.save(visit);
    return { visitorId, channel };
  }

  async recordSubmission(
    slug: string,
    input: {
      token?: string;
      visitorId?: string;
      data: Record<string, string>;
      ip?: string;
    },
  ): Promise<{ submissionId: string; channel: Channel }> {
    const { form, campaign } = await this.loadLive(slug);
    this.assertRequired(form.fields, input.data);
    const visitorId = input.visitorId?.trim() || randomToken('vid', 8);
    const { channel, linkId } = await this.resolveAttribution(
      campaign.id,
      input.token,
      visitorId,
    );
    const email = this.pick(form.fields, input.data, (f) => f.type === 'email');
    const name = this.pick(form.fields, input.data, (f) => f.key === 'name');
    const phone = this.pick(form.fields, input.data, (f) => f.type === 'tel');
    const submission = this.submissions.create({
      campaignId: campaign.id,
      linkId,
      channel,
      visitorId,
      payloadEnc: encryptPii(JSON.stringify(input.data)) ?? encryptPii('{}')!,
      emailEnc: encryptPii(email),
      nameEnc: encryptPii(name),
      phoneEnc: encryptPii(phone),
      emailHash: piiHash(normalizeEmail(email)),
      phoneHash: piiHash(normalizePhone(phone)),
    });
    const saved = await this.submissions.save(submission);
    return { submissionId: saved.id, channel };
  }

  private async resolveAttribution(
    campaignId: string,
    token: string | undefined,
    visitorId: string,
  ): Promise<Attribution> {
    if (token) {
      const link = await this.links.findOne({ where: { campaignId, token } });
      if (link) return { channel: link.channel, linkId: link.id };
    }
    const last = await this.visits.findOne({
      where: { campaignId, visitorId },
      order: { createdAt: 'DESC' },
    });
    if (last) return { channel: last.channel, linkId: last.linkId };
    return { channel: Channel.direct, linkId: null };
  }

  private assertRequired(
    fields: FormField[],
    data: Record<string, string>,
  ): void {
    const missing = fields
      .filter((f) => f.required)
      .filter((f) => !data?.[f.key] || String(data[f.key]).trim() === '')
      .map((f) => f.label || f.key);
    if (missing.length) {
      throw new BadRequestException(`필수 항목 누락: ${missing.join(', ')}`);
    }
  }

  private pick(
    fields: FormField[],
    data: Record<string, string>,
    match: (f: FormField) => boolean,
  ): string | null {
    const field = fields.find(match);
    if (!field) return null;
    const value = data?.[field.key];
    return value && String(value).trim() !== '' ? String(value).trim() : null;
  }
}
