import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, Form, Input, Typography, message } from 'antd';
import {
  LockOutlined,
  MailOutlined,
  PartitionOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../authStore';

export function LoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: { email: string; password: string }) => {
    setLoading(true);
    try {
      await login(values);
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
            Connexion
          </Typography.Title>
          <Typography.Text type="secondary">
            Accédez à votre arbre généalogique
          </Typography.Text>
        </div>
        <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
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
            rules={[{ required: true, message: 'Le mot de passe est requis.' }]}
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
            Se connecter
          </Button>
        </Form>
        <div className="mt-4 text-center text-sm text-slate-500">
          Pas encore de compte ? <Link to="/register">Créer un compte</Link>
        </div>
      </Card>
    </div>
  );
}
