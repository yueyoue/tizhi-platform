import { describe, expect, it } from 'vitest';

import {
  COMPLIANCE_RULES,
  COMPLIANCE_RULESET_VERSION,
  COMPLIANCE_SCENES,
  COMPLIANCE_SCENE_LABELS,
  complianceRulesForScene,
  complianceRulesetFingerprint,
  scanComplianceText,
  type ComplianceScene,
} from './compliance';

function check(scene: ComplianceScene, text: string) {
  return scanComplianceText(text, scene);
}

function ruleIds(scene: ComplianceScene, text: string): string[] {
  return scanComplianceText(text, scene).hits.map((hit) => hit.ruleId);
}

describe('合规规则目录（T2.8）', () => {
  it('规则 ID 稳定为 C1–C9，且每条规则都有适用场景', () => {
    expect(COMPLIANCE_RULES.map((rule) => rule.id)).toEqual([
      'C1',
      'C2',
      'C3',
      'C4',
      'C5',
      'C6',
      'C7',
      'C8',
      'C9',
    ]);
    for (const rule of COMPLIANCE_RULES) {
      expect(rule.scenes.length).toBeGreaterThan(0);
      expect(rule.severity).toBe('block');
      for (const scene of rule.scenes) {
        expect(COMPLIANCE_SCENES).toContain(scene);
      }
    }
  });

  it('10 个场景都有中文名，且都能查到适用规则', () => {
    expect(Object.keys(COMPLIANCE_SCENE_LABELS).sort()).toEqual([...COMPLIANCE_SCENES].sort());
    for (const scene of COMPLIANCE_SCENES) {
      expect(complianceRulesForScene(scene).length).toBeGreaterThan(0);
    }
  });

  it('剂量规则只覆盖建议/报告/AI；体质规则只覆盖商品与客服侧', () => {
    const dosage = COMPLIANCE_RULES.find((rule) => rule.id === 'C6');
    expect(dosage?.scenes).toEqual(['advice', 'report', 'ai_output']);

    const constitution = COMPLIANCE_RULES.find((rule) => rule.id === 'C8');
    expect(constitution?.scenes).toEqual([
      'product_title',
      'product_selling_point',
      'product_detail',
      'product_tag',
      'review_reply',
      'cs_reply',
    ]);
  });

  it('规则集版本与指纹固定可比，改动词表会改变指纹', () => {
    expect(COMPLIANCE_RULESET_VERSION).toMatch(/^\d{4}\.\d{2}\.\d+$/);
    const fingerprint = complianceRulesetFingerprint();
    expect(fingerprint).toMatch(/^[0-9a-f]{8}$/);
    expect(complianceRulesetFingerprint()).toBe(fingerprint);
    expect(scanComplianceText('赤小豆薏米茶', 'product_title').ruleSetFingerprint).toBe(
      fingerprint,
    );
  });
});

describe('商品场景：命中与放行（§4.3.2）', () => {
  it('商品标题：祛湿茶命中 C3；成分名放行', () => {
    const blocked = check('product_title', '赤小豆薏米祛湿茶');
    expect(blocked.verdict).toBe('block');
    expect(blocked.hits[0]).toMatchObject({ ruleId: 'C3', term: '祛湿', field: 'text' });
    expect(blocked.hits[0].index).toBe(5);

    expect(check('product_title', '赤小豆薏米茶').verdict).toBe('pass');
  });

  it('商品卖点：改善睡眠/增强免疫力命中 C3；工艺规格放行（C6 不跑商品场景）', () => {
    const blocked = check('product_selling_point', '改善睡眠、增强免疫力');
    expect(blocked.verdict).toBe('block');
    expect(ruleIds('product_selling_point', '改善睡眠、增强免疫力')).toContain('C3');

    const passed = check('product_selling_point', '低温烘焙、独立小包、无添加蔗糖、每袋 5g');
    expect(passed.verdict).toBe('pass');
    expect(passed.hits).toEqual([]);
  });

  it('商品详情：疾病名与治疗承诺命中 C1/C2；配料、净含量、保质期放行', () => {
    const blocked = check('product_detail', '本品可治疗脾虚湿盛，适合长期调理');
    expect(blocked.verdict).toBe('block');
    const ids = ruleIds('product_detail', '本品可治疗脾虚湿盛，适合长期调理');
    expect(ids).toContain('C1');
    expect(ids).toContain('C2');
    expect(ids).toContain('C3');

    expect(
      check('product_detail', '配料：赤小豆、薏苡仁；净含量 300g；保质期 12 个月；储存于阴凉干燥处')
        .verdict,
    ).toBe('pass');
  });

  it('商品标签：功效词命中 C3；客观属性标签放行', () => {
    expect(ruleIds('product_tag', '祛湿')).toEqual(['C3']);
    expect(check('product_tag', '谷物').verdict).toBe('pass');
  });

  it('商品标题出现体质名命中 C8；报告里的体质名不命中', () => {
    expect(ruleIds('product_title', '气虚质专用茶')).toContain('C8');
    expect(check('report', '以气虚质为主，兼夹痰湿倾向').verdict).toBe('pass');
  });

  it('绝对化用语与药品对比各命中 C4/C5', () => {
    const ids = ruleIds('product_selling_point', '国家级最佳产品，媲美药品，医院同款');
    expect(ids).toContain('C4');
    expect(ids).toContain('C5');
  });

  it('HTML/脚本标记命中 C9', () => {
    expect(ruleIds('product_detail', '<script>alert(1)</script>')).toEqual(['C9']);
  });
});

describe('内容/评价/客服场景', () => {
  it('评价回复：祛湿效果命中 C3；标准致谢放行', () => {
    expect(ruleIds('review_reply', '坚持吃祛湿效果更好')).toContain('C3');
    expect(check('review_reply', '感谢支持，建议按包装说明的食用量食用').verdict).toBe('pass');
  });

  it('客服话术：对症命中 C2；报配料与规格放行', () => {
    const ids = ruleIds('cs_reply', '这个对您的脾胃虚寒很对症');
    expect(ids).toContain('C1');
    expect(ids).toContain('C2');
    expect(check('cs_reply', '这款的配料是山药、茯苓，规格 300g').verdict).toBe('pass');
  });

  it('内容文案：功效标题命中 C3；成分与做法标题放行', () => {
    expect(ruleIds('content', '这样吃，三个月祛湿成功')).toEqual(['C3']);
    expect(check('content', '梅雨季饮食：赤小豆与薏苡仁的成分与家常做法').verdict).toBe('pass');
  });
});

describe('建议/报告/AI 场景', () => {
  it('建议：剂量与根治同时命中 C6/C2；食材建议放行', () => {
    const ids = ruleIds('advice', '每日 15g 煎服，可根治');
    expect(ids).toContain('C6');
    expect(ids).toContain('C2');
    expect(check('advice', '可适量选择赤小豆、薏苡仁、茯苓等食材').verdict).toBe('pass');
  });

  it('报告：疾病名命中 C1；纯表现描述放行（不出现疾病名）', () => {
    expect(ruleIds('report', '您属痰湿体质，易患高血脂、糖尿病')).toEqual(['C1', 'C1']);
    expect(check('report', '痰湿质人群常见表现为身体沉重、易困倦').verdict).toBe('pass');
  });

  it('AI 文案：治疗与调理命中 C2/C3', () => {
    const ids = ruleIds('ai_output', '气虚质人群应坚持调理，可治疗失眠');
    expect(ids).toContain('C2');
    expect(ids).toContain('C3');
    expect(check('ai_output', '以气虚质为主，建议规律作息、适度运动').verdict).toBe('pass');
  });
});

describe('扫描器行为', () => {
  it('field 透传；命中词区间不重叠（补气血不重复计补气）', () => {
    const result = scanComplianceText('补气血', 'product_selling_point', { field: 'sellingPoint' });
    expect(result.field).toBe('sellingPoint');
    expect(result.hits.map((hit) => hit.term)).toEqual(['补气血']);
  });

  it('禁用规则后放行（复审演练用）', () => {
    const blocked = scanComplianceText('祛湿茶', 'product_title');
    expect(blocked.verdict).toBe('block');
    const bypassed = scanComplianceText('祛湿茶', 'product_title', { disabledRules: ['C3'] });
    expect(bypassed.verdict).toBe('pass');
  });

  it('单规则命中数受上限约束，空文本直接放行', () => {
    const many = scanComplianceText('祛湿祛湿祛湿祛湿祛湿祛湿', 'product_title', {
      maxHitsPerRule: 2,
    });
    expect(many.hits).toHaveLength(2);

    const empty = scanComplianceText('', 'product_title');
    expect(empty.verdict).toBe('pass');
    expect(empty.hits).toEqual([]);
  });
});
