import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  KeyRound,
  Mail,
  Pencil,
  Phone,
  Plus,
  Save,
  Search,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import { usePOSStore } from '@/stores/posStore';
import type { StaffMember } from '@/types/staff';
import { hashPassword } from '@/lib/authPassword';
import { staffMemberCanLogin } from '@/lib/staffCredentials';

/** Valores do select; `outro` usa o texto em `roleCustom`. */
const STAFF_FUNCTION_OPTIONS = [
  { value: '', label: 'Não informado' },
  { value: 'caixa', label: 'Caixa' },
  { value: 'gerente', label: 'Gerente' },
  { value: 'subgerente', label: 'Subgerente' },
  { value: 'estoquista', label: 'Estoquista' },
  { value: 'atendente', label: 'Atendente' },
  { value: 'administrador', label: 'Administrador' },
  { value: 'supervisor', label: 'Supervisor(a)' },
  { value: 'outro', label: 'Outro' },
] as const;

const ROLE_BY_VALUE = Object.fromEntries(
  STAFF_FUNCTION_OPTIONS.filter((o) => o.value !== '' && o.value !== 'outro').map((o) => [o.value, o.label]),
) as Record<string, string>;

type FormState = {
  name: string;
  roleKey: string;
  roleCustom: string;
  email: string;
  phone: string;
  notes: string;
  active: boolean;
  loginId: string;
  password: string;
  passwordConfirm: string;
};

const emptyForm: FormState = {
  name: '',
  roleKey: '',
  roleCustom: '',
  email: '',
  phone: '',
  notes: '',
  active: true,
  loginId: '',
  password: '',
  passwordConfirm: '',
};

function roleToFormFields(role: string | undefined): Pick<FormState, 'roleKey' | 'roleCustom'> {
  if (!role?.trim()) {
    return { roleKey: '', roleCustom: '' };
  }
  const match = STAFF_FUNCTION_OPTIONS.find((o) => o.value && o.value !== 'outro' && o.label === role);
  if (match) {
    return { roleKey: match.value, roleCustom: '' };
  }
  return { roleKey: 'outro', roleCustom: role };
}

function formFieldsToRole(roleKey: string, roleCustom: string): string | undefined {
  if (!roleKey || roleKey === '') return undefined;
  if (roleKey === 'outro') {
    const t = roleCustom.trim();
    return t || undefined;
  }
  return ROLE_BY_VALUE[roleKey] ?? undefined;
}

export default function StaffMembersPage() {
  const {
    staff,
    loadStaff,
    loadConfig,
    config,
    addStaffMember,
    updateStaffMember,
    deleteStaffMember,
  } = usePOSStore();
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState('');

  useEffect(() => {
    loadConfig();
    loadStaff();
  }, [loadConfig, loadStaff]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', config.darkMode);
  }, [config.darkMode]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sortByName = (a: StaffMember, b: StaffMember) => a.name.localeCompare(b.name, 'pt-BR');
    if (!q) {
      return [...staff].sort(sortByName);
    }
    return staff
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.role && s.role.toLowerCase().includes(q)) ||
          (s.email && s.email.toLowerCase().includes(q)) ||
          (s.phone && s.phone.includes(q)),
      )
      .sort(sortByName);
  }, [staff, search]);

  const activeCount = useMemo(() => staff.filter((s) => s.active).length, [staff]);

  const openCreate = () => {
    setForm(emptyForm);
    setEditing(null);
    setCreating(true);
    setError('');
  };

  const openEdit = (s: StaffMember) => {
    const { roleKey, roleCustom } = roleToFormFields(s.role);
    setForm({
      name: s.name,
      roleKey,
      roleCustom,
      email: s.email ?? '',
      phone: s.phone ?? '',
      notes: s.notes ?? '',
      active: s.active,
      loginId: s.loginId ?? '',
      password: '',
      passwordConfirm: '',
    });
    setEditing(s);
    setCreating(true);
    setError('');
  };

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
    setError('');
  };

  const validate = (): string | null => {
    const name = form.name.trim();
    if (!name) return 'Nome é obrigatório';
    if (name.length > 120) return 'Nome deve ter no máximo 120 caracteres';
    if (form.roleKey === 'outro') {
      const custom = form.roleCustom.trim();
      if (!custom) return 'Descreva a função ou escolha outra opção no campo Função';
      if (custom.length > 80) return 'Função (outro) muito longa';
    }
    const email = form.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'E-mail inválido';
    if (form.phone.length > 30) return 'Telefone muito longo';
    if (form.notes.length > 500) return 'Observações muito longas';

    const lid = form.loginId.trim().toLowerCase().replace(/\s+/g, '');
    const pw = form.password.trim();
    const pw2 = form.passwordConfirm.trim();
    if (lid) {
      if (lid.length < 3) return 'Usuário de login: mínimo 3 caracteres (sem espaços)';
      if (!/^[a-z0-9._@+-]+$/i.test(lid)) {
        return 'Usuário: use apenas letras, números e . _ @ + -';
      }
      const taken = staff.some((s) => s.id !== editing?.id && s.loginId?.trim().toLowerCase() === lid);
      if (taken) return 'Este usuário de login já está em uso';
      if (pw) {
        if (pw.length < 4) return 'Senha: mínimo 4 caracteres';
        if (pw !== pw2) return 'Senhas não conferem';
      } else if (!editing?.passwordHash) {
        return 'Defina uma senha para ativar o login deste usuário';
      }
    } else if (pw || pw2) {
      return 'Informe o usuário de login ou deixe senha em branco';
    }
    return null;
  };

  const handleSave = async () => {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }

    const lid = form.loginId.trim().toLowerCase().replace(/\s+/g, '');
    const pw = form.password.trim();

    let passwordHash: string | undefined;
    let loginIdOut: string | undefined;
    if (lid) {
      loginIdOut = lid;
      if (pw) {
        passwordHash = await hashPassword(pw);
      } else {
        passwordHash = editing?.passwordHash;
      }
    } else {
      loginIdOut = undefined;
      passwordHash = undefined;
    }

    const now = new Date().toISOString();
    const data: StaffMember = {
      id: editing?.id ?? crypto.randomUUID(),
      name: form.name.trim(),
      role: formFieldsToRole(form.roleKey, form.roleCustom),
      email: form.email.trim() || undefined,
      phone: form.phone.trim() || undefined,
      notes: form.notes.trim() || undefined,
      active: form.active,
      createdAt: editing?.createdAt ?? now,
      loginId: loginIdOut,
      passwordHash,
    };

    if (editing) {
      updateStaffMember(data);
    } else {
      addStaffMember(data);
    }
    closeForm();
  };

  const handleDelete = (s: StaffMember) => {
    if (confirm(`Excluir "${s.name}" da equipe?`)) {
      deleteStaffMember(s.id);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="bg-card border-b px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-primary rounded-lg flex items-center justify-center">
            <UserCog className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">Usuários / Funcionários</h1>
            <p className="text-xs text-muted-foreground">
              {staff.length} {staff.length === 1 ? 'cadastro' : 'cadastros'} · {activeCount}{' '}
              {activeCount === 1 ? 'ativo' : 'ativos'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/" className="pos-btn-secondary px-3 py-2 text-sm gap-2" title="Voltar ao PDV">
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Voltar ao PDV</span>
          </Link>
          <button type="button" onClick={openCreate} className="pos-btn-primary px-4 py-2.5 gap-2">
            <Plus className="w-5 h-5" />
            Novo cadastro
          </button>
        </div>
      </header>

      <div className="px-4 pt-3 shrink-0">
        <div className="relative max-w-xl">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            placeholder="Buscar por nome, cargo, e-mail ou telefone..."
            className="pos-input pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar na equipe"
          />
        </div>
      </div>

      <main className="flex-1 overflow-y-auto p-4 space-y-2">
        {filtered.length === 0 && (
          <div className="pos-card p-8 text-center text-muted-foreground">
            {staff.length === 0
              ? 'Nenhum usuário cadastrado. Clique em "Novo cadastro" para começar.'
              : 'Nenhum resultado para a busca.'}
          </div>
        )}
        {filtered.map((s) => (
          <article
            key={s.id}
            className={`pos-card p-4 flex items-start gap-4 ${!s.active ? 'opacity-75' : ''}`}
          >
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 gap-y-1">
                <p className="font-semibold truncate">{s.name}</p>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded ${
                    s.active ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {s.active ? 'Ativo' : 'Inativo'}
                </span>
                {staffMemberCanLogin(s) && (
                  <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded bg-success/15 text-success">
                    Login
                  </span>
                )}
              </div>
              {s.role && (
                <p className="text-sm text-muted-foreground mt-0.5 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 shrink-0" />
                  {s.role}
                </p>
              )}
              <div className="mt-1 flex flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-4">
                {s.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    {s.phone}
                  </span>
                )}
                {s.email && (
                  <span className="inline-flex items-center gap-1 truncate min-w-0">
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{s.email}</span>
                  </span>
                )}
              </div>
              {s.notes && <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{s.notes}</p>}
              <p className="text-[11px] text-muted-foreground mt-2">
                Cadastro: {new Date(s.createdAt).toLocaleString('pt-BR')}
              </p>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button type="button" onClick={() => openEdit(s)} className="pos-btn-secondary p-2.5" title="Editar">
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(s)}
                className="pos-btn-destructive p-2.5"
                title="Excluir"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </article>
        ))}
      </main>

      {creating && (
        <div
          className="fixed inset-0 bg-foreground/60 flex items-center justify-center z-50 p-4"
          onClick={closeForm}
          role="presentation"
        >
          <div className="pos-card p-6 w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">{editing ? 'Editar cadastro' : 'Novo usuário / funcionário'}</h2>
              <button type="button" onClick={closeForm} className="text-muted-foreground hover:text-foreground p-1">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium mb-1 block" htmlFor="staff-name">
                  Nome *
                </label>
                <input
                  id="staff-name"
                  className="pos-input"
                  placeholder="Nome completo"
                  maxLength={120}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  autoFocus
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block" htmlFor="staff-function">
                  Função
                </label>
                <select
                  id="staff-function"
                  className="pos-input"
                  value={form.roleKey}
                  onChange={(e) => setForm({ ...form, roleKey: e.target.value })}
                >
                  {STAFF_FUNCTION_OPTIONS.map((opt) => (
                    <option key={opt.value || 'none'} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {form.roleKey === 'outro' && (
                  <div className="mt-2">
                    <label className="sr-only" htmlFor="staff-function-custom">
                      Descreva a função
                    </label>
                    <input
                      id="staff-function-custom"
                      className="pos-input"
                      placeholder="Descreva a função..."
                      maxLength={80}
                      value={form.roleCustom}
                      onChange={(e) => setForm({ ...form, roleCustom: e.target.value })}
                    />
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block" htmlFor="staff-phone">
                    Telefone
                  </label>
                  <input
                    id="staff-phone"
                    className="pos-input"
                    placeholder="Opcional"
                    maxLength={30}
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block" htmlFor="staff-email">
                    E-mail
                  </label>
                  <input
                    id="staff-email"
                    type="email"
                    className="pos-input"
                    placeholder="Opcional"
                    maxLength={120}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
              </div>
              <label className="flex items-center gap-3 cursor-pointer select-none rounded-lg border px-3 py-2.5 bg-background">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-input text-primary focus:ring-2 focus:ring-ring"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                <span className="text-sm font-medium">Cadastro ativo</span>
              </label>

              <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-primary" />
                  Acesso ao sistema
                </p>
                <p className="text-xs text-muted-foreground -mt-1">
                  Opcional: sem usuário e senha, a pessoa não entra no PDV (após existir ao menos um login ativo, o sistema
                  exige autenticação).
                </p>
                <div>
                  <label className="text-sm font-medium mb-1 block" htmlFor="staff-login">
                    Usuário (login)
                  </label>
                  <input
                    id="staff-login"
                    className="pos-input font-mono text-sm"
                    placeholder="ex.: maria ou email@loja.com"
                    autoComplete="off"
                    maxLength={80}
                    value={form.loginId}
                    onChange={(e) => setForm({ ...form, loginId: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium mb-1 block" htmlFor="staff-pw">
                      {editing ? 'Nova senha' : 'Senha'}
                    </label>
                    <input
                      id="staff-pw"
                      type="password"
                      className="pos-input"
                      placeholder={editing ? 'Deixe em branco para manter' : 'Mín. 4 caracteres'}
                      autoComplete="new-password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1 block" htmlFor="staff-pw2">
                      Confirmar senha
                    </label>
                    <input
                      id="staff-pw2"
                      type="password"
                      className="pos-input"
                      placeholder="Repita a senha"
                      autoComplete="new-password"
                      value={form.passwordConfirm}
                      onChange={(e) => setForm({ ...form, passwordConfirm: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block" htmlFor="staff-notes">
                  Observações
                </label>
                <textarea
                  id="staff-notes"
                  className="pos-input min-h-[88px] resize-y"
                  placeholder="Anotações internas..."
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            </div>

            {error && <p className="text-destructive text-sm font-semibold mt-3">{error}</p>}

            <div className="flex gap-2 mt-5">
              <button type="button" onClick={closeForm} className="pos-btn-secondary flex-1 py-3">
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleSave();
                }}
                className="pos-btn-primary flex-1 py-3 gap-2"
              >
                <Save className="w-4 h-4" />
                {editing ? 'Salvar' : 'Criar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
