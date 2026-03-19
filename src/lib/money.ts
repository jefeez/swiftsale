/**
 * Valores monetários em Real (BRL).
 *
 * - Armazenamento e cálculos usam centavos (inteiro) para evitar erro de ponto flutuante.
 * - Formatação e parsing seguem o locale pt-BR (vírgula decimal, ponto milhar opcional).
 */

export const MONEY_CURRENCY = 'BRL' as const;
export const MONEY_LOCALE = 'pt-BR' as const;

/** Converte reais (número com até 2 casas) para centavos inteiros. */
export function toCents(reais: number): number {
  if (!Number.isFinite(reais)) return 0;
  return Math.round(reais * 100);
}

/** Converte centavos para reais. */
export function fromCents(cents: number): number {
  if (!Number.isFinite(cents)) return 0;
  return cents / 100;
}

/** Arredonda valor em reais para o centavo mais próximo (canônico no app). */
export function roundBRL(reais: number): number {
  return fromCents(toCents(reais));
}

/** Soma valores em reais com precisão em centavos. */
export function sumBRL(...values: number[]): number {
  if (values.length === 0) return 0;
  const c = values.reduce((s, v) => s + toCents(v), 0);
  return fromCents(c);
}

/** a - b em centavos. */
export function subBRL(a: number, b: number): number {
  return fromCents(toCents(a) - toCents(b));
}

/**
 * Preço unitário × quantidade (ex.: kg × preço/kg), arredondado ao centavo.
 */
export function mulPriceByQty(priceReais: number, quantity: number): number {
  if (!Number.isFinite(priceReais) || !Number.isFinite(quantity)) return 0;
  return fromCents(Math.round(toCents(priceReais) * quantity));
}

/** Comparação segura: a >= b em dinheiro. */
export function gteMoney(a: number, b: number): boolean {
  return toCents(a) >= toCents(b);
}

/** Comparação segura: a > b. */
export function gtMoney(a: number, b: number): boolean {
  return toCents(a) > toCents(b);
}

export type FormatBROptions = {
  /** Mínimo de casas decimais (padrão 2). */
  minimumFractionDigits?: number;
  /** Máximo de casas decimais (padrão 2). */
  maximumFractionDigits?: number;
  /** Não mostrar símbolo R$ (só número formatado). */
  withoutSymbol?: boolean;
};

/**
 * Exibe valor em Real (pt-BR), padrão moeda BRL.
 */
export function formatBRL(reais: number, options?: FormatBROptions): string {
  if (!Number.isFinite(reais)) reais = 0;
  const n = roundBRL(reais);
  const minF = options?.minimumFractionDigits ?? 2;
  const maxF = options?.maximumFractionDigits ?? 2;
  if (options?.withoutSymbol) {
    return n.toLocaleString(MONEY_LOCALE, {
      minimumFractionDigits: minF,
      maximumFractionDigits: maxF,
    });
  }
  return n.toLocaleString(MONEY_LOCALE, {
    style: 'currency',
    currency: MONEY_CURRENCY,
    minimumFractionDigits: minF,
    maximumFractionDigits: maxF,
  });
}

/**
 * String para campo de digitação (vírgula decimal, duas casas após normalizar).
 * @param blankIfZero — se true e valor for 0, retorna string vazia
 * @param withThousands — ex.: 1234,56 → "1.234,56" (padrão ao sair do campo)
 */
export function formatForMoneyInput(reais: number, blankIfZero = false, withThousands = false): string {
  if (!Number.isFinite(reais) || (blankIfZero && roundBRL(reais) === 0)) return '';
  const n = roundBRL(reais);
  if (withThousands) {
    return n.toLocaleString(MONEY_LOCALE, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  return n.toFixed(2).replace('.', ',');
}

const MAX_MONEY_INPUT_INTEGER_DIGITS = 12;

/**
 * Sanitiza e limita o texto durante a digitação (sem separador de milhar, para não pular o cursor).
 * - Uma vírgula como decimal (padrão BR); parte inteira pode conter pontos como milhar antes da vírgula.
 * - Sem vírgula: vários pontos = milhar; um único ponto com até 2 dígitos depois = decimal estilo 12.50
 */
export function sanitizeMoneyTyping(raw: string): string {
  const cleaned = raw.replace(/[^\d,.]/g, '');
  if (cleaned === '') return '';

  const commaIdx = cleaned.indexOf(',');
  if (commaIdx >= 0) {
    let intRaw = cleaned.slice(0, commaIdx);
    let frac = cleaned.slice(commaIdx + 1).replace(/[.,]/g, '');
    frac = frac.slice(0, 2);
    let intDigits = intRaw.replace(/\./g, '').replace(/\D/g, '');
    intDigits = intDigits.slice(0, MAX_MONEY_INPUT_INTEGER_DIGITS);
    intDigits = intDigits.replace(/^0+(?=\d)/, '');
    const endsComma = cleaned.endsWith(',') && frac.length === 0;
    if (intDigits === '' && frac === '') {
      return endsComma ? ',' : '';
    }
    const intShown = intDigits === '' ? '0' : intDigits;
    return intShown + (endsComma || frac.length > 0 ? `,${frac}` : '');
  }

  if (cleaned.includes('.')) {
    const parts = cleaned.split('.');
    const last = parts[parts.length - 1] ?? '';
    const lastDigits = last.replace(/\D/g, '');
    const isDecimalDot =
      parts.length === 2 && lastDigits.length <= 2 && (lastDigits.length > 0 || cleaned.endsWith('.'));

    if (isDecimalDot) {
      let intPart = (parts[0] ?? '').replace(/\D/g, '');
      intPart = intPart.slice(0, MAX_MONEY_INPUT_INTEGER_DIGITS).replace(/^0+(?=\d)/, '');
      let frac = lastDigits.slice(0, 2);
      const endsDot = cleaned.endsWith('.') && frac.length === 0;
      if (intPart === '' && frac === '') return endsDot ? '0.' : '';
      const i = intPart === '' ? '0' : intPart;
      return i + (endsDot || frac.length > 0 ? `.${frac}` : '');
    }

    const allDigits = cleaned.replace(/\./g, '').replace(/\D/g, '');
    const trimmed = allDigits.slice(0, MAX_MONEY_INPUT_INTEGER_DIGITS).replace(/^0+(?=\d)/, '');
    return trimmed;
  }

  let digits = cleaned.replace(/\D/g, '').slice(0, MAX_MONEY_INPUT_INTEGER_DIGITS);
  digits = digits.replace(/^0+(?=\d)/, '');
  return digits;
}

/**
 * Formata valor já numérico para exibição no input (pt-BR com milhar e 2 decimais).
 */
export function formatMoneyInputBlur(reais: number, blankIfZero = false): string {
  return formatForMoneyInput(reais, blankIfZero, true);
}

/**
 * Remove lixo comum e normaliza separadores.
 * Aceita: "1.234,56", "1234,56", "12.50" (decimal com ponto), "R$ 10".
 */
export function normalizeMoneyRaw(raw: string): string {
  let t = raw.trim().replace(/R\$\s?/gi, '').replace(/\s/g, '');
  if (!t) return '';
  const hasComma = t.includes(',');
  const hasDot = t.includes('.');
  if (hasComma && hasDot) {
    // Convenção BR: ponto milhar, vírgula decimal
    t = t.replace(/\./g, '').replace(',', '.');
  } else if (hasComma) {
    t = t.replace(',', '.');
  }
  // só ponto: tratar como decimal (ex.: 12.5)
  return t;
}

/**
 * Interpreta texto digitado como valor em reais; null se vazio/ inválido.
 */
export function parseMoneyString(raw: string): number | null {
  const t = normalizeMoneyRaw(raw);
  if (t === '') return null;
  const n = Number(t);
  if (!Number.isFinite(n)) return null;
  return roundBRL(n);
}

/**
 * Como parseMoneyString, mas vazio → 0 (útil para pré-visualização).
 */
export function parseMoneyStringOrZero(raw: string): number {
  return parseMoneyString(raw) ?? 0;
}
