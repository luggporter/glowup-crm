import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Request } from 'express';
import { AuditLog } from '../entities/audit-log.entity';
import { hashIp } from './hash';

export interface AuditEntry {
  operatorId?: string | null;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  ip?: string | null;
  meta?: Record<string, unknown> | null;
}

export function clientIp(req: Request | undefined): string | null {
  if (!req) return null;
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.ip ?? null;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly logs: Repository<AuditLog>,
  ) {}

  async record(entry: AuditEntry): Promise<void> {
    try {
      await this.logs.save(
        this.logs.create({
          operatorId: entry.operatorId ?? null,
          action: entry.action,
          targetType: entry.targetType ?? null,
          targetId: entry.targetId ?? null,
          ipHash: hashIp(entry.ip),
          meta: entry.meta ?? null,
        }),
      );
    } catch {
      return;
    }
  }

  recent(operatorId: string, limit = 50): Promise<AuditLog[]> {
    return this.logs.find({
      where: { operatorId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }
}
