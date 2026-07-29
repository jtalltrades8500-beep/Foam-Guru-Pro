import { createFileRoute, useParams } from "@tanstack/react-router";
import { useStore } from "@/lib/store";
import { PrintPage, PrintHeader } from "@/components/print-page";
import { fmtMoney, fmtNum } from "@/lib/calc";

export const Route = createFileRoute("/print/estimate/$id")({
  head: () => ({ meta: [{ title: "Estimate — Foam Guru" }, { name: "robots", content: "noindex" }] }),
  component: EstimatePrint,
});

function EstimatePrint() {
  const { id } = useParams({ from: "/print/estimate/$id" });
  const { state } = useStore();
  const est = state.estimates.find((e) => e.code === id || e.id === id);
  if (!est) {
    return <PrintPage title="Estimate"><div className="p-6 text-sm">Estimate not found: {id}</div></PrintPage>;
  }
  const cust = state.customers.find((c) => c.id === est.customerId);
  const product = state.products.find((p) => p.id === est.productId);
  const totalBf = est.areas.reduce((a, x) => a + x.lengthFt * x.widthFt * x.thicknessIn, 0);
  const material = product ? (totalBf / product.theoreticalBfPerSet) * product.costPerSet : 0;
  const labor = totalBf * est.laborRatePerBf;
  const overhead = (material + labor) * (est.overheadPct / 100);
  const subtotal = material + labor + overhead;
  const priceBeforeTax = subtotal / (1 - est.marginPct / 100);
  const tax = priceBeforeTax * (est.taxPct / 100);
  const total = priceBeforeTax + tax;

  return (
    <PrintPage title={`Estimate ${est.code}`}>
      <PrintHeader
        company={state.company}
        subtitle="Estimate"
        meta={<><div>#{est.code}</div><div>{new Date(est.createdAt).toLocaleDateString()}</div><div>Valid 30 days</div></>}
      />

      <section className="mt-5">
        <div className="text-[10px] uppercase tracking-wider text-neutral-500">Prepared For</div>
        <div className="font-bold">{cust?.name ?? "—"}</div>
        <div className="text-xs text-neutral-700">{cust?.address}</div>
        <div className="text-xs text-neutral-700">{cust?.phone}{cust?.email ? ` · ${cust.email}` : ""}</div>
      </section>

      <section className="mt-5">
        <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Scope</div>
        <table className="w-full text-sm border border-neutral-300">
          <thead className="bg-neutral-100 text-xs">
            <tr>
              <th className="px-2 py-1.5 text-left">Area</th>
              <th className="px-2 py-1.5 text-right">L (ft)</th>
              <th className="px-2 py-1.5 text-right">W (ft)</th>
              <th className="px-2 py-1.5 text-right">Thickness (in)</th>
              <th className="px-2 py-1.5 text-right">Board Feet</th>
            </tr>
          </thead>
          <tbody>
            {est.areas.map((a, i) => (
              <tr key={i} className="border-t border-neutral-200">
                <td className="px-2 py-1.5">{a.name}</td>
                <td className="px-2 py-1.5 text-right">{a.lengthFt}</td>
                <td className="px-2 py-1.5 text-right">{a.widthFt}</td>
                <td className="px-2 py-1.5 text-right">{a.thicknessIn}</td>
                <td className="px-2 py-1.5 text-right font-semibold">{fmtNum(a.lengthFt * a.widthFt * a.thicknessIn)}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-neutral-400 bg-neutral-50 font-bold">
              <td className="px-2 py-1.5" colSpan={4}>Total board feet</td>
              <td className="px-2 py-1.5 text-right">{fmtNum(totalBf)}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="mt-5">
        <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Product</div>
        <div className="text-sm">{product?.name} · {product?.manufacturer}</div>
      </section>

      <section className="mt-5 flex justify-end">
        <table className="text-sm">
          <tbody>
            <tr><td className="pr-6 py-1 text-neutral-600">Material</td><td className="text-right">{fmtMoney(material)}</td></tr>
            <tr><td className="pr-6 py-1 text-neutral-600">Labor</td><td className="text-right">{fmtMoney(labor)}</td></tr>
            <tr><td className="pr-6 py-1 text-neutral-600">Overhead ({est.overheadPct}%)</td><td className="text-right">{fmtMoney(overhead)}</td></tr>
            <tr className="border-t border-neutral-300"><td className="pr-6 py-1 text-neutral-600">Subtotal</td><td className="text-right">{fmtMoney(subtotal)}</td></tr>
            <tr><td className="pr-6 py-1 text-neutral-600">Margin ({est.marginPct}%)</td><td className="text-right">{fmtMoney(priceBeforeTax - subtotal)}</td></tr>
            <tr><td className="pr-6 py-1 text-neutral-600">Tax ({est.taxPct}%)</td><td className="text-right">{fmtMoney(tax)}</td></tr>
            <tr className="border-t-2 border-neutral-900 text-lg font-black"><td className="pr-6 py-2">Total</td><td className="text-right">{fmtMoney(total)}</td></tr>
          </tbody>
        </table>
      </section>

      <section className="mt-8 text-xs text-neutral-700 leading-relaxed">
        <p><strong>Terms:</strong> 50% deposit due at scheduling, balance on completion. Estimate valid 30 days from date above. Price assumes standard access; extra time for confined spaces or masking billed at $85/hr.</p>
      </section>

      <section className="mt-8 grid grid-cols-2 gap-6">
        <div><div className="border-t border-neutral-400 pt-1 text-xs">Accepted by (Customer) / Date</div></div>
        <div><div className="border-t border-neutral-400 pt-1 text-xs">Authorized by / Date</div></div>
      </section>
    </PrintPage>
  );
}
