'use client';

import type { FormData, CurrencyOption } from './types';

interface Props {
  form: Pick<FormData, 'currency'>;
  updateField: <K extends keyof FormData>(key: K, value: FormData[K]) => void;
  currencies: readonly CurrencyOption[];
}

export function StepCurrency({ form, updateField, currencies }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-[24px] font-semibold text-text-primary">Choose your currency</h3>
        <p className="text-sm text-text-secondary mt-0.5">
          Choose your school&apos;s base currency for all financial transactions.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {currencies.map((c) => {
          const selected = form.currency === c.code;
          return (
            <button
              key={c.code}
              type="button"
              onClick={() => updateField('currency', c.code)}
              className={`relative flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-all ${
                selected
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-border bg-surface text-text-secondary hover:border-primary/30 hover:bg-primary-light/30'
              }`}
            >
              <span className="text-2xl">{c.flag}</span>
              <span className="text-sm font-bold">{c.code}</span>
              <span className="text-[10px] text-text-muted">{c.name}</span>
              <span className="text-lg font-black">{c.symbol}</span>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl bg-warning/5 border border-warning/20 p-4">
        <p className="text-xs font-bold text-warning">
          Currency cannot be changed after onboarding.
        </p>
        <p className="text-[11px] text-text-muted mt-1">
          All invoices, fee structures, and financial records will use this currency.
        </p>
      </div>
    </div>
  );
}
