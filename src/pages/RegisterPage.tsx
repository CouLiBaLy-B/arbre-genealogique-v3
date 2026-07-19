import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, Form, Input, Typography, message } from 'antd';
import {
  LockOutlined,
  MailOutlined,
  PartitionOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../authStore';

interface FormValues {
  displayName: string;
  email: string;
  password: string;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const register = useAuthStore((s) => s.register);
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: FormValues) => {
    setLoading(true);
    try {
      await register(values);
      navigate('/', { replace: true });
    } catch (err) {
      message.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 to-violet-100 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <div className="mb-6 flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-2xl text-white">
            <PartitionOutlined />
          </div>
          <Typography.Title level={3} className="!mb-0">
            Créer un compte
          </Typography.Title>
          <Typography.Text type="secondary">
            Un arbre de démonstration vous attend
          </Typography.Text>
        </div>
        <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
          <Form.Item
            name="displayName"
            label="Nom affiché"
            rules={[{ required: true, message: 'Le nom est requis.' }]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="Jean Dupont"
              size="large"
            />
          </Form.Item>
          <Form.Item
            name="email"
            label="E-mail"
            rules={[
              { required: true, message: "L'e-mail est requis." },
              { type: 'email', message: 'E-mail invalide.' },
            ]}
          >
            <Input
              prefix={<MailOutlined />}
              placeholder="vous@exemple.fr"
              size="large"
            />
          </Form.Item>
          <Form.Item
            name="password"
            label="Mot de passe"
            rules={[
              { required: true, message: 'Le mot de passe est requis.' },
              { min: 8, message: 'Au moins 8 caractères.' },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="••••••••"
              size="large"
            />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            block
            size="large"
            loading={loading}
          >
            Créer mon compte
          </Button>
        </Form>
        <div className="mt-4 text-center text-sm text-slate-500">
          Déjà inscrit ? <Link to="/login">Se connecter</Link>
        </div>
      </Card>
    </div>
  );
}
