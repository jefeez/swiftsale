import type { Customer } from '@/types/customer';

function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

function digitsOnly(str: string): string {
  return str.replace(/\D/g, '');
}

/** Texto único para busca (nome, apelido, e-mail, telefone, documento, observações). */
export function customerSearchBlob(c: Customer): string {
  return [c.name, c.nickname, c.email, c.phone, c.document, c.notes].filter(Boolean).join(' ');
}

/**
 * Filtro inteligente de clientes:
 * - Ignora maiúsculas e acentos
 * - Todas as palavras da busca devem aparecer em algum campo (ordem livre)
 * - Se a consulta tiver 4+ dígitos, também tenta casar telefone/documento só com números
 */
export function filterCustomersSmart(customers: Customer[], rawQuery: string): Customer[] {
  const q = rawQuery.trim();
  if (!q) return customers;

  const qNorm = normalize(q);
  const qDigits = digitsOnly(q);
  const words = qNorm.split(/\s+/).filter(Boolean);

  return customers.filter((c) => {
    const blob = normalize(customerSearchBlob(c));

    if (words.length > 0 && words.every((w) => blob.includes(w))) {
      return true;
    }

    if (qDigits.length >= 4) {
      const phoneDoc = digitsOnly(`${c.phone ?? ''}${c.document ?? ''}`);
      if (phoneDoc.includes(qDigits)) {
        return true;
      }
    }

    return false;
  });
}
