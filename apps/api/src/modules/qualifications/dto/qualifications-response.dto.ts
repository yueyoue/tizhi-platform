import { ApiProperty } from '@nestjs/swagger';

/** 单项证照/备案公示（§4.3.3）：值为演示占位，正式版替换为真实证照 */
export class QualificationDocDto {
  @ApiProperty({ example: 'business_license', description: '证照标识（稳定 key）' })
  key!: string;

  @ApiProperty({ example: '营业执照', description: '证照名称' })
  title!: string;

  @ApiProperty({ example: '示例-91330100MA2XXXXXXX', description: '证照/备案号（演示占位）' })
  number!: string;

  @ApiProperty({
    example: 'mock://business-license',
    description: '证照图占位标识（mock 图，非真实图片地址）',
  })
  image!: string;

  @ApiProperty({
    example: '经营范围含食品销售、中医养生保健服务（非医疗）',
    description: '公示说明',
  })
  note!: string;
}

/** AI 模型登记与公示（§8）：模型名称 / 备案号或上线编号 / 登记信息 */
export class ModelRegistrationDto {
  @ApiProperty({ example: '演示大模型（示例）', description: '所使用模型名称' })
  modelName!: string;

  @ApiProperty({ example: '示例-备案号', description: '模型备案号或上线编号' })
  filingNo!: string;

  @ApiProperty({ example: '示例-网信办生成式AI应用登记号', description: '生成式AI应用登记信息' })
  registrationNo!: string;

  @ApiProperty({
    example: '本应用通过 API 调用已备案模型，已完成属地网信办应用登记',
    description: '登记说明',
  })
  note!: string;
}

/** 关于页资质公示响应：五类资质 + 标准依据 + 演示声明 */
export class QualificationsResponseDto {
  @ApiProperty({
    type: [QualificationDocDto],
    description: '固定四项证照/备案：营业执照、食品经营许可、ICP、APP 备案',
  })
  docs!: QualificationDocDto[];

  @ApiProperty({ type: ModelRegistrationDto, description: '生成式AI模型登记与公示' })
  modelRegistration!: ModelRegistrationDto;

  @ApiProperty({
    example: 'GB/T 46939—2025《中医体质分类与判定》',
    description: '判定标准依据（关于页与报告页均展示）',
  })
  standard!: string;

  @ApiProperty({
    example: '演示数据：证照与备案信息为占位，正式版以真实证照替换',
    description: '演示占位声明',
  })
  disclaimer!: string;
}
