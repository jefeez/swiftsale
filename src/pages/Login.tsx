import { useEffect, useLayoutEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Store, User, Eye, EyeOff } from 'lucide-react';
import { usePOSStore } from '@/stores/posStore';
import { useAuthStore } from '@/stores/authStore';
import { anyStaffHasLoginCredentials } from '@/lib/staffCredentials';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const { loadStaff, loadConfig, staff, config } = usePOSStore();
  const login = useAuthStore((s) => s.login);
  const user = useAuthStore((s) => s.user);

  const [ready, setReady] = useState(false);
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useLayoutEffect(() => {
    loadStaff();
    setReady(true);
  }, [loadStaff]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', config.darkMode);
  }, [config.darkMode]);

  const needAuth = anyStaffHasLoginCredentials(staff);

  if (!ready) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!needAuth) {
    return <Navigate to="/" replace />;
  }

  if (user) {
    return <Navigate to={from === '/login' ? '/' : from} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const id = loginId.trim();
    if (!id) {
      setError('Informe o usuário.');
      return;
    }
    if (!password) {
      setError('Informe a senha.');
      return;
    }
    setLoading(true);
    try {
      const result = await login(id, password);
      if (result === 'ok') {
        navigate(from === '/login' ? '/' : from, { replace: true });
        return;
      }
      if (result === 'invalid') setError('Senha incorreta.');
      else if (result === 'inactive') setError('Usuário inativo.');
      else setError('Usuário não encontrado ou sem senha cadastrada.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 rounded-2xl bg-primary items-center justify-center shadow-lg mb-4">
            <Store className="w-9 h-9 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">PDV Express</h1>
          <p className="text-sm text-muted-foreground mt-1">Entre com seu usuário e senha</p>
        </div>

        <div className="pos-card p-6 sm:p-8 shadow-xl border-border/80 rounded-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-foreground mb-1.5 block" htmlFor="login-id">
                Usuário
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  id="login-id"
                  type="text"
                  autoComplete="username"
                  className="pos-input pl-10"
                  placeholder="E-mail ou nome de usuário"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-foreground mb-1.5 block" htmlFor="login-pw">
                Senha
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  id="login-pw"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="pos-input pl-10 pr-11"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-muted-foreground hover:bg-muted"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive font-medium text-center">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="pos-btn-primary w-full py-3.5 rounded-xl text-base gap-2"
              disabled={loading}
            >
              {loading ? 'Entrando…' : 'Entrar'}
            </button>
          </form>
        </div>

        {staff.length === 0 && (
          <p className="text-center text-sm text-muted-foreground mt-6">
            Primeiro acesso?{' '}
            <Link to="/primeiro-acesso" className="text-primary font-semibold hover:underline">
              Criar usuário administrador
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
