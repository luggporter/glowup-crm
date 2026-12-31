import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Campaign } from '../entities/campaign.entity';
import { Visit } from '../entities/visit.entity';
import { Submission } from '../entities/submission.entity';
import { Creator } from '../entities/creator.entity';
import { Channel } from '../entities/enums';
import { CampaignStatsModel, ChannelStatModel } from './models';
import { CreatorStatModel } from './types';

const UNATTRIBUTED = '공식·직접 유입';

@Injectable()
export class StatsService {
  constructor(
    @InjectRepository(Campaign)
    private readonly campaigns: Repository<Campaign>,
    @InjectRepository(Visit)
    private readonly visits: Repository<Visit>,
    @InjectRepository(Submission)
    private readonly submissions: Repository<Submission>,
    @InjectRepository(Creator)
    private readonly creators: Repository<Creator>,
  ) {}

  async campaignStats(
    operatorId: string,
    campaignId: string,
  ): Promise<CampaignStatsModel> {
    const campaign = await this.campaigns.findOne({
      where: { id: campaignId, operatorId },
    });
    if (!campaign) throw new NotFoundException('캠페인을 찾을 수 없습니다.');

    const visitAgg = await this.visits
      .createQueryBuilder('v')
      .select('v.channel', 'channel')
      .addSelect('COUNT(*)', 'visits')
      .addSelect('COUNT(DISTINCT v.visitorId)', 'visitors')
      .where('v.campaignId = :campaignId', { campaignId })
      .andWhere('v.isBot = :notBot', { notBot: false })
      .groupBy('v.channel')
      .getRawMany<{ channel: Channel; visits: string; visitors: string }>();

    const subAgg = await this.submissions
      .createQueryBuilder('s')
      .select('s.channel', 'channel')
      .addSelect('COUNT(*)', 'submissions')
      .where('s.campaignId = :campaignId', { campaignId })
      .groupBy('s.channel')
      .getRawMany<{ channel: Channel; submissions: string }>();

    const visitMap = new Map(
      visitAgg.map((r) => [
        r.channel,
        { visits: Number(r.visits), visitors: Number(r.visitors) },
      ]),
    );
    const subMap = new Map(
      subAgg.map((r) => [r.channel, Number(r.submissions)]),
    );

    const channels = new Set<Channel>([...visitMap.keys(), ...subMap.keys()]);
    const byChannel: ChannelStatModel[] = [];
    let totalVisits = 0;
    let totalSubmissions = 0;

    for (const channel of channels) {
      const v = visitMap.get(channel) ?? { visits: 0, visitors: 0 };
      const subs = subMap.get(channel) ?? 0;
      totalVisits += v.visits;
      totalSubmissions += subs;
      byChannel.push({
        channel,
        visits: v.visits,
        visitors: v.visitors,
        submissions: subs,
        conversionRate: v.visitors > 0 ? subs / v.visitors : 0,
      });
    }

    const distinct = await this.visits
      .createQueryBuilder('v')
      .select('COUNT(DISTINCT v.visitorId)', 'c')
      .where('v.campaignId = :campaignId', { campaignId })
      .andWhere('v.isBot = :notBot', { notBot: false })
      .getRawOne<{ c: string }>();
    const totalVisitors = Number(distinct?.c ?? 0);

    byChannel.sort((a, b) => b.submissions - a.submissions);

    return {
      campaignId,
      visits: totalVisits,
      visitors: totalVisitors,
      submissions: totalSubmissions,
      conversionRate: totalVisitors > 0 ? totalSubmissions / totalVisitors : 0,
      byChannel,
    };
  }

  async creatorStats(
    operatorId: string,
    campaignId: string,
  ): Promise<CreatorStatModel[]> {
    const campaign = await this.campaigns.findOne({
      where: { id: campaignId, operatorId },
    });
    if (!campaign) throw new NotFoundException('캠페인을 찾을 수 없습니다.');

    const visitAgg = await this.visits
      .createQueryBuilder('v')
      .leftJoin('distribution_links', 'dl', 'dl.id = v.linkId')
      .select('dl.creator_id', 'creatorId')
      .addSelect('COUNT(*)', 'visits')
      .addSelect('COUNT(DISTINCT v.visitorId)', 'visitors')
      .where('v.campaignId = :campaignId', { campaignId })
      .andWhere('v.isBot = :notBot', { notBot: false })
      .groupBy('dl.creator_id')
      .getRawMany<{
        creatorId: string | null;
        visits: string;
        visitors: string;
      }>();

    const subAgg = await this.submissions
      .createQueryBuilder('s')
      .leftJoin('distribution_links', 'dl', 'dl.id = s.linkId')
      .select('dl.creator_id', 'creatorId')
      .addSelect('COUNT(*)', 'submissions')
      .where('s.campaignId = :campaignId', { campaignId })
      .groupBy('dl.creator_id')
      .getRawMany<{ creatorId: string | null; submissions: string }>();

    const visitMap = new Map(
      visitAgg.map((r) => [
        r.creatorId,
        { visits: Number(r.visits), visitors: Number(r.visitors) },
      ]),
    );
    const subMap = new Map(
      subAgg.map((r) => [r.creatorId, Number(r.submissions)]),
    );

    const creatorRows = await this.creators.find({ where: { operatorId } });
    const nameById = new Map(creatorRows.map((c) => [c.id, c.name]));

    const ids = new Set<string | null>([...visitMap.keys(), ...subMap.keys()]);
    const stats: CreatorStatModel[] = [];
    for (const id of ids) {
      const v = visitMap.get(id) ?? { visits: 0, visitors: 0 };
      const subs = subMap.get(id) ?? 0;
      stats.push({
        creatorId: id ?? undefined,
        creatorName: id
          ? (nameById.get(id) ?? '삭제된 크리에이터')
          : UNATTRIBUTED,
        visits: v.visits,
        visitors: v.visitors,
        submissions: subs,
        conversionRate: v.visitors > 0 ? subs / v.visitors : 0,
      });
    }
    stats.sort((a, b) => b.submissions - a.submissions);
    return stats;
  }
}
