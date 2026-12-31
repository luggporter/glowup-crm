import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { PublicService } from './public.service';
import { SubmitDto, VisitBeaconDto } from './dto';

function clientIp(req: Request): string | undefined {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length) return fwd.split(',')[0].trim();
  return req.ip ?? req.socket?.remoteAddress ?? undefined;
}

@ApiTags('public')
@Controller('public')
export class PublicController {
  constructor(private readonly svc: PublicService) {}

  @Get('forms/:slug')
  @ApiOperation({ summary: '공개 폼 정의 조회(캠페인명 + 필드 목록)' })
  getForm(@Param('slug') slug: string) {
    return this.svc.getFormDefinition(slug);
  }

  @Post('forms/:slug/visit')
  @ApiOperation({ summary: '방문 비콘 기록(토큰→채널 귀속)' })
  visit(
    @Param('slug') slug: string,
    @Body() body: VisitBeaconDto,
    @Req() req: Request,
  ) {
    return this.svc.recordVisit(slug, {
      token: body.token,
      visitorId: body.visitorId,
      ip: clientIp(req),
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('forms/:slug/submit')
  @ApiOperation({ summary: '리드 제출(채널 귀속 + CRM 저장)' })
  submit(
    @Param('slug') slug: string,
    @Body() body: SubmitDto,
    @Req() req: Request,
  ) {
    return this.svc.recordSubmission(slug, {
      token: body.token,
      visitorId: body.visitorId,
      data: body.data,
      ip: clientIp(req),
    });
  }
}
