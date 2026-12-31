import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('audit_logs')
@Index('idx_audit_operator', ['operatorId'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'operator_id', length: 36, nullable: true })
  operatorId!: string | null;

  @Column({ length: 64 })
  action!: string;

  @Column({ name: 'target_type', length: 64, nullable: true })
  targetType!: string | null;

  @Column({ name: 'target_id', length: 64, nullable: true })
  targetId!: string | null;

  @Column({ name: 'ip_hash', length: 64, nullable: true })
  ipHash!: string | null;

  @Column({ type: 'json', nullable: true })
  meta!: Record<string, unknown> | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
