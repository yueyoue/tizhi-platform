import { Alert, Button, Card, Drawer, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';

import { fetchScaleVersion, fetchScaleVersions } from '../../api/assessment';
import type { ScaleQuestion, ScaleVersion, ScaleVersionDetail } from '../../api/assessment';

/** 量表版本（只读）：题目结构锁定，后台只能看不能改（T2.1 / T2.12） */
export function ScalePage() {
  const [items, setItems] = useState<ScaleVersion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<ScaleVersionDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchScaleVersions()
      .then((res) => setItems(res.items))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const openDetail = (version: string) => {
    setDetailLoading(true);
    fetchScaleVersion(version)
      .then(setDetail)
      .catch((e: Error) => setError(e.message))
      .finally(() => setDetailLoading(false));
  };

  const columns: ColumnsType<ScaleVersion> = [
    { title: '版本', dataIndex: 'version', width: 100 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (value: string) => (
        <Tag color={value === 'published' ? 'green' : 'default'}>{value}</Tag>
      ),
    },
    { title: '题目数', dataIndex: 'questionCount', width: 90 },
    {
      title: '题库类型',
      dataIndex: 'placeholder',
      width: 110,
      render: (value: boolean) =>
        value ? <Tag color="orange">占位题库</Tag> : <Tag color="blue">真题</Tag>,
    },
    {
      title: '内容指纹',
      dataIndex: 'checksum',
      render: (value: string) => (
        <Typography.Text code>{String(value).slice(0, 12)}</Typography.Text>
      ),
    },
    {
      title: '发布时间',
      dataIndex: 'publishedAt',
      width: 200,
      render: (value: string | null) => value ?? '—',
    },
    {
      title: '操作',
      width: 120,
      render: (_: unknown, row: ScaleVersion) => (
        <Button size="small" onClick={() => openDetail(row.version)}>
          查看题目
        </Button>
      ),
    },
  ];

  const questionColumns: ColumnsType<ScaleQuestion> = [
    { title: '题序', dataIndex: 'seq', width: 70 },
    { title: '维度', dataIndex: 'dimension', width: 90 },
    {
      title: '反向',
      dataIndex: 'reverse',
      width: 70,
      render: (value: boolean) => (value ? <Tag>反向</Tag> : '—'),
    },
    { title: '题干', dataIndex: 'stem' },
    {
      title: '选项',
      render: (_: unknown, row: ScaleQuestion) =>
        row.options.map((option) => option.label).join(' / '),
    },
  ];

  return (
    <Card
      title="量表版本（只读）"
      extra={<Typography.Text type="secondary">题目结构锁定，后台不能增删改题</Typography.Text>}
    >
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}
      <Table
        rowKey="version"
        size="small"
        loading={loading}
        dataSource={items}
        columns={columns}
        pagination={false}
      />

      <Drawer
        open={detail !== null}
        onClose={() => setDetail(null)}
        width={760}
        title={detail ? `量表 ${detail.version}（共 ${detail.questionCount} 题）` : '量表题目'}
      >
        {detailLoading && <Typography.Text type="secondary">加载中…</Typography.Text>}
        {detail && (
          <Table
            rowKey="seq"
            size="small"
            loading={detailLoading}
            dataSource={detail.questions}
            columns={questionColumns}
            pagination={false}
          />
        )}
      </Drawer>
    </Card>
  );
}
