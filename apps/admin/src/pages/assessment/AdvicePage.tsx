import { Alert, Button, Card, message, Popconfirm, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';

import {
  fetchAdviceVersion,
  fetchAdviceVersions,
  publishAdviceVersion,
} from '../../api/assessment';
import type { AdviceEntry, AdviceVersion, AdviceVersionDetail } from '../../api/assessment';

const PARTITION_LABELS: Record<string, string> = {
  diet: '饮食建议',
  routine: '起居建议',
  exercise: '运动建议',
  emotion: '情志建议',
};

/** 建议库（T2.12）：浏览版本与条目、发布 draft；条目编辑走 T2.5 接口，本页只做发布与核对 */
export function AdvicePage() {
  const [versions, setVersions] = useState<AdviceVersion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdviceVersionDetail | null>(null);

  const loadVersions = () => {
    setLoading(true);
    fetchAdviceVersions()
      .then((res) => setVersions(res.items))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadVersions();
  }, []);

  const openVersion = (version: string) => {
    fetchAdviceVersion(version)
      .then(setDetail)
      .catch((e: Error) => message.error(e.message));
  };

  const publish = (version: string) => {
    publishAdviceVersion(version)
      .then(() => {
        message.success(`建议库 ${version} 已发布`);
        loadVersions();
        openVersion(version);
      })
      .catch((e: Error) => message.error(e.message));
  };

  const columns: ColumnsType<AdviceVersion> = [
    { title: '版本', dataIndex: 'version', width: 110 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 110,
      render: (value: string) => (
        <Tag color={value === 'published' ? 'green' : 'default'}>{value}</Tag>
      ),
    },
    { title: '条目数', dataIndex: 'entryCount', width: 90 },
    { title: '备注', dataIndex: 'note', render: (value: string | null) => value ?? '—' },
    {
      title: '发布时间',
      dataIndex: 'publishedAt',
      width: 200,
      render: (value: string | null) => value ?? '—',
    },
    {
      title: '操作',
      width: 190,
      render: (_: unknown, row: AdviceVersion) => (
        <>
          <Button size="small" onClick={() => openVersion(row.version)}>
            查看条目
          </Button>
          {row.status === 'draft' && (
            <Popconfirm
              title="发布后该版本冻结，条目不可再改，确认发布？"
              onConfirm={() => publish(row.version)}
            >
              <Button size="small" type="primary" style={{ marginLeft: 8 }}>
                发布
              </Button>
            </Popconfirm>
          )}
        </>
      ),
    },
  ];

  const entryColumns: ColumnsType<AdviceEntry> = [
    {
      title: '分区',
      dataIndex: 'partition',
      width: 100,
      render: (value: string) => PARTITION_LABELS[value] ?? value,
    },
    { title: '标题', dataIndex: 'title', width: 220 },
    { title: '正文', dataIndex: 'body' },
    {
      title: '食材',
      width: 200,
      render: (_: unknown, row: AdviceEntry) =>
        row.foods.length > 0 ? row.foods.map((food) => food.name).join('、') : '—',
    },
    {
      title: 'entryCode',
      dataIndex: 'entryCode',
      width: 160,
      render: (value: string) => <Typography.Text code>{value}</Typography.Text>,
    },
  ];

  return (
    <Card
      title="建议库（四分区）"
      extra={<Typography.Text type="secondary">建议页不挂商品，食材只能从白名单选</Typography.Text>}
    >
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}
      <Table
        rowKey="version"
        size="small"
        loading={loading}
        dataSource={versions}
        columns={columns}
        pagination={false}
      />

      {detail && (
        <Card
          size="small"
          style={{ marginTop: 16 }}
          title={`版本 ${detail.version} 的条目（${detail.status}）`}
        >
          <Table
            rowKey="entryCode"
            size="small"
            dataSource={detail.entries}
            columns={entryColumns}
            pagination={false}
          />
        </Card>
      )}
    </Card>
  );
}
