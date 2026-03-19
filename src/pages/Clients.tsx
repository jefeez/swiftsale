import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Pencil,
  Phone,
  Plus,
  Save,
  Search,
  Trash2,
  UserCircle2,
  Users,
  X,
  User,
  IdCard,
  FileText,
  Tag,
} from 'lucide-react';
import { usePOSStore } from '@/stores/posStore';
import type { Customer } from '@/types/customer';

type FormState = {
  name: string;
  nickname: string;
  email: string;
  phone: string;
  document: string;
  notes: string;
};

const emptyForm: FormState = {
  name: '',
  nickname: '',
  email: '',
  phone: '',
  document: '',
  notes: '',
};

export default function ClientsPage() {
  const { customers, loadCustomers, loadConfig, config, addCustomer, updateCustomer, deleteCustomer } =
    usePOSStore();
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState('');

  useEffect(() => {
    loadConfig();
    loadCustomers();
  }, [loadConfig, loadCustomers]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', config.darkMode);
  }, [config.darkMode]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return [...customers].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    }
    return customers
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.nickname && c.nickname.toLowerCase().includes(q)) ||
          (c.email && c.email.toLowerCase().includes(q)) ||
          (c.phone && c.phone.includes(q)) ||
          (c.document && c.document.includes(q)),
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [customers, search]);

  const openCreate = () => {
    setForm(emptyForm);
    setEditing(null);
    setCreating(true);
    setError('');
  };

  const openEdit = (c: Customer) => {
    setForm({
      name: c.name,
      nickname: c.nickname ?? '',
      email: c.email ?? '',
      phone: c.phone ?? '',
      document: c.document ?? '',
      notes: c.notes ?? '',
    });
    setEditing(c);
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
    if (form.nickname.length > 60) return 'Apelido deve ter no máximo 60 caracteres';
    const email = form.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'E-mail inválido';
    if (form.phone.length > 30) return 'Telefone muito longo';
    if (form.document.length > 20) return 'Documento muito longo';
    if (form.notes.length > 500) return 'Observações muito longas';
    return null;
  };

  const handleSave = () => {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }

    const now = new Date().toISOString();
    const data: Customer = {
      id: editing?.id ?? crypto.randomUUID(),
      name: form.name.trim(),
      nickname: form.nickname.trim() || undefined,
      email: form.email.trim() || undefined,
      phone: form.phone.trim() || undefined,
      document: form.document.trim() || undefined,
      notes: form.notes.trim() || undefined,
      createdAt: editing?.createdAt ?? now,
    };

    if (editing) {
      updateCustomer(data);
    } else {
      addCustomer(data);
    }
    closeForm();
  };

  const handleDelete = (c: Customer) => {
    if (confirm(`Excluir o cliente "${c.name}"?`)) {
      deleteCustomer(c.id);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="bg-card border-b px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-primary rounded-lg flex items-center justify-center">
            <Users className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">Clientes</h1>
            <p className="text-xs text-muted-foreground">
              {customers.length} {customers.length === 1 ? 'cliente cadastrado' : 'clientes cadastrados'}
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
            Novo cliente
          </button>
        </div>
      </header>

      <div className="px-4 pt-3 shrink-0">
        <div className="relative max-w-xl">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            placeholder="Buscar por nome, apelido, e-mail, telefone ou documento..."
            className="pos-input pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar clientes"
          />
        </div>
      </div>

      <main className="flex-1 overflow-y-auto p-4 space-y-2">
        {filtered.length === 0 && (
          <div className="pos-card p-8 text-center text-muted-foreground">
            {customers.length === 0
              ? 'Nenhum cliente cadastrado. Clique em "Novo cliente" para começar.'
              : 'Nenhum cliente encontrado para a busca.'}
          </div>
        )}
        {filtered.map((c) => (
          <article key={c.id} className="pos-card p-4 flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <UserCircle2 className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{c.name}</p>
              {c.nickname && (
                <p className="text-xs text-primary/90 font-medium mt-0.5 truncate flex items-center gap-1">
                  <Tag className="w-3 h-3 shrink-0 opacity-70" />
                  {c.nickname}
                </p>
              )}
              <div className="mt-1 flex flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-4">
                {c.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    {c.phone}
                  </span>
                )}
                {c.email && (
                  <span className="inline-flex items-center gap-1 truncate min-w-0">
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{c.email}</span>
                  </span>
                )}
                {c.document && <span className="font-mono">Doc: {c.document}</span>}
              </div>
              {c.notes && <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{c.notes}</p>}
              <p className="text-[11px] text-muted-foreground mt-2">
                Cadastro: {new Date(c.createdAt).toLocaleString('pt-BR')}
              </p>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button type="button" onClick={() => openEdit(c)} className="pos-btn-secondary p-2.5" title="Editar">
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(c)}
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
          className="fixed inset-0 bg-foreground/60 flex items-center justify-center z-50 p-3 sm:p-4"
          onClick={closeForm}
          role="presentation"
        >
          <div
            className="pos-card w-full max-w-2xl max-h-[92vh] flex flex-col shadow-lg border-border/80 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b bg-muted/30">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-sm">
                  <UserCircle2 className="w-5 h-5 text-primary-foreground" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-bold leading-tight">
                    {editing ? 'Editar cliente' : 'Novo cliente'}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Dados para contato, fiado e histórico no PDV
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="pos-btn-secondary p-2 rounded-lg shrink-0"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              <section>
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  Identificação
                </p>
                <label className="sr-only" htmlFor="client-name">
                  Nome do cliente
                </label>
                <input
                  id="client-name"
                  className="pos-input text-base font-medium"
                  placeholder="Nome completo ou razão social"
                  maxLength={120}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  autoFocus
                />
                <p className="text-[11px] text-muted-foreground mt-1.5">Campo obrigatório</p>

                <label className="text-xs font-semibold text-foreground mb-1.5 mt-4 flex items-center gap-1.5" htmlFor="client-nickname">
                  <Tag className="w-3.5 h-3.5 text-primary" />
                  Apelido
                </label>
                <input
                  id="client-nickname"
                  className="pos-input"
                  placeholder="Como prefere ser chamado (opcional)"
                  maxLength={60}
                  value={form.nickname}
                  onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                />
                <p className="text-[11px] text-muted-foreground mt-1.5">Útil na busca e na hora do atendimento</p>
              </section>

              <section className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  Contato e documento
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1.5 flex items-center gap-1.5" htmlFor="client-phone">
                      <Phone className="w-3.5 h-3.5 text-primary" />
                      Telefone / WhatsApp
                    </label>
                    <input
                      id="client-phone"
                      className="pos-input font-mono text-sm"
                      placeholder="(00) 00000-0000"
                      maxLength={30}
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1.5 flex items-center gap-1.5" htmlFor="client-doc">
                      <IdCard className="w-3.5 h-3.5 text-primary" />
                      CPF ou CNPJ
                    </label>
                    <input
                      id="client-doc"
                      className="pos-input font-mono text-sm"
                      placeholder="Opcional"
                      maxLength={20}
                      value={form.document}
                      onChange={(e) => setForm({ ...form, document: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground mb-1.5 flex items-center gap-1.5" htmlFor="client-email">
                    <Mail className="w-3.5 h-3.5 text-primary" />
                    E-mail
                  </label>
                  <input
                    id="client-email"
                    type="email"
                    className="pos-input"
                    placeholder="nome@exemplo.com"
                    maxLength={120}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
              </section>

              <section>
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  Observações
                </p>
                <label className="sr-only" htmlFor="client-notes">
                  Observações sobre o cliente
                </label>
                <textarea
                  id="client-notes"
                  className="pos-input min-h-[100px] resize-y text-sm leading-relaxed"
                  placeholder="Preferências, limite de crédito informal, endereço de entrega..."
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
                <p className="text-[11px] text-muted-foreground mt-1.5 text-right">
                  {form.notes.length}/500
                </p>
              </section>

              {error && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5">
                  <p className="text-destructive text-sm font-semibold text-center">{error}</p>
                </div>
              )}
            </div>

            <div className="shrink-0 flex flex-col-reverse sm:flex-row gap-3 px-5 py-4 border-t bg-muted/20">
              <button type="button" onClick={closeForm} className="pos-btn-secondary flex-1 py-3.5 text-base">
                Cancelar
              </button>
              <button type="button" onClick={handleSave} className="pos-btn-primary flex-1 py-3.5 text-base gap-2">
                <Save className="w-5 h-5" />
                {editing ? 'Salvar alterações' : 'Cadastrar cliente'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
