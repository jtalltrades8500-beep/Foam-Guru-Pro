import { createFileRoute, useParams } from "@tanstack/react-router";
import { useStore } from "@/lib/store";
import { PrintPage, PrintHeader } from "@/components/print-page";
import {
  areaBoardFeet,
  areaSquareFeet,
  describeEstimateArea,
  fmtMoney,
  fmtNum,
} from "@/lib/calc";

export const Route = createFileRoute("/print/estimate/$id")({
  head: () => ({
    meta: [
      { title: "Estimate — Foam Guru" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EstimatePrint,
});

function EstimatePrint() {
  const { id } = useParams({ from: "/print/estimate/$id" });
  const { state } = useStore();
  const est = state.estimates.find(
    (estimate) => estimate.code === id || estimate.id === id,
  );

  if (!est) {
    return (
      <PrintPage title="Estimate">
        <div className="p-6 text-sm">Estimate not found: {id}</div>
      </PrintPage>
    );
  }

  const customer = state.customers.find((item) => item.id === est.customerId);
  const product = state.products.find((item) => item.id === est.productId);
  const totalSqFt = est.areas.reduce(
    (sum, area) => sum + areaSquareFeet(area),
    0,
  );
  const totalBf = est.areas.reduce((sum, area) => sum + areaBoardFeet(area), 0);
  const taxRate = Math.max(0, est.taxPct ?? 0) / 100;
  const priceBeforeTax = est.total / (1 + taxRate);
  const tax = est.total - priceBeforeTax;
  const discountRate = Math.min(100, Math.max(0, est.discountPct ?? 0)) / 100;
  const servicePrice =
    discountRate < 1 ? priceBeforeTax / (1 - discountRate) : priceBeforeTax;
  const discount = Math.max(0, servicePrice - priceBeforeTax);

  return (
    <PrintPage title={`Estimate ${est.code}`}>
      <PrintHeader
        company={state.company}
        subtitle="Spray Foam Estimate"
        meta={
          <>
            <div>#{est.code}</div>
            <div>{new Date(est.createdAt).toLocaleDateString()}</div>
            <div>Valid 30 days</div>
          </>
        }
      />

      <section className="mt-5">
        <div className="text-[10px] uppercase tracking-wider text-neutral-500">
          Prepared For
        </div>
        <div className="font-bold">{customer?.name ?? "—"}</div>
        <div className="text-xs text-neutral-700">{customer?.address}</div>
        <div className="text-xs text-neutral-700">
          {customer?.phone}
          {customer?.email ? ` · ${customer.email}` : ""}
        </div>
      </section>

      <section className="mt-5">
        <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1">
          Scope of work
        </div>
        <table className="w-full text-sm border border-neutral-300">
          <thead className="bg-neutral-100 text-xs">
            <tr>
              <th className="px-2 py-1.5 text-left">Area and measurement</th>
              <th className="px-2 py-1.5 text-right">Net sq ft</th>
              <th className="px-2 py-1.5 text-right">Thickness</th>
              <th className="px-2 py-1.5 text-right">Board feet</th>
            </tr>
          </thead>
          <tbody>
            {est.areas.map((area, index) => (
              <tr key={index} className="border-t border-neutral-200 align-top">
                <td className="px-2 py-1.5">
                  <div className="font-semibold">{area.name}</div>
                  <div className="text-[10px] text-neutral-600">
                    {describeEstimateArea(area)}
                  </div>
                </td>
                <td className="px-2 py-1.5 text-right">
                  {fmtNum(areaSquareFeet(area), 1)}
                </td>
                <td className="px-2 py-1.5 text-right">
                  {fmtNum(area.thicknessIn, 1)} in
                </td>
                <td className="px-2 py-1.5 text-right font-semibold">
                  {fmtNum(areaBoardFeet(area))}
                </td>
              </tr>
            ))}
            <tr className="border-t-2 border-neutral-400 bg-neutral-50 font-bold">
              <td className="px-2 py-1.5">Project total</td>
              <td className="px-2 py-1.5 text-right">{fmtNum(totalSqFt, 1)}</td>
              <td className="px-2 py-1.5" />
              <td className="px-2 py-1.5 text-right">{fmtNum(totalBf)}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="mt-5">
        <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1">
          Foam system
        </div>
        <div className="text-sm">
          {product?.name} · {product?.manufacturer} · {product?.type}
        </div>
      </section>

      <section className="mt-5 flex justify-end">
        <table className="text-sm min-w-64">
          <tbody>
            <tr>
              <td className="pr-6 py-1 text-neutral-600">
                Spray foam installation
              </td>
              <td className="text-right">{fmtMoney(servicePrice)}</td>
            </tr>
            {discount > 0 && (
              <tr>
                <td className="pr-6 py-1 text-neutral-600">
                  Discount ({est.discountPct}%)
                </td>
                <td className="text-right">−{fmtMoney(discount)}</td>
              </tr>
            )}
            <tr className="border-t border-neutral-300">
              <td className="pr-6 py-1 text-neutral-600">Subtotal</td>
              <td className="text-right">{fmtMoney(priceBeforeTax)}</td>
            </tr>
            <tr>
              <td className="pr-6 py-1 text-neutral-600">
                Tax ({est.taxPct}%)
              </td>
              <td className="text-right">{fmtMoney(tax)}</td>
            </tr>
            <tr className="border-t-2 border-neutral-900 text-lg font-black">
              <td className="pr-6 py-2">Total</td>
              <td className="text-right">{fmtMoney(est.total)}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="mt-8 text-xs text-neutral-700 leading-relaxed">
        <p>
          <strong>Terms:</strong> 50% deposit due at scheduling, balance on
          completion. Estimate valid 30 days from the date above. Price assumes
          standard access. Changes to measurements, substrate condition, access,
          or requested scope may require written approval of an updated price.
        </p>
      </section>

      <section className="mt-8 grid grid-cols-2 gap-6">
        <div>
          <div className="border-t border-neutral-400 pt-1 text-xs">
            Accepted by (Customer) / Date
          </div>
        </div>
        <div>
          <div className="border-t border-neutral-400 pt-1 text-xs">
            Authorized by / Date
          </div>
        </div>
      </section>
    </PrintPage>
  );
}
