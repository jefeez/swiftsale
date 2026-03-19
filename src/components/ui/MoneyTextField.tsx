import {
  useRef,
  useLayoutEffect,
  useCallback,
  type FocusEvent,
  type FormEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ClipboardEvent,
} from 'react';
import { cn } from '@/lib/utils';
import { fromCents, parseMoneyString, roundBRL, toCents } from '@/lib/money';

/** Limite de centavos digitados (evita overflow; ~ R$ 9,9 bi). */
const MAX_CENTS = 999_999_999_999;

export type MoneyTextFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'onChange' | 'inputMode'
> & {
  /** Valor em reais; `null` = campo vazio */
  value: number | null;
  onValueChange: (value: number | null) => void;
  showCurrencyPrefix?: boolean;
  inputClassName?: string;
  /** @default true */
  formatOnBlur?: boolean;
  /** @default true */
  allowEmpty?: boolean;
  /** Seleciona tudo ao focar (substitui valor no próximo dígito). @default false */
  selectOnFocus?: boolean;
};

function formatBRLDigits(cents: number): string {
  return fromCents(cents).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function displayText(
  value: number | null,
  allowEmpty: boolean,
): { text: string; cents: number } {
  if (value === null) {
    return { text: allowEmpty ? '' : formatBRLDigits(0), cents: 0 };
  }
  const cents = toCents(value);
  return { text: formatBRLDigits(cents), cents };
}

/**
 * Entrada monetária estilo caixa: dígitos entram **da direita para a esquerda**
 * (cada tecla empurra centavos: … → 0,02 → 0,24 → 2,41 → 24,19).
 * Vírgula fixa; ponto = milhar no display (pt-BR).
 */
export function MoneyTextField({
  id,
  className,
  inputClassName,
  value,
  onValueChange,
  disabled,
  placeholder = '0,00',
  showCurrencyPrefix = true,
  onBlur,
  onFocus,
  formatOnBlur = true,
  allowEmpty = true,
  selectOnFocus = false,
  onKeyDown: onKeyDownProp,
  onBeforeInput: onBeforeInputProp,
  onPaste: onPasteProp,
  ...rest
}: MoneyTextFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { text: displayValue } = displayText(value, allowEmpty);

  const commitCents = useCallback(
    (nextCents: number) => {
      const clamped = Math.min(Math.max(0, nextCents), MAX_CENTS);
      if (clamped === 0 && allowEmpty) {
        onValueChange(null);
        return;
      }
      onValueChange(roundBRL(fromCents(clamped)));
    },
    [allowEmpty, onValueChange],
  );

  const applyDigit = useCallback(
    (digit: number, fullSelection: boolean) => {
      let base = value === null ? 0 : toCents(value);
      if (fullSelection) base = 0;
      const next = Math.min(base * 10 + digit, MAX_CENTS);
      commitCents(next);
    },
    [value, commitCents],
  );

  const applyBackspace = useCallback(
    (fullSelection: boolean) => {
      if (fullSelection) {
        if (allowEmpty) onValueChange(null);
        else onValueChange(0);
        return;
      }
      const base = value === null ? 0 : toCents(value);
      const next = Math.floor(base / 10);
      if (next === 0 && allowEmpty) onValueChange(null);
      else commitCents(next);
    },
    [value, allowEmpty, onValueChange, commitCents],
  );

  const isFullSelection = (el: HTMLInputElement): boolean => {
    const { selectionStart, selectionEnd, value: v } = el;
    return selectionStart === 0 && selectionEnd === v.length && v.length > 0;
  };

  const handleBeforeInput = useCallback(
    (e: FormEvent<HTMLInputElement>) => {
      if (disabled) {
        onBeforeInputProp?.(e);
        return;
      }
      const ne = e.nativeEvent as InputEvent;
      if (ne.inputType === 'insertText' && ne.data && /^[0-9]$/.test(ne.data)) {
        e.preventDefault();
        const el = e.currentTarget;
        applyDigit(Number(ne.data), isFullSelection(el));
        return;
      }
      onBeforeInputProp?.(e);
    },
    [disabled, onBeforeInputProp, applyDigit],
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (disabled) {
        onKeyDownProp?.(e);
        return;
      }

      const el = e.currentTarget;
      const full = isFullSelection(el);

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        applyDigit(Number(e.key), full);
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        applyBackspace(full);
        return;
      }

      if (e.key === 'Delete' && full) {
        e.preventDefault();
        applyBackspace(true);
        return;
      }

      onKeyDownProp?.(e);
    },
    [disabled, onKeyDownProp, applyDigit, applyBackspace],
  );

  const handlePaste = useCallback(
    (e: ClipboardEvent<HTMLInputElement>) => {
      onPasteProp?.(e);
      if (disabled || e.defaultPrevented) return;
      const raw = e.clipboardData.getData('text');
      const n = parseMoneyString(raw);
      if (n !== null) {
        e.preventDefault();
        onValueChange(roundBRL(n));
      }
    },
    [disabled, onPasteProp, onValueChange],
  );

  const handleChange = useCallback((e: FormEvent<HTMLInputElement>) => {
    e.preventDefault();
  }, []);

  const handleBlur = useCallback(
    (e: FocusEvent<HTMLInputElement>) => {
      if (formatOnBlur && value !== null && Number.isFinite(value)) {
        onValueChange(roundBRL(value));
      }
      onBlur?.(e);
    },
    [formatOnBlur, value, onValueChange, onBlur],
  );

  const handleFocus = useCallback(
    (e: FocusEvent<HTMLInputElement>) => {
      const el = e.target;
      if (selectOnFocus) {
        el.select();
      } else {
        requestAnimationFrame(() => {
          if (document.activeElement !== el) return;
          const len = el.value.length;
          el.setSelectionRange(len, len);
        });
      }
      onFocus?.(e);
    },
    [selectOnFocus, onFocus],
  );

  /** Mantém o cursor à direita após cada alteração do valor exibido (entrada da direita). */
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el || document.activeElement !== el) return;
    const len = el.value.length;
    el.setSelectionRange(len, len);
  }, [displayValue]);

  return (
    <div className="relative min-w-0">
      {showCurrencyPrefix && (
        <span
          className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono pointer-events-none z-[1]"
          aria-hidden
        >
          R$
        </span>
      )}
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        placeholder={placeholder}
        className={cn(
          'pos-input font-mono w-full',
          showCurrencyPrefix && 'pl-11',
          className,
          inputClassName,
        )}
        value={displayValue}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onBeforeInput={handleBeforeInput}
        onPaste={handlePaste}
        onBlur={handleBlur}
        onFocus={handleFocus}
        aria-valuemin={0}
        aria-valuenow={value ?? undefined}
        aria-valuetext={displayValue ? `R$ ${displayValue}` : placeholder}
        {...rest}
      />
    </div>
  );
}
