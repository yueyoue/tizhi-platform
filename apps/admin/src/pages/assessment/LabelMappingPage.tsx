import { Alert, Button, Card, message, Modal, Select, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';

import { fetchLabelGroups, fetchLabelPhrases, updateQuestionLabel } from '../../api/assessment';
import type { LabelGroup, LabelItem, LabelPhrase } from '../../api/assessment';

type MappingRow = LabelItem & { bodyPart: string; bodyPartLabel: string };

/**
 * 题—部位—标签映射（T2.12，§5.1 评测管理红线）。
 *
 * 部位与标签文字都只能从下拉选：部位来自映射分组（shared BODY_PARTS 服务端枚举），
 * 标签文字来自短语库 `/admin/scale/phrases`；服务端写入仍二次校验，前端下拉只是交互约束。
 */
export function LabelMappingPage() {
  const [groups, setGroups] = useState<LabelGroup[]>([]);
  const [phrases, setPhrases] = useState<LabelPhrase[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<MappingRow | null>(null);
  const [bodyPart, setBodyPart] = useState('');
  const [phraseCode, setPhraseCode] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([fetchLabelGroups(), fetchLabelPhrases()])
      .then(([groupRes, phraseRes]) => {
        setGroups(groupRes.groups);
        setPhrases(phraseRes.items);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const rows: MappingRow[] = groups.flatMap((group) =>
    group.items.map((item) => ({
      ...item,
      bodyPart: group.bodyPart,
      bodyPartLabel: group.bodyPartLabel,
    })),
  );

  const openEdit = (row: MappingRow) => {
    setEditing(row);
    setBodyPart(row.bodyPart);
    setPhraseCode(row.phraseCode);
  };

  const save = () => {
    if (!editing) {
      return;
    }
    setSaving(true);
    updateQuestionLabel(editing.seq, { bodyPart, phraseCode })
      .then(() => {
        message.success(`第 ${editing.seq} 题映射已更新`);
        setEditing(null);
        load();
      })
      .catch((e: Error) => message.error(e.message))
      .finally(() => setSaving(false));
  };

  const columns: ColumnsType<MappingRow> = [
    { title: '题序', dataIndex: 'seq', width: 70 },
    { title: '维度', dataIndex: 'dimension', width: 90 },
    { title: '部位', dataIndex: 'bodyPartLabel', width: 110 },
    { title: '标签文字', dataIndex: 'labelText' },
    {
      title: '短语 code',
      dataIndex: 'phraseCode',
      width: 120,
      render: (value: string) => <Typography.Text code>{value}</Typography.Text>,
    },
    {
      title: '操作',
      width: 90,
      render: (_: unknown, row: MappingRow) => (
        <Button size="small" onClick={() => openEdit(row)}>
          修改
        </Button>
      ),
    },
  ];

  return (
    <Card title="标签映射配置" extra={<Tag color="blue">标签文字只能从短语库下拉选择</Tag>}>
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}
      <Table
        rowKey="seq"
        size="small"
        loading={loading}
        dataSource={rows}
        columns={columns}
        pagination={false}
      />

      <Modal
        open={editing !== null}
        title={editing ? `修改第 ${editing.seq} 题映射` : '修改映射'}
        onOk={save}
        confirmLoading={saving}
        onCancel={() => setEditing(null)}
        okText="保存"
        cancelText="取消"
      >
        <Typography.Paragraph type="secondary">
          部位必须是 11 个标注部位之一；标签文字必须是短语库内条目，不允许自由输入。
        </Typography.Paragraph>
        <Typography.Text strong>部位</Typography.Text>
        <Select
          style={{ width: '100%', marginBottom: 12 }}
          value={bodyPart}
          onChange={setBodyPart}
          options={groups.map((group) => ({
            value: group.bodyPart,
            label: `${group.bodyPartLabel}（${group.bodyPart}）`,
          }))}
        />
        <Typography.Text strong>标签文字</Typography.Text>
        <Select
          style={{ width: '100%' }}
          value={phraseCode}
          onChange={setPhraseCode}
          showSearch
          optionFilterProp="label"
          options={phrases.map((phrase) => ({
            value: phrase.code,
            label: `${phrase.text}（${phrase.code}）`,
          }))}
        />
      </Modal>
    </Card>
  );
}
