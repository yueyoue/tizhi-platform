import { ApiProperty } from '@nestjs/swagger';
import { ClientTypes } from '@tizhi/shared';

export class CapabilityFlagsDto {
  @ApiProperty({ description: '体质评测' })
  assessment!: boolean;

  @ApiProperty({ description: 'AI 解读文案' })
  aiReport!: boolean;

  @ApiProperty({ description: '内容频道' })
  content!: boolean;

  @ApiProperty({ description: '商城' })
  shop!: boolean;
}

export class CapabilitiesResponseDto {
  @ApiProperty({ enum: ClientTypes, description: 'x-client 端类型' })
  client!: (typeof ClientTypes)[number];

  @ApiProperty({ type: CapabilityFlagsDto })
  capabilities!: CapabilityFlagsDto;
}
