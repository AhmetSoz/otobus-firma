'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, LoginInput } from '@otobus/validators';
import { Button, Input } from '@otobus/ui';

export default function AdminLoginPage() {
  const [success, setSuccess] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = (data: LoginInput) => {
    console.log('Giriş isteği:', data);
    setSuccess(true);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-gray-200 p-8">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 bg-brand-500 rounded-xl flex items-center justify-center text-white font-bold text-2xl shadow-md mb-3">
            O
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Yönetim Paneli</h2>
          <p className="text-sm text-gray-500 mt-1">Lütfen yönetici hesabı bilgilerinizle giriş yapın</p>
        </div>

        {success ? (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm text-center mb-6">
            Giriş başarılı! Yönlendiriliyorsunuz... (DB/Auth modülü canlandığında geçiş yapılacaktır)
          </div>
        ) : (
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
            <Button type="submit" className="w-full py-2.5 mt-2 font-bold tracking-wide">
              Giriş Yap
            </Button>
          </form>
        )}

        <div className="mt-8 border-t border-gray-100 pt-4 text-center">
          <p className="text-xs text-gray-400">
            Güvenli Yönetim Arayüzü · IP loglanmaktadır.
          </p>
        </div>
      </div>
    </div>
  );
}
