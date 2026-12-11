import {
  AppstoreOutlined,
  BarChartOutlined,
  FileTextOutlined,
  HomeOutlined,
  MonitorOutlined,
  ShoppingOutlined,
  ToolOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Dropdown, Layout, Menu, Typography } from 'antd';
import { Link, Outlet, useLocation } from 'react-router-dom';

const { Header, Sider, Content } = Layout;

const MENU = [
  { key: '/', icon: <HomeOutlined />, label: <Link to="/">工作台</Link> },
  {
    key: '/products',
    icon: <AppstoreOutlined />,
    label: '商品',
    children: [
      { key: '/products', label: <Link to="/products">商品列表</Link> },
      { key: '/products/catalog', label: <Link to="/products/catalog">分类与标签</Link> },
    ],
  },
  {
    key: '/orders',
    icon: <ShoppingOutlined />,
    label: '订单',
    children: [
      { key: '/orders', label: <Link to="/orders">订单列表</Link> },
      { key: '/orders/after-sales', label: <Link to="/orders/after-sales">售后处理</Link> },
    ],
  },
  { key: '/content', icon: <FileTextOutlined />, label: <Link to="/content">内容</Link> },
  { key: '/metrics', icon: <BarChartOutlined />, label: <Link to="/metrics">数据报表</Link> },
  {
    key: '/observability',
    icon: <MonitorOutlined />,
    label: <Link to="/observability">系统监控</Link>,
  },
  {
    key: '/assessment',
    icon: <ToolOutlined />,
    label: '评测管理',
    children: [
      { key: '/assessment/scale', label: <Link to="/assessment/scale">量表</Link> },
      { key: '/assessment/labels', label: <Link to="/assessment/labels">标签映射</Link> },
      { key: '/assessment/advice', label: <Link to="/assessment/advice">建议库</Link> },
      { key: '/assessment/reports', label: <Link to="/assessment/reports">报告快照</Link> },
    ],
  },
  { key: '/system', icon: <UserOutlined />, label: <Link to="/system">系统</Link> },
];

export function MainLayout() {
  const location = useLocation();
  const selected = location.pathname === '/' ? '/' : location.pathname;

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider theme="dark" breakpoint="lg" collapsedWidth={64}>
        <div style={{ color: '#fff', padding: 16, fontWeight: 600 }}>体质养生平台</div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selected]}
          defaultOpenKeys={['/products', '/orders', '/assessment']}
          items={MENU}
        />
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', paddingInline: 24 }}>
          <div
            style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 16 }}
          >
            <Typography.Text type="secondary">平台运营</Typography.Text>
            <Dropdown
              menu={{ items: [{ key: 'logout', label: '退出登录' }] }}
              placement="bottomRight"
            >
              <UserOutlined style={{ fontSize: 18 }} />
            </Dropdown>
          </div>
        </Header>
        <Content style={{ margin: 24 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
