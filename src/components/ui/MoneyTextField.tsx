import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type MoneyTextFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'onChange' | 'inputMode'
> & {
  value: string;
  onValueChange: (next: string) => void;
  /** Prefixo visual (padrão R$) */
  showCurrencyPrefix?: boolean;
  /** classes do wrapper relativo do prefixo */
  prefixClassName?: string;
};

/**
 * Campo de texto para valores em Real: aceita vírgula ou ponto decimal.
 * O valor numérico deve ser obtido com `parseMoneyString` / `parseMoneyStringOrZero` no pai.
 */
export const MoneyTextField = forwardRef<HTMLInputElement, MoneyTextFieldProps>(function MoneyTextField(
  {
    id,
    className,
    value,
    onValueChange,
    disabled,
    placeholder = '0,00',
    showCurrencyPrefix = true,
    prefixClassName,
    onBlur,
    ...rest
  },
  ref,
) {
  return (
    <div className="relative min-w-0">
      {showCurrencyPrefix && (
        <span
          className={cn(
            'absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono pointer-events-none',
            prefixClassName,
          )}
          aria-hidden
        >
          R$
        </span>
      )}
      <input
        ref={ref}
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        placeholder={placeholder}
        className={cn('pos-input font-mono', showCurrencyPrefix && 'pl-11', className)}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        onBlur={onBlur}
        {...rest}
      />
    </div>
  );
});
