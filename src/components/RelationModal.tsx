import { Modal, Form, Select, Radio, DatePicker, Alert } from 'antd';
import { useEffect, useState } from 'react';
import { useStore } from '../store';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const RelationModal = ({ open, onClose }: Props) => {
  const [form] = Form.useForm();
  const persons = useStore((s) => s.persons);
  const selId = useStore((s) => s.detailPersonId);
  const addRel = useStore((s) => s.addRelation);
  const [type, setType] = useState<'PARENT_CHILD' | 'SPOUSE'>('PARENT_CHILD');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      form.resetFields();
      setError(null);
    }
  }, [open, form]);

  const sel = persons.find((p) => p.id === selId);
  const candidates = persons.filter((p) => p.id !== selId);

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      setError(null);
      const targetId = v.targetId;
      const dir = v.direction || 'to';
      const r = await addRel({
        type,
        from: dir === 'from' ? selId! : targetId,
        to: dir === 'from' ? targetId : selId!,
        parentRelationType: type === 'PARENT_CHILD' ? 'BIOLOGICAL' : undefined,
        unionStatus: type === 'SPOUSE' ? 'MARRIED' : undefined,
        marriageDate: v.marriageDate?.format('YYYY-MM-DD'),
      });
      if (!r.valid) {
        setError(r.error || 'Impossible');
        return;
      }
      onClose();
    } catch {
      // Erreurs de saisie déjà signalées par le formulaire Ant Design.
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      onOk={handleOk}
      title="Ajouter une relation"
      okText="Ajouter"
      cancelText="Annuler"
    >
      <Form form={form} layout="vertical" className="mt-4">
        {sel && (
          <div className="mb-4 rounded-lg bg-slate-50 p-3 text-sm">
            Pour{' '}
            <strong>
              {sel.firstName} {sel.lastName}
            </strong>
          </div>
        )}
        {error && (
          <Alert
            type="error"
            showIcon
            message={error}
            className="mb-4"
            closable
          />
        )}
        <Form.Item label="Type">
          <Radio.Group
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setError(null);
            }}
          >
            <Radio.Button value="PARENT_CHILD">👨‍👩‍👦 Parent/Enfant</Radio.Button>
            <Radio.Button value="SPOUSE">💍 Conjoint</Radio.Button>
          </Radio.Group>
        </Form.Item>
        {type === 'PARENT_CHILD' && (
          <Form.Item name="direction" label="Sens" initialValue="to">
            <Radio.Group>
              <Radio.Button value="from">← Est parent de</Radio.Button>
              <Radio.Button value="to">Est enfant de →</Radio.Button>
            </Radio.Group>
          </Form.Item>
        )}
        <Form.Item
          name="targetId"
          label="Personne"
          rules={[{ required: true }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="Choisir…"
            options={candidates.map((p) => ({
              value: p.id,
              label: `${p.firstName} ${p.lastName}`,
            }))}
          />
        </Form.Item>
        {type === 'SPOUSE' && (
          <Form.Item name="marriageDate" label="Mariage">
            <DatePicker className="w-full" format="DD/MM/YYYY" />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
};
