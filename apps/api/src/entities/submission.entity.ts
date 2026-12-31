import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { Channel } from './enums';

@Entity('submissions')
@Index('idx_sub_campaign', ['campaignId'])
export class Submission {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'campaign_id', length: 36 })
  campaignId!: string;

  @Column({ name: 'link_id', length: 36, nullable: true })
  linkId!: string | null;

  @Column({ type: 'enum', enum: Channel })
  channel!: Channel;

  @Column({ name: 'visitor_id', length: 191 })
  visitorId!: string;

  @Column({ name: 'payload_enc', type: 'text' })
  payloadEnc!: string;

  @Column({ name: 'email_enc', type: 'text', nullable: true })
  emailEnc!: string | null;

  @Column({ name: 'name_enc', type: 'text', nullable: true })
  nameEnc!: string | null;

  @Column({ name: 'phone_enc', type: 'text', nullable: true })
  phoneEnc!: string | null;

  @Index('idx_sub_email_hash')
  @Column({ name: 'email_hash', type: 'char', length: 64, nullable: true })
  emailHash!: string | null;

  @Column({ name: 'phone_hash', type: 'char', length: 64, nullable: true })
  phoneHash!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
