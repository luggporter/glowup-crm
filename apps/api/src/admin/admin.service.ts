import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { HtmlTemplate } from '../entities/html-template.entity';
import { Campaign } from '../entities/campaign.entity';
import { Form, FormField } from '../entities/form.entity';
import { DistributionLink } from '../entities/distribution-link.entity';
import { Creator } from '../entities/creator.entity';
import { Submission } from '../entities/submission.entity';
import { Channel, CampaignStatus } from '../entities/enums';
import { sanitizeHtml } from '../common/sanitize';
import { decryptPii, maskEmail, maskName, maskPhone } from '../common/crypto';
import { AuditService } from '../common/audit.service';
import { randomToken, randomSlug } from '../common/token';
import {
  CreatorModel,
  DistributionLinkModel,
  SubmissionModel,
  LeadContactModel,
  AuditLogModel,
  FormFieldInputShape,
} from './types';

const LINK_CHANNELS: Channel[] = [
  Channel.instagram,
  Channel.x,
  Channel.youtube,
  Channel.threads,
];

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(HtmlTemplate)
    private readonly templates: Repository<HtmlTemplate>,
    @InjectRepository(Campaign)
    private readonly campaigns: Repository<Campaign>,
    @InjectRepository(Form)
    private readonly forms: Repository<Form>,
    @InjectRepository(DistributionLink)
    private readonly links: Repository<DistributionLink>,
    @InjectRepository(Creator)
    private readonly creators: Repository<Creator>,
    @InjectRepository(Submission)
    private readonly submissions: Repository<Submission>,
    private readonly audit: AuditService,
  ) {}

  private get apiOrigin(): string {
    return process.env.API_ORIGIN ?? 'http://localhost:4000';
  }

  async createTemplate(
    operatorId: string,
    name: string,
    rawHtml: string,
  ): Promise<HtmlTemplate> {
    const safeHtml = sanitizeHtml(rawHtml);
    const template = this.templates.create({
      operatorId,
      name,
      rawHtml,
      safeHtml,
    });
    return this.templates.save(template);
  }

  listTemplates(operatorId: string): Promise<HtmlTemplate[]> {
    return this.templates.find({
      where: { operatorId },
      order: { createdAt: 'DESC' },
    });
  }

  async createCampaign(
    operatorId: string,
    name: string,
    templateId?: string,
  ): Promise<Campaign> {
    let resolvedTemplateId: string | null = null;
    if (templateId) {
      const template = await this.templates.findOne({
        where: { id: templateId, operatorId },
      });
      if (!template) throw new NotFoundException('템플릿을 찾을 수 없습니다.');
      resolvedTemplateId = template.id;
    }
    const campaign = this.campaigns.create({
      operatorId,
      templateId: resolvedTemplateId,
      name,
      status: CampaignStatus.draft,
    });
    return this.campaigns.save(campaign);
  }

  listCampaigns(operatorId: string): Promise<Campaign[]> {
    return this.campaigns.find({
      where: { operatorId },
      order: { isFavorite: 'DESC', createdAt: 'DESC' },
    });
  }

  async setCampaignTemplate(
    operatorId: string,
    campaignId: string,
    name: string,
    rawHtml: string,
  ): Promise<Campaign> {
    const campaign = await this.getCampaign(operatorId, campaignId);
    const safeHtml = sanitizeHtml(rawHtml);
    const template = this.templates.create({
      operatorId,
      name,
      rawHtml,
      safeHtml,
    });
    const saved = await this.templates.save(template);
    campaign.templateId = saved.id;
    return this.campaigns.save(campaign);
  }

  async toggleCampaignFavorite(
    operatorId: string,
    campaignId: string,
  ): Promise<Campaign> {
    const campaign = await this.getCampaign(operatorId, campaignId);
    campaign.isFavorite = !campaign.isFavorite;
    return this.campaigns.save(campaign);
  }

  async getCampaign(operatorId: string, id: string): Promise<Campaign> {
    const campaign = await this.campaigns.findOne({
      where: { id, operatorId },
    });
    if (!campaign) throw new NotFoundException('캠페인을 찾을 수 없습니다.');
    return campaign;
  }

  async updateCampaignStatus(
    operatorId: string,
    id: string,
    status: CampaignStatus,
  ): Promise<Campaign> {
    const campaign = await this.getCampaign(operatorId, id);
    campaign.status = status;
    return this.campaigns.save(campaign);
  }

  async createForm(
    operatorId: string,
    campaignId: string,
    fields: FormFieldInputShape[],
    publicSlug?: string,
  ): Promise<Form> {
    await this.getCampaign(operatorId, campaignId);
    const existing = await this.forms.findOne({ where: { campaignId } });
    if (existing) throw new ConflictException('이미 폼이 등록된 캠페인입니다.');
    const slug = publicSlug ?? randomSlug();
    const slugTaken = await this.forms.findOne({
      where: { publicSlug: slug },
    });
    if (slugTaken) throw new ConflictException('이미 사용 중인 슬러그입니다.');
    const form = this.forms.create({
      campaignId,
      publicSlug: slug,
      fields: fields as FormField[],
    });
    return this.forms.save(form);
  }

  async getForm(operatorId: string, campaignId: string): Promise<Form> {
    await this.getCampaign(operatorId, campaignId);
    const form = await this.forms.findOne({ where: { campaignId } });
    if (!form) throw new NotFoundException('폼을 찾을 수 없습니다.');
    return form;
  }

  async createCreator(operatorId: string, name: string): Promise<CreatorModel> {
    name = name.trim();
    if (!name)
      throw new BadRequestException('크리에이터 이름을 입력해 주세요.');
    const creator = this.creators.create({ operatorId, name });
    const saved = await this.creators.save(creator);
    return { id: saved.id, name: saved.name, createdAt: saved.createdAt };
  }

  async updateCreator(
    operatorId: string,
    id: string,
    name: string,
  ): Promise<CreatorModel> {
    const creator = await this.getCreator(operatorId, id);
    creator.name = name.trim();
    if (!creator.name)
      throw new BadRequestException('크리에이터 이름을 입력해 주세요.');
    return this.creators.save(creator);
  }

  async deleteCreator(operatorId: string, id: string): Promise<boolean> {
    await this.getCreator(operatorId, id);
    const result = (await this.creators.query(
      'DELETE FROM creators WHERE id = ? AND operator_id = ? AND NOT EXISTS (SELECT 1 FROM distribution_links WHERE creator_id = ?)',
      [id, operatorId, id],
    )) as { affectedRows: number };
    if (!result.affectedRows)
      throw new ConflictException(
        '캠페인 링크에 연결된 크리에이터는 삭제할 수 없습니다.',
      );
    return true;
  }

  async listCreators(operatorId: string): Promise<CreatorModel[]> {
    const rows = await this.creators.find({
      where: { operatorId },
      order: { createdAt: 'DESC' },
    });
    return rows.map((c) => ({
      id: c.id,
      name: c.name,
      createdAt: c.createdAt,
    }));
  }

  private async getCreator(
    operatorId: string,
    creatorId: string,
  ): Promise<Creator> {
    const creator = await this.creators.findOne({
      where: { id: creatorId, operatorId },
    });
    if (!creator) throw new NotFoundException('크리에이터를 찾을 수 없습니다.');
    return creator;
  }

  async generateLinks(
    operatorId: string,
    campaignId: string,
  ): Promise<DistributionLinkModel[]> {
    await this.getCampaign(operatorId, campaignId);
    const form = await this.forms.findOne({ where: { campaignId } });
    if (!form) throw new BadRequestException('먼저 공개 폼을 생성해야 합니다.');
    const existing = await this.links.find({
      where: { campaignId, creatorId: IsNull() },
    });
    const byChannel = new Map<Channel, DistributionLink>(
      existing.map((l) => [l.channel, l]),
    );
    for (const channel of LINK_CHANNELS) {
      if (byChannel.has(channel)) continue;
      const link = this.links.create({
        campaignId,
        channel,
        creatorId: null,
        token: randomToken(`tok_${channel}`),
      });
      byChannel.set(channel, await this.links.save(link));
    }
    return LINK_CHANNELS.map((channel) =>
      this.toLinkModel(byChannel.get(channel)!, form.publicSlug),
    );
  }

  async createCreatorLink(
    operatorId: string,
    campaignId: string,
    creatorId: string,
    channel: Channel,
  ): Promise<DistributionLinkModel> {
    await this.getCampaign(operatorId, campaignId);
    const creator = await this.getCreator(operatorId, creatorId);
    const form = await this.forms.findOne({ where: { campaignId } });
    if (!form) throw new BadRequestException('먼저 공개 폼을 생성해야 합니다.');
    const existing = await this.links.findOne({
      where: { campaignId, channel, creatorId },
    });
    if (existing) {
      return this.toLinkModel(existing, form.publicSlug, creator.name);
    }
    const link = this.links.create({
      campaignId,
      channel,
      creatorId,
      token: randomToken(`tok_${channel}`),
    });
    const saved = await this.links.save(link);
    return this.toLinkModel(saved, form.publicSlug, creator.name);
  }

  async listLinks(
    operatorId: string,
    campaignId: string,
  ): Promise<DistributionLinkModel[]> {
    await this.getCampaign(operatorId, campaignId);
    const form = await this.forms.findOne({ where: { campaignId } });
    const links = await this.links.find({
      where: { campaignId },
      order: { createdAt: 'ASC' },
    });
    const creatorIds = [
      ...new Set(
        links.map((l) => l.creatorId).filter((id): id is string => !!id),
      ),
    ];
    const nameById = new Map<string, string>();
    if (creatorIds.length > 0) {
      const rows = await this.creators.findBy(
        creatorIds.map((id) => ({ id, operatorId })),
      );
      rows.forEach((c) => nameById.set(c.id, c.name));
    }
    return links.map((l) =>
      this.toLinkModel(
        l,
        form?.publicSlug ?? '',
        l.creatorId ? nameById.get(l.creatorId) : undefined,
      ),
    );
  }

  async listSubmissions(
    operatorId: string,
    campaignId: string,
  ): Promise<SubmissionModel[]> {
    await this.getCampaign(operatorId, campaignId);
    const rows = await this.submissions.find({
      where: { campaignId },
      order: { createdAt: 'DESC' },
    });
    return rows.map((s) => ({
      id: s.id,
      campaignId: s.campaignId,
      channel: s.channel,
      visitorId: s.visitorId,
      email: maskEmail(decryptPii(s.emailEnc)) ?? undefined,
      name: maskName(decryptPii(s.nameEnc)) ?? undefined,
      phone: maskPhone(decryptPii(s.phoneEnc)) ?? undefined,
      createdAt: s.createdAt,
    }));
  }

  async revealLead(
    operatorId: string,
    submissionId: string,
    ip?: string | null,
  ): Promise<LeadContactModel> {
    const submission = await this.submissions.findOne({
      where: { id: submissionId },
    });
    if (!submission) throw new NotFoundException('리드를 찾을 수 없습니다.');
    await this.getCampaign(operatorId, submission.campaignId);
    await this.audit.record({
      operatorId,
      action: 'LEAD_REVEAL',
      targetType: 'submission',
      targetId: submission.id,
      ip,
      meta: { campaignId: submission.campaignId },
    });
    const payloadRaw = decryptPii(submission.payloadEnc);
    return {
      id: submission.id,
      email: decryptPii(submission.emailEnc) ?? undefined,
      name: decryptPii(submission.nameEnc) ?? undefined,
      phone: decryptPii(submission.phoneEnc) ?? undefined,
      payloadJson: payloadRaw ?? '{}',
    };
  }

  private csvCell(value: string | null | undefined): string {
    const v = value ?? '';
    return `"${v.replace(/"/g, '""')}"`;
  }

  async exportLeadsCsv(
    operatorId: string,
    campaignId: string,
    ip?: string | null,
  ): Promise<string> {
    await this.getCampaign(operatorId, campaignId);
    const form = await this.forms.findOne({ where: { campaignId } });
    const fields: FormField[] = form?.fields ?? [
      { key: 'email', label: '이메일', type: 'email', required: false },
      { key: 'name', label: '이름', type: 'text', required: false },
      { key: 'phone', label: '전화', type: 'tel', required: false },
    ];
    const rows = await this.submissions.find({
      where: { campaignId },
      order: { createdAt: 'DESC' },
    });
    const header = [
      '제출일시',
      '채널',
      '방문자ID',
      ...fields.map((f) => f.label),
    ];
    const lines = [header.map((h) => this.csvCell(h)).join(',')];
    for (const s of rows) {
      const payloadRaw = decryptPii(s.payloadEnc);
      let payload: Record<string, unknown> = {};
      if (payloadRaw) {
        try {
          payload = JSON.parse(payloadRaw) as Record<string, unknown>;
        } catch {
          payload = {};
        }
      }
      const cells = [
        s.createdAt.toISOString(),
        s.channel,
        s.visitorId,
        ...fields.map((f) => {
          const v = payload[f.key];
          return v === undefined || v === null ? '' : String(v);
        }),
      ];
      lines.push(cells.map((c) => this.csvCell(c)).join(','));
    }
    await this.audit.record({
      operatorId,
      action: 'LEAD_EXPORT',
      targetType: 'campaign',
      targetId: campaignId,
      ip,
      meta: { count: rows.length },
    });
    return '﻿' + lines.join('\r\n');
  }

  async listAuditLogs(operatorId: string): Promise<AuditLogModel[]> {
    const rows = await this.audit.recent(operatorId);
    return rows.map((r) => ({
      id: r.id,
      action: r.action,
      targetType: r.targetType ?? undefined,
      targetId: r.targetId ?? undefined,
      metaJson: r.meta ? JSON.stringify(r.meta) : undefined,
      createdAt: r.createdAt,
    }));
  }

  private toLinkModel(
    link: DistributionLink,
    slug: string,
    creatorName?: string,
  ): DistributionLinkModel {
    const url = slug ? `${this.apiOrigin}/r/${link.token}` : '';
    return {
      id: link.id,
      campaignId: link.campaignId,
      channel: link.channel,
      token: link.token,
      url,
      creatorId: link.creatorId ?? undefined,
      creatorName,
      createdAt: link.createdAt,
    };
  }
}
