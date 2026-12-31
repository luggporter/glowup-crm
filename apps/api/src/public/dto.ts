import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString } from 'class-validator';

export class VisitBeaconDto {
  @ApiPropertyOptional({
    description: '배포 링크 토큰(?r=). 채널 귀속에 사용.',
  })
  @IsOptional()
  @IsString()
  token?: string;

  @ApiPropertyOptional({ description: '브라우저가 보관하는 방문자 식별자.' })
  @IsOptional()
  @IsString()
  visitorId?: string;
}

export class SubmitDto {
  @ApiPropertyOptional({
    description: '배포 링크 토큰(?r=). 채널 귀속에 사용.',
  })
  @IsOptional()
  @IsString()
  token?: string;

  @ApiPropertyOptional({ description: '브라우저가 보관하는 방문자 식별자.' })
  @IsOptional()
  @IsString()
  visitorId?: string;

  @ApiProperty({
    description: '폼 필드 key→값 매핑. 폼 정의의 required 필드는 필수.',
    type: 'object',
    additionalProperties: { type: 'string' },
  })
  @IsObject()
  data!: Record<string, string>;
}
