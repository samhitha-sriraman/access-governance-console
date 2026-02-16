type PageShellProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

export function PageShell({ title, subtitle, children }: PageShellProps) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-8 md:px-10">
        <header className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
            Access Governance Console
          </p>
          <h1 className="mt-2 text-2xl font-semibold md:text-3xl">{title}</h1>
          {subtitle ? <p className="mt-2 text-slate-300">{subtitle}</p> : null}
        </header>
        {children}
      </div>
    </div>
  );
}
