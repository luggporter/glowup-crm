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

@Entity('creators')
export class Creator {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('idx_creator_operator')
  @Column({ name: 'operator_id', length: 36 })
  operatorId!: string;

  @Column({ length: 191 })
  name!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => Operator, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'operator_id' })
  operator?: Operator;
}
