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

@Entity('html_templates')
export class HtmlTemplate {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ name: 'operator_id', length: 36 })
  operatorId!: string;

  @Column({ length: 191 })
  name!: string;

  @Column({ name: 'raw_html', type: 'longtext' })
  rawHtml!: string;

  @Column({ name: 'safe_html', type: 'longtext' })
  safeHtml!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => Operator, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'operator_id' })
  operator?: Operator;
}
