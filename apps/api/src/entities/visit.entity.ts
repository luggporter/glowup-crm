import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { Channel } from './enums';

@Entity('visits')
@Index('idx_visit_campaign', ['campaignId'])
export class Visit {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'campaign_id', length: 36 })
  campaignId!: string;

  @Column({ name: 'link_id', length: 36, nullable: true })
  linkId!: string | null;

  @Column({ type: 'enum', enum: Channel })
  channel!: Channel;

  @Index()
  @Column({ name: 'visitor_id', length: 191 })
  visitorId!: string;

  @Column({ name: 'ip_hash', length: 64, nullable: true })
  ipHash!: string | null;

  @Column({ name: 'user_agent', length: 512, nullable: true })
  userAgent!: string | null;

  @Column({ name: 'is_bot', type: 'boolean', default: false })
  isBot!: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
