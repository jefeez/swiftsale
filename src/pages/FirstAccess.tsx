import { useEffect, useLayoutEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Store, User, Lock, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { usePOSStore } from '@/stores/posStore';
import { hashPassword } from '@/lib/authPassword';

/**
 * Cria o primeiro cadastro da equipe com login e senha (somente quando não há ninguém no staff).
 */
export default function FirstAccessPage() {
  const navigate = useNavigate();
  const { staff, loadStaff, loadConfig, addStaffMember, config } = usePOSStore();

  const [ready, setReady] = useState(false);
  const [name, setName] = useState('');
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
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

  if (!ready) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (staff.length > 0) {
    return <Navigate to="/login" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const n = name.trim();
    const lid = loginId.trim().toLowerCase().replace(/\s+/g, '');
    if (!n || n.length > 120) {
      setError('Nome inválido.');
      return;
    }
    if (!lid || lid.length < 3) {
      setError('Usuário deve ter pelo menos 3 caracteres (sem espaços).');
      return;
    }
    if (!/^[a-z0-9._@+-]+$/i.test(lid)) {
      setError('Use apenas letras, números e . _ @ + -');
      return;
    }
    if (password.length < 4) {
      setError('Senha deve ter pelo menos 4 caracteres.');
      return;
    }
    if (password !== confirm) {
      setError('As senhas não conferem.');
      return;
    }
    setLoading(true);
    try {
      const passwordHash = await hashPassword(password);
      const now = new Date().toISOString();
      addStaffMember({
        id: crypto.randomUUID(),
        name: n,
        role: 'Administrador',
        active: true,
        loginId: lid,
        passwordHash,
        createdAt: now,
      });
      navigate('/login', { replace: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 rounded-2xl bg-primary items-center justify-center shadow-lg mb-4">
            <ShieldCheck className="w-9 h-9 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Primeiro acesso</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
            Crie o usuário administrador. Depois você poderá cadastrar a equipe em <strong>Equipe</strong> no PDV.
          </p>
        </div>

        <div className="pos-card p-6 sm:p-8 shadow-xl border-border/80 rounded-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold mb-1.5 block" htmlFor="fa-name">
                Nome completo *
              </label>
              <input
                id="fa-name"
                className="pos-input"
                placeholder="Seu nome"
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={loading}
              />
            </div>
            <div>
              <label className="text-xs font-semibold mb-1.5 block" htmlFor="fa-user">
                Usuário para login *
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  id="fa-user"
                  type="text"
                  autoComplete="username"
                  className="pos-input pl-10"
                  placeholder="ex.: admin ou seu@email.com"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold mb-1.5 block" htmlFor="fa-pw">
                Senha * (mín. 4 caracteres)
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  id="fa-pw"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  className="pos-input pl-10 pr-11"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-muted-foreground hover:bg-muted"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? 'Ocultar' : 'Mostrar'}
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold mb-1.5 block" htmlFor="fa-pw2">
                Confirmar senha *
              </label>
              <input
                id="fa-pw2"
                type={showPw ? 'text' : 'password'}
                autoComplete="new-password"
                className="pos-input"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                disabled={loading}
              />
            </div>

            {error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive font-medium text-center">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="pos-btn-primary w-full py-3.5 rounded-xl text-base"
              disabled={loading}
            >
              {loading ? 'Salvando…' : 'Criar e ir para o login'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-muted-foreground mt-6 flex items-center justify-center gap-2">
          <Store className="w-4 h-4" />
          <Link to="/login" className="text-primary font-medium hover:underline">
            Já tenho usuário
          </Link>
        </p>
      </div>
    </div>
  );
}
