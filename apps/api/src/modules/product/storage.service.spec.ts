import {
  ALLOWED_IMAGE_TYPES,
  InMemoryObjectStorage,
  MAX_IMAGE_BYTES,
  buildProductImageKey,
  validateImageUpload,
} from './storage.service';

/** S6 图片上传安全校验（单测）：类型白名单 + 魔数 + 大小上限 + key 生成 */
describe('validateImageUpload（T3.1 S6）', () => {
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.alloc(32),
  ]);
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)]);
  const webp = Buffer.concat([
    Buffer.from('RIFF'),
    Buffer.alloc(4),
    Buffer.from('WEBP'),
    Buffer.alloc(16),
  ]);
  const fake = Buffer.from('MZ-this-is-not-an-image');

  it('放行 jpeg / png / webp 且返回规范后缀', () => {
    expect(validateImageUpload('image/png', png)).toEqual({ ext: 'png' });
    expect(validateImageUpload('image/jpeg', jpeg)).toEqual({ ext: 'jpg' });
    expect(validateImageUpload('image/webp', webp)).toEqual({ ext: 'webp' });
  });

  it('拒绝白名单外类型（svg / 可执行文件类型）', () => {
    expect(validateImageUpload('image/svg+xml', png)).toHaveProperty('error');
    expect(validateImageUpload('application/octet-stream', fake)).toHaveProperty('error');
  });

  it('魔数校验：声明 png 但内容是可执行文件 → 拒绝', () => {
    const result = validateImageUpload('image/png', fake);
    expect(result).toHaveProperty('error');
    expect((result as { error: string }).error).toContain('魔数');
  });

  it('大小上限：超过 5MB 拒绝、空内容拒绝', () => {
    const oversize = Buffer.concat([png, Buffer.alloc(MAX_IMAGE_BYTES)]);
    expect(validateImageUpload('image/png', oversize)).toHaveProperty('error');
    expect(validateImageUpload('image/png', Buffer.alloc(0))).toHaveProperty('error');
  });

  it('key 生成：products/{id}/{uuid}.{ext}，不含原始文件名（防路径注入）', () => {
    const key = buildProductImageKey('p1', 'png');
    expect(key).toMatch(/^products\/p1\/[0-9a-f-]{36}\.png$/);
    expect(key).not.toContain('..');
  });
});

describe('InMemoryObjectStorage', () => {
  it('存取删 + 签名 URL 生成', async () => {
    const storage = new InMemoryObjectStorage();
    await storage.putObject('products/a/x.png', Buffer.from('1'), 'image/png');
    expect(storage.objects.has('products/a/x.png')).toBe(true);
    const url = await storage.presignedGetUrl('products/a/x.png', 60);
    expect(url).toContain('signed');
    await storage.removeObject('products/a/x.png');
    expect(storage.objects.has('products/a/x.png')).toBe(false);
  });

  it('白名单常量与需求 §4.3.2 三类图片一致', () => {
    expect(Object.keys(ALLOWED_IMAGE_TYPES).sort()).toEqual([
      'image/jpeg',
      'image/png',
      'image/webp',
    ]);
  });
});
