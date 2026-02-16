type TableProps = {
  headers: string[];
  children: React.ReactNode;
};

export function Table({ headers, children }: TableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#dde5ef] bg-white shadow-sm">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-[#eef5fd] text-[#003d73]">
          <tr>
            {headers.map((header) => (
              <th key={header} className="px-4 py-3 font-semibold">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#eef3fa]">{children}</tbody>
      </table>
    </div>
  );
}
