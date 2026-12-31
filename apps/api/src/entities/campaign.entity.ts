import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Operator } from './operator.entity';
import { HtmlTemplate } from './html-template.entity';
import { CampaignStatus } from './enums';

@Entity('campaigns')
export class Campaign {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ name: 'operator_id', length: 36 })
  operatorId!: string;

  @Column({ name: 'template_id', length: 36, nullable: true })
  templateId!: string | null;

  @Column({ length: 191 })
  name!: string;

  @Column({ name: 'is_favorite', type: 'boolean', default: false })
  isFavorite!: boolean;

  @Column({ type: 'enum', enum: CampaignStatus, default: CampaignStatus.draft })
  status!: CampaignStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => Operator, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'operator_id' })
  operator?: Operator;

  @ManyToOne(() => HtmlTemplate, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'template_id' })
  template?: HtmlTemplate;
}
