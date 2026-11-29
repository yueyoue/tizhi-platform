import { Button, Card, Form, Input, Typography, message } from 'antd';

/** 登录占位：手机号 + 短信验证码（真实登录在 T1.1/T1.2 接入） */
export function LoginPage() {
  const [form] = Form.useForm();

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f0f2f5',
      }}
    >
      <Card title="管理后台登录" style={{ width: 360 }}>
        <Form
          form={form}
          layout="vertical"
          onFinish={() => message.info('登录占位：验证码登录将在 T1.1 接入')}
        >
          <Form.Item
            name="phone"
            label="手机号"
            rules={[{ required: true, pattern: /^1\d{10}$/, message: '请输入 11 位手机号' }]}
          >
            <Input placeholder="手机号" maxLength={11} />
          </Form.Item>
          <Form.Item name="code" label="短信验证码" rules={[{ required: true, len: 6 }]}>
            <Input placeholder="6 位验证码" maxLength={6} />
          </Form.Item>
          <Button type="primary" htmlType="submit" block>
            登录
          </Button>
        </Form>
        <Typography.Paragraph type="secondary" style={{ marginTop: 16, marginBottom: 0 }}>
          本后台仅限平台运营人员使用，全部操作将写入审计日志。
        </Typography.Paragraph>
      </Card>
    </div>
  );
}
