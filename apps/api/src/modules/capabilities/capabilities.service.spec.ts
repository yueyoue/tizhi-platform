import { CapabilitiesService } from './capabilities.service';

describe('端能力矩阵（§2.5-4）', () => {
  const service = new CapabilitiesService();

  it('对三类端返回不同开关', () => {
    const android = service.get('android').capabilities;
    const wxmini = service.get('wxmini').capabilities;
    const web = service.get('web').capabilities;
    expect(android).not.toEqual(wxmini);
    expect(wxmini).not.toEqual(web);
    expect(android).not.toEqual(web);
  });

  it('四类开关齐全', () => {
    for (const client of ['android', 'wxmini', 'web'] as const) {
      const flags = service.get(client).capabilities;
      expect(Object.keys(flags).sort()).toEqual(['aiReport', 'assessment', 'content', 'shop']);
    }
  });

  it('小程序端预留关闭 aiReport / content', () => {
    const wxmini = service.get('wxmini').capabilities;
    expect(wxmini.assessment).toBe(true);
    expect(wxmini.aiReport).toBe(false);
    expect(wxmini.content).toBe(false);
    expect(wxmini.shop).toBe(true);
  });
});
