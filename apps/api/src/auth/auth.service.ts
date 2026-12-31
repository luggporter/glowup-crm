import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Operator } from '../entities/operator.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Operator)
    private readonly operators: Repository<Operator>,
    private readonly jwt: JwtService,
  ) {}

  async register(email: string, password: string): Promise<Operator> {
    const existing = await this.operators.findOne({ where: { email } });
    if (existing) throw new ConflictException('이미 등록된 이메일입니다.');
    const passwordHash = await bcrypt.hash(password, 10);
    const op = this.operators.create({ email, passwordHash });
    return this.operators.save(op);
  }

  async validateOperator(email: string, password: string): Promise<Operator> {
    const op = await this.operators.findOne({ where: { email } });
    if (!op)
      throw new UnauthorizedException(
        '이메일 또는 비밀번호가 올바르지 않습니다.',
      );
    const ok = await bcrypt.compare(password, op.passwordHash);
    if (!ok)
      throw new UnauthorizedException(
        '이메일 또는 비밀번호가 올바르지 않습니다.',
      );
    return op;
  }

  async findById(id: string): Promise<Operator> {
    const op = await this.operators.findOne({ where: { id } });
    if (!op) throw new UnauthorizedException('운영자를 찾을 수 없습니다.');
    return op;
  }

  sign(op: Operator): string {
    return this.jwt.sign({ sub: op.id, email: op.email });
  }
}
