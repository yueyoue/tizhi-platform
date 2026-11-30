import { DEMO_CATEGORIES, DEMO_PRODUCTS, DEMO_TAGS } from '../../../prisma/seed/demo-catalog';

/** 属性键白名单（与商品 DTO 一致，§4.3.2） */
const ATTRIBUTE_KEYS = new Set([
  'ingredients',
  'ingredients_list',
  'net_weight',
  'spec',
  'process',
  'taste',
  'usage',
  'suitable_for',
  'storage',
  'shelf_life',
  'origin',
  'test_report_no',
]);

/** 功效词（C3）：seed 直连 DB 绕过合规引擎，因此在这里兜底断言 */
const FORBIDDEN_WORDS = ['祛湿', '健脾', '补气', '养胃', '安神', '排毒', '治疗', '疗效'];

describe('演示商品目录（D6）', () => {
  it('每个商品至少一个 SKU，价格与库存合法', () => {
    for (const product of DEMO_PRODUCTS) {
      expect(product.skus.length).toBeGreaterThan(0);
      for (const sku of product.skus) {
        expect(Number.isInteger(sku.priceCents)).toBe(true);
        expect(sku.priceCents).toBeGreaterThan(0);
        expect(Number.isInteger(sku.stock)).toBe(true);
        expect(sku.stock).toBeGreaterThanOrEqual(0);
        expect(sku.spec.length).toBeGreaterThan(0);
      }
    }
  });

  it('分类与标签引用都能解析', () => {
    const categoryCodes = new Set(DEMO_CATEGORIES.map((category) => category.code));
    const tagCodes = new Set(DEMO_TAGS.map((tag) => tag.code));
    for (const product of DEMO_PRODUCTS) {
      expect(categoryCodes.has(product.categoryCode)).toBe(true);
      expect(product.tagCodes.length).toBeGreaterThan(0);
      for (const code of product.tagCodes) {
        expect(tagCodes.has(code)).toBe(true);
      }
    }
  });

  it('属性键全部在白名单内', () => {
    for (const product of DEMO_PRODUCTS) {
      for (const key of Object.keys(product.attributes as Record<string, unknown>)) {
        expect(ATTRIBUTE_KEYS.has(key)).toBe(true);
      }
    }
  });

  it('文案与标签不含功效词', () => {
    for (const product of DEMO_PRODUCTS) {
      const text = [
        product.title,
        product.sellingPoint,
        product.detail,
        JSON.stringify(product.attributes),
      ].join(' ');
      for (const word of FORBIDDEN_WORDS) {
        expect(text).not.toContain(word);
      }
    }
    for (const tag of DEMO_TAGS) {
      for (const word of FORBIDDEN_WORDS) {
        expect(tag.name).not.toContain(word);
      }
    }
  });

  it('商品编码唯一', () => {
    const codes = new Set(DEMO_PRODUCTS.map((product) => product.code));
    expect(codes.size).toBe(DEMO_PRODUCTS.length);
  });
});
