import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Form } from '../entities/form.entity';
import { Campaign } from '../entities/campaign.entity';
import { HtmlTemplate } from '../entities/html-template.entity';
import { DistributionLink } from '../entities/distribution-link.entity';
import { Visit } from '../entities/visit.entity';
import { Submission } from '../entities/submission.entity';
import { PublicService } from './public.service';
import { PublicController } from './public.controller';
import { PublicPageController } from './page.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Form,
      Campaign,
      HtmlTemplate,
      DistributionLink,
      Visit,
      Submission,
    ]),
  ],
  controllers: [PublicController, PublicPageController],
  providers: [PublicService],
})
export class PublicModule {}
