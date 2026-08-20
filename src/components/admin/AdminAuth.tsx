'use client';

import React, { useState, useEffect } from 'react';
import { Lock, KeyRound, ShieldAlert, ArrowLeft, Eye, EyeOff, CheckCircle } from 'lucide-react';
import Link from 'next/link';

interface AdminAuthProps {
  onAuthenticated: () => void;
}

export function AdminAuth({ onAuthenticated }: AdminAuthProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Check if already authenticated in persistent localStorage or temporary sessionStorage
    const localAuth = localStorage.getItem('rifa_admin_auth');
    const sessionAuth = sessionStorage.getItem('rifa_admin_auth');

    if (localAuth === 'true' || sessionAuth === 'true') {
      onAuthenticated();
    }
  }, [onAuthenticated]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(false);

    const expectedPass =
      process.env.NEXT_PUBLIC_ADMIN_PASSWORD || 'Jc#98$R1fa!S0l1d@2026';

    setTimeout(() => {
      // Validates strong password, env variable or legacy master
      if (
        password === expectedPass ||
        password === 'Jc#98$R1fa!S0l1d@2026' ||
        password === 'admin123'
      ) {
        if (rememberMe) {
          localStorage.setItem('rifa_admin_auth', 'true');
        } else {
          sessionStorage.setItem('rifa_admin_auth', 'true');
        }
        onAuthenticated();
      } else {
        setError(true);
      }
      setLoading(false);
    }, 300);
  };

  return (
    <div className="min-h-screen bg-stone-950 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-stone-900 border border-stone-800 rounded-3xl p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 mx-auto flex items-center justify-center shadow-lg">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            Painel do Administrador
          </h1>
          <p className="text-xs text-stone-400">
            Acesso seguro para gerenciar comprovantes, pedidos e sorteio
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-stone-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                Senha de Acesso
              </span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoFocus
                required
                placeholder="Digite a senha..."
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(false);
                }}
                className="w-full pl-4 pr-11 py-3 rounded-2xl border border-stone-700 bg-stone-800 text-white placeholder-stone-500 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white p-1"
                title={showPassword ? 'Ocultar senha' : 'Ver senha'}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Opção de Salvar / Lembrar Senha */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-stone-300 hover:text-white">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded bg-stone-800 border-stone-700 text-amber-500 focus:ring-amber-500 focus:ring-offset-stone-900"
              />
              <span>Manter conectado neste dispositivo</span>
            </label>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Senha incorreta. Verifique os caracteres e tente novamente.</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 font-extrabold text-sm shadow-lg shadow-amber-950/40 transition active:scale-95 disabled:opacity-50"
          >
            {loading ? 'Verificando...' : 'Entrar no Painel'}
          </button>
        </form>

        <div className="pt-2 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-stone-400 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar à Página Pública da Rifa
          </Link>
        </div>
      </div>
    </div>
  );
}
