import { Injectable } from '@nestjs/common';

import {
  ModelRegistrationDto,
  QualificationDocDto,
  QualificationsResponseDto,
} from './dto/qualifications-response.dto';

/** 固定四项证照/备案的稳定标识（客户端关于页与 e2e 共用同一口径） */
export const QUALIFICATION_DOC_KEYS = [
  'business_license',
  'food_business_license',
  'icp_filing',
  'app_filing',
] as const;

/** 判定标准依据：关于页与报告页均展示（验收标准第 4 条） */
export const QUALIFICATION_STANDARD = 'GB/T 46939—2025《中医体质分类与判定》';

/** 演示占位声明：避免 mock 证照被当成真实资质 */
export const QUALIFICATION_DISCLAIMER = '演示数据：证照与备案信息为占位，正式版以真实证照替换';

/**
 * 关于页资质公示的单一数据源（§4.3.3 / §8 / A12）。
 *
 * 所有值为演示占位；真实证照由运营提供后只改这里的常量，客户端无需改动。
 * 公示接口不挂鉴权守卫，未登录可访问。
 */
@Injectable()
export class QualificationsService {
  get(): QualificationsResponseDto {
    return {
      docs: this.docs(),
      modelRegistration: this.modelRegistration(),
      standard: QUALIFICATION_STANDARD,
      disclaimer: QUALIFICATION_DISCLAIMER,
    };
  }

  private docs(): QualificationDocDto[] {
    return [
      {
        key: 'business_license',
        title: '营业执照',
        number: '示例-91330100MA2XXXXXXX',
        image: 'mock://business-license',
        note: '经营范围含食品销售、互联网销售、中医养生保健服务（非医疗）',
      },
      {
        key: 'food_business_license',
        title: '食品经营许可证',
        number: '示例-JY1330100XXXXXXXX',
        image: 'mock://food-business-license',
        note: '含网络经营；仅经营预包装食品及普通食品，不涉及疾病预防治疗',
      },
      {
        key: 'icp_filing',
        title: 'ICP 备案号',
        number: '示例-浙ICP备XXXXXXXX号',
        image: 'mock://icp-filing',
        note: '网站/域名已完成 ICP 备案',
      },
      {
        key: 'app_filing',
        title: 'APP 备案号',
        number: '示例-浙ICP备XXXXXXXX号-XXXXA',
        image: 'mock://app-filing',
        note: '移动互联网应用程序已完成工信部备案（先备案后上架）',
      },
    ];
  }

  private modelRegistration(): ModelRegistrationDto {
    return {
      modelName: '演示大模型（示例）',
      filingNo: '示例-生成式AI服务备案号',
      registrationNo: '示例-网信办生成式AI应用登记号',
      note: '本应用通过 API 调用已备案模型，已按属地网信办要求完成生成式人工智能应用登记',
    };
  }
}
