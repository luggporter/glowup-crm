import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HtmlTemplate } from '../entities/html-template.entity';
import { Campaign } from '../entities/campaign.entity';
import { Form } from '../entities/form.entity';
import { DistributionLink } from '../entities/distribution-link.entity';
import { Creator } from '../entities/creator.entity';
import { Submission } from '../entities/submission.entity';
import { Visit } from '../entities/visit.entity';
import { AdminService } from './admin.service';
import { StatsService } from './stats.service';
import { AdminResolver } from './admin.resolver';
import { AuditModule } from '../common/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      HtmlTemplate,
      Campaign,
      Form,
      DistributionLink,
      Creator,
      Submission,
      Visit,
    ]),
    AuditModule,
  ],
  providers: [AdminService, StatsService, AdminResolver],
})
export class AdminModule {}
