'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, LoginInput } from '@otobus/validators';
import { Button, Input } from '@otobus/ui';
import { ApiError } from '@otobus/api-client';
import { api, setAccessToken } from '../lib/api';

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginInput) => {
    setLoading(true);
    setError(null);
    try {
      const tokens = await api.login(data);
      setAccessToken(tokens.accessToken);
      router.push('/dashboard');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Giriş yapılamadı');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-gray-200 p-8">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 bg-brand-500 rounded-xl flex items-center justify-center text-white font-bold text-2xl shadow-md mb-3">
            O
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Yönetim Paneli</h2>
          <p className="text-sm text-gray-500 mt-1">Yönetici hesabınızla giriş yapın</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm text-center mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="E-posta"
            placeholder="admin@otobus.local"
            type="email"
            {...register('email')}
            error={errors.email?.message}
          />
          <Input
            label="Şifre"
            placeholder="••••••••"
            type="password"
            {...register('password')}
            error={errors.password?.message}
          />
          <Button type="submit" disabled={loading} className="w-full py-2.5 mt-2 font-bold tracking-wide">
            {loading ? 'Giriş yapılıyor…' : 'Giriş Yap'}
          </Button>
        </form>

        <p className="text-xs text-gray-400 text-center mt-8 border-t border-gray-100 pt-4">
          Demo: admin@otobus.local / admin1234
        </p>
      </div>
    </div>
  );
}
