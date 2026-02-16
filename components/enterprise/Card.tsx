type CardProps = {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
};

export function Card({ title, subtitle, children, className }: CardProps) {
  return (
    <article
      className={[
        "rounded-xl border border-[#dde5ef] bg-white p-5 shadow-sm",
        className ?? "",
      ].join(" ")}
    >
      {title ? (
        <header className="mb-4">
          <h2 className="text-sm font-semibold tracking-wide text-[#003d73]">{title}</h2>
          {subtitle ? <p className="mt-1 text-xs text-slate-500">{subtitle}</p> : null}
        </header>
      ) : null}
      {children}
    </article>
  );
}
