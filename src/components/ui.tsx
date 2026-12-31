// Class names shared by the booking forms, matching the buttons elsewhere on the site.
export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-[10px] bg-accent px-5 py-3 text-[15px] font-medium text-accent-fg transition-transform hover:-translate-y-[1px] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";
export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-[10px] border border-line px-5 py-3 text-[15px] font-medium transition-colors hover:bg-surface disabled:pointer-events-none disabled:opacity-50";
// 16px text stops iOS from zooming in when a field gets focus.
const field =
  "mt-2 block w-full rounded-[10px] border border-line bg-surface/60 px-4 py-3 text-base text-fg aria-[invalid=true]:border-accent";

// Pass as a ref to move focus to an element when it appears, for example after its button is gone.
export const focusOnMount = (element: HTMLElement | null) => element?.focus();

export function Field({
  label,
  error,
  id,
  ...props
}: { label: string; error?: string; id: string } & React.ComponentProps<"input">) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <input id={id} className={field} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...props} />
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm text-accent">{error}</p>}
    </div>
  );
}

export function TextArea({
  label,
  error,
  id,
  ...props
}: { label: string; error?: string; id: string } & React.ComponentProps<"textarea">) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <textarea id={id} className={`${field} leading-relaxed`} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...props} />
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm text-accent">{error}</p>}
    </div>
  );
}

// Hidden from people and screen readers. Bots that fill in every field give themselves away.
export function Honeypot({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Leave this empty
        <input name="fax" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}

export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-[10px] border border-accent/40 bg-accent-soft px-4 py-3 text-[15px] leading-relaxed">
      {children}
    </div>
  );
}
