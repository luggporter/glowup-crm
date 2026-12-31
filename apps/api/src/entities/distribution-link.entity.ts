import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { Campaign } from './campaign.entity';
import { Creator } from './creator.entity';
import { Channel } from './enums';

@Entity('distribution_links')
@Unique('uq_campaign_channel_creator', ['campaignId', 'channel', 'creatorId'])
export class DistributionLink {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ name: 'campaign_id', length: 36 })
  campaignId!: string;

  @Index('idx_link_creator')
  @Column({ name: 'creator_id', length: 36, nullable: true })
  creatorId!: string | null;

  @Column({ type: 'enum', enum: Channel })
  channel!: Channel;

  @Column({ length: 191, unique: true })
  token!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => Campaign, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'campaign_id' })
  campaign?: Campaign;

  @ManyToOne(() => Creator, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'creator_id' })
  creator?: Creator | null;
}
