import { PrismaClient, ProductStatus, ProductTagType, SkuStatus } from '@prisma/client';
import type { Prisma } from '@prisma/client';

/**
 * 演示商品种子（D6）。
 *
 * 口径：
 * - 商品在售且每个至少一个启用 SKU，前台 `/v1/products` 才可见；
 * - 文案只用客观食品信息（配料/净含量/工艺/食用方式），**不写功效/脏腑功能表述**（C3/S5）；
 * - 无图片（`imageKeys` 留空），客户端用文字占位，不塞假图；
 * - 全部 upsert：重复执行不新增数据、不覆盖运营后续改价与库存。
 */

type DemoCategory = { code: string; name: string; sortOrder: number };

type DemoTag = { code: string; name: string; type: ProductTagType; sortOrder: number };

type DemoSku = { spec: string; priceCents: number; stock: number };

type DemoProduct = {
  code: string;
  title: string;
  sellingPoint: string;
  detail: string;
  categoryCode: string;
  tagCodes: string[];
  attributes: Prisma.InputJsonValue;
  skus: DemoSku[];
};

export const DEMO_CATEGORIES: DemoCategory[] = [
  { code: 'demo_cat_grain', name: '谷物粉', sortOrder: 10 },
  { code: 'demo_cat_porridge', name: '冲调谷物', sortOrder: 20 },
];

export const DEMO_TAGS: DemoTag[] = [
  { code: 'demo_tag_cat_grain', name: '谷物粉', type: ProductTagType.category, sortOrder: 10 },
  { code: 'demo_tag_ing_yam', name: '山药', type: ProductTagType.ingredient, sortOrder: 10 },
  { code: 'demo_tag_ing_poria', name: '茯苓', type: ProductTagType.ingredient, sortOrder: 20 },
  { code: 'demo_tag_process_bake', name: '低温烘焙', type: ProductTagType.process, sortOrder: 10 },
  { code: 'demo_tag_scene_breakfast', name: '早餐', type: ProductTagType.scene, sortOrder: 10 },
  { code: 'demo_tag_spec_pouch', name: '袋装', type: ProductTagType.spec, sortOrder: 10 },
];

export const DEMO_PRODUCTS: DemoProduct[] = [
  {
    code: 'demo_p_yam_millet',
    title: '小米山药粉',
    sellingPoint: '独立小袋装，热水冲调即饮',
    detail: '配料：小米、山药。每盒 10 袋，每袋 30g；低温烘焙后研磨成粉。',
    categoryCode: 'demo_cat_grain',
    tagCodes: [
      'demo_tag_cat_grain',
      'demo_tag_ing_yam',
      'demo_tag_process_bake',
      'demo_tag_scene_breakfast',
    ],
    attributes: {
      ingredients: '小米、山药',
      net_weight: '300g（30g×10 袋）',
      spec: '30g/袋',
      process: '低温烘焙',
      taste: '原味',
      usage: '取一袋加约 200ml 热水，搅拌冲调',
      storage: '阴凉干燥处密封保存',
      shelf_life: '12 个月',
      origin: '河南',
    },
    skus: [
      { spec: '300g/盒（30g×10 袋）', priceCents: 3900, stock: 20 },
      { spec: '600g/盒（30g×20 袋）', priceCents: 7200, stock: 10 },
    ],
  },
  {
    code: 'demo_p_poria_coix',
    title: '茯苓薏米粉',
    sellingPoint: '细磨冲调，早餐一杯',
    detail: '配料：薏米、茯苓。每袋 25g，每盒 12 袋。',
    categoryCode: 'demo_cat_porridge',
    tagCodes: ['demo_tag_ing_poria', 'demo_tag_spec_pouch', 'demo_tag_scene_breakfast'],
    attributes: {
      ingredients: '薏米、茯苓',
      net_weight: '300g（25g×12 袋）',
      spec: '25g/袋',
      process: '细磨',
      taste: '原味',
      usage: '取一袋加约 180ml 温水冲调',
      storage: '阴凉干燥处密封保存',
      shelf_life: '12 个月',
      origin: '安徽',
    },
    skus: [{ spec: '300g/盒（25g×12 袋）', priceCents: 4200, stock: 15 }],
  },
  {
    code: 'demo_p_jujube_longan',
    title: '红枣桂圆粉',
    sellingPoint: '果干研磨，独立小袋',
    detail: '配料：红枣、桂圆。每袋 20g，每盒 15 袋。',
    categoryCode: 'demo_cat_porridge',
    tagCodes: ['demo_tag_spec_pouch', 'demo_tag_scene_breakfast'],
    attributes: {
      ingredients: '红枣、桂圆',
      net_weight: '300g（20g×15 袋）',
      spec: '20g/袋',
      taste: '微甜',
      usage: '取一袋加约 200ml 热水冲调',
      storage: '阴凉干燥处密封保存',
      shelf_life: '9 个月',
      origin: '河北',
    },
    skus: [{ spec: '300g/盒（20g×15 袋）', priceCents: 4500, stock: 12 }],
  },
];

export type DemoCatalogStats = {
  products: number;
  skus: number;
  categories: number;
  tags: number;
};

/** 幂等写入演示目录：分类/标签按 code，商品按 code，SKU 按 (productId, spec)，标签关联按复合主键 */
export async function ensureDemoCatalog(prisma: PrismaClient): Promise<DemoCatalogStats> {
  const categoryIds = new Map<string, string>();
  for (const category of DEMO_CATEGORIES) {
    const row = await prisma.productCategory.upsert({
      where: { code: category.code },
      update: { name: category.name, sortOrder: category.sortOrder, enabled: true },
      create: { ...category, enabled: true },
    });
    categoryIds.set(category.code, row.id);
  }

  const tagIds = new Map<string, string>();
  for (const tag of DEMO_TAGS) {
    const row = await prisma.productTag.upsert({
      where: { code: tag.code },
      update: { name: tag.name, type: tag.type, sortOrder: tag.sortOrder, enabled: true },
      create: { ...tag, enabled: true },
    });
    tagIds.set(tag.code, row.id);
  }

  let skus = 0;
  for (const product of DEMO_PRODUCTS) {
    const categoryId = categoryIds.get(product.categoryCode);
    if (!categoryId) {
      throw new Error(`演示分类缺失：${product.categoryCode}`);
    }
    const row = await prisma.product.upsert({
      where: { code: product.code },
      update: {
        title: product.title,
        sellingPoint: product.sellingPoint,
        detail: product.detail,
        status: ProductStatus.on_sale,
        attributes: product.attributes,
        categoryId,
      },
      create: {
        code: product.code,
        title: product.title,
        sellingPoint: product.sellingPoint,
        detail: product.detail,
        status: ProductStatus.on_sale,
        attributes: product.attributes,
        categoryId,
      },
    });

    for (const sku of product.skus) {
      await prisma.productSku.upsert({
        where: { productId_spec: { productId: row.id, spec: sku.spec } },
        // 已存在则不动：演示环境可能已被下单扣过库存或后台改过价
        update: {},
        create: {
          productId: row.id,
          spec: sku.spec,
          priceCents: sku.priceCents,
          stock: sku.stock,
          status: SkuStatus.enabled,
        },
      });
      skus += 1;
    }

    for (const code of product.tagCodes) {
      const tagId = tagIds.get(code);
      if (!tagId) {
        throw new Error(`演示标签缺失：${code}`);
      }
      await prisma.productTagLink.upsert({
        where: { productId_tagId: { productId: row.id, tagId } },
        update: {},
        create: { productId: row.id, tagId },
      });
    }
  }

  return {
    products: DEMO_PRODUCTS.length,
    skus,
    categories: DEMO_CATEGORIES.length,
    tags: DEMO_TAGS.length,
  };
}
