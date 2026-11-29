import { maskAddress, maskName, maskPhone, maskPhoneList } from './masking';

describe('服务端脱敏（T1.6）', () => {
  it('手机号保留前 3 后 4（需求 §6.2 脱敏规则）', () => {
    expect(maskPhone('13800001234')).toBe('138****1234');
    expect(maskPhone('13944440001')).toBe('139****0001');
    expect(maskPhone('  13800001234  ')).toBe('138****1234');
  });

  it('手机号：幂等，已打码不再二次打码；过短整体打码', () => {
    expect(maskPhone('138****1234')).toBe('138****1234');
    expect(maskPhone('1234567')).toBe('*******');
    expect(maskPhone('')).toBe('');
  });

  it('姓名只留姓：多字名其余打码，单字原样', () => {
    expect(maskName('张三')).toBe('张*');
    expect(maskName('欧阳修')).toBe('欧**');
    expect(maskName('李')).toBe('李');
    expect(maskName(' 张三 ')).toBe('张*');
  });

  it('地址保留到区/街道，门牌不泄露', () => {
    expect(maskAddress('北京市朝阳区建国路88号')).toBe('北京市朝阳区***');
    // 「工业园区」属区级地名，保留到区即可（不再带街道门牌）
    expect(maskAddress('江苏省苏州市工业园区星湖街328号')).toBe('江苏省苏州市工业园区***');
    expect(maskAddress('幸福街道和平小区3栋')).toBe('幸福街道***');
    expect(maskAddress('青山镇河东村12号')).toBe('青山镇***');
  });

  it('地址：幂等；无区划关键字时退化为前 6 字', () => {
    expect(maskAddress('北京市朝阳区***')).toBe('北京市朝阳区***');
    // 含「区」按区截断（园区属区级地名）
    expect(maskAddress('某某园区A座')).toBe('某某园区***');
    // 完全无区划关键字 → 前 6 字兜底
    expect(maskAddress('星湖街328号A座')).toBe('星湖街328***');
  });

  it('批量打码保持顺序与长度', () => {
    expect(maskPhoneList(['13800001234', '13944440001'])).toEqual(['138****1234', '139****0001']);
  });
});
