type PageContainerProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

export function PageContainer({ title, subtitle, children }: PageContainerProps) {
  return (
    <div className="space-y-6 p-6">
      <section className="rounded-xl border border-[#dde5ef] bg-white p-5 shadow-sm">
        <h1 className="text-xl font-semibold text-[#003d73]">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-slate-600">{subtitle}</p> : null}
      </section>
      {children}
    </div>
  );
}
