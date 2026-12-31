import { Controller, Get, Param, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Response } from 'express';
import { randomBytes } from 'crypto';
import { PublicService } from './public.service';
import { buildCsp, buildFormPage } from './render';

@ApiExcludeController()
@Controller()
export class PublicPageController {
  constructor(private readonly svc: PublicService) {}

  @Get('f/:slug')
  async page(@Param('slug') slug: string, @Res() res: Response): Promise<void> {
    const data = await this.svc.getRenderData(slug);
    const nonce = randomBytes(16).toString('base64');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', buildCsp(nonce));
    res.send(buildFormPage(data, nonce));
  }

  @Get('r/:token')
  async redirect(
    @Param('token') token: string,
    @Res() res: Response,
  ): Promise<void> {
    const slug = await this.svc.resolveRedirect(token);
    res.redirect(
      302,
      `/f/${encodeURIComponent(slug)}?r=${encodeURIComponent(token)}`,
    );
  }
}
