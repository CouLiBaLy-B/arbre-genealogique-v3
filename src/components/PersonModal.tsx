import {
  Modal,
  Form,
  Input,
  DatePicker,
  Select,
  Switch,
  Row,
  Col,
  Alert,
  Upload,
  message,
} from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { useEffect } from 'react';
import dayjs from 'dayjs';
import { useStore } from '../store';
import { validatePhoto } from '@shared/validation';

export const PersonModal = () => {
  const [form] = Form.useForm();
  const open = useStore((s) => s.isPersonModalOpen);
  const mode = useStore((s) => s.modalMode);
  const person = useStore((s) => s.editingPerson);
  const errors = useStore((s) => s.validationErrors);
  const save = useStore((s) => s.savePerson);
  const close = useStore((s) => s.closeModal);

  useEffect(() => {
    if (open)
      form.setFieldsValue({
        firstName: person?.firstName,
        lastName: person?.lastName,
        gender: person?.gender || 'UNKNOWN',
        birthDate: person?.birthDate ? dayjs(person.birthDate) : undefined,
        deathDate: person?.deathDate ? dayjs(person.deathDate) : undefined,
        birthPlace: person?.birthPlace,
        deathPlace: person?.deathPlace,
        profession: person?.profession,
        biography: person?.biography,
        isPrivate: person?.isPrivate || false,
      });
  }, [open, person, form]);

  const handleOk = async () => {
    try {
      const v = await form.validateFields();
      const ok = await save({
        firstName: v.firstName,
        lastName: v.lastName,
        gender: v.gender,
        birthDate: v.birthDate?.format('YYYY-MM-DD'),
        deathDate: v.deathDate?.format('YYYY-MM-DD'),
        birthPlace: v.birthPlace,
        deathPlace: v.deathPlace,
        profession: v.profession,
        biography: v.biography,
        isPrivate: v.isPrivate || false,
      });
      if (ok) form.resetFields();
    } catch {
      // Erreurs de saisie déjà signalées par le formulaire Ant Design.
    }
  };

  const handlePhoto = (file: File) => {
    const err = validatePhoto(file);
    if (err) {
      message.error(err.message);
      return false;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (person?.id) {
        useStore
          .getState()
          .addPhoto(person.id, e.target?.result as string, file.name);
        message.success('Photo ajoutée');
      }
    };
    reader.readAsDataURL(file);
    return false;
  };

  return (
    <Modal
      open={open}
      onCancel={() => {
        close();
        form.resetFields();
      }}
      onOk={handleOk}
      title={mode === 'edit' ? 'Modifier' : 'Ajouter une personne'}
      okText="Enregistrer"
      cancelText="Annuler"
      width={600}
    >
      <Form form={form} layout="vertical" className="mt-4">
        {errors.length > 0 && (
          <Alert
            type="error"
            showIcon
            className="mb-4"
            message="Erreurs"
            description={
              <ul className="m-0 pl-4">
                {errors.map((e, i) => (
                  <li key={i} className="text-sm">
                    {e.message}
                  </li>
                ))}
              </ul>
            }
          />
        )}
        <Row gutter={12}>
          <Col span={12}>
            <Form.Item
              name="firstName"
              label="Prénom"
              rules={[{ required: true, message: 'Requis' }]}
            >
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="lastName"
              label="Nom"
              rules={[{ required: true, message: 'Requis' }]}
            >
              <Input />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="gender" label="Genre">
              <Select
                options={[
                  { value: 'MALE', label: '♂ Homme' },
                  { value: 'FEMALE', label: '♀ Femme' },
                  { value: 'UNKNOWN', label: '⚧ Inconnu' },
                ]}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="profession" label="Profession">
              <Input />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="birthDate" label="Naissance">
              <DatePicker className="w-full" format="DD/MM/YYYY" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="birthPlace" label="Lieu naissance">
              <Input />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="deathDate" label="Décès">
              <DatePicker className="w-full" format="DD/MM/YYYY" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="deathPlace" label="Lieu décès">
              <Input />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="biography" label="Biographie">
          <Input.TextArea rows={3} />
        </Form.Item>
        <Form.Item
          name="isPrivate"
          label="Confidentialité (RGPD)"
          valuePropName="checked"
        >
          <Switch />
        </Form.Item>
        {mode === 'edit' && person?.id && (
          <Form.Item label="Photo">
            <Upload
              accept="image/jpeg,image/png,image/gif,image/webp"
              showUploadList={false}
              beforeUpload={(file) => handlePhoto(file)}
            >
              <div className="cursor-pointer rounded-lg border border-dashed border-slate-300 px-4 py-2 text-sm text-slate-500 hover:border-indigo-400">
                <UploadOutlined /> Ajouter
              </div>
            </Upload>
            {person.photos?.length > 0 && (
              <div className="mt-2 flex gap-2">
                {person.photos.map((ph) => (
                  <div key={ph.id} className="relative">
                    <img
                      src={ph.url}
                      className="h-16 w-16 rounded-lg object-cover ring-1 ring-slate-200"
                    />
                    <button
                      onClick={() =>
                        useStore.getState().removePhoto(person.id!, ph.id)
                      }
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] text-white"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
};
