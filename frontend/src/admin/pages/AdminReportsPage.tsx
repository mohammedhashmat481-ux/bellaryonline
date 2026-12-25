import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Download,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { adminApi } from '../../lib/api';
import { Button, formatInr } from '../../components/ui/DesignPrimitives';
import { navigateAdmin } from '../adminRouter';
import { PageHeader, useAdminToast } from '../components/AdminUI';

type ReportPeriod = 'daily' | 'monthly' | 'annual';

interface BreakdownRow {
  key: string;
  label: string;
  ordersCount: number;
  bookingsCount: number;
  productRevenue: number;
  deliveryCollected: number;
  serviceRevenue: number;
  grossRevenue: number;
  cogs: number;
  refunds: number;
  netProfit: number;
  marginPct: number;
}

interface ProductProfitRow {
  productId: string;
  name: string;
  sku: string;
  unitsSold: number;
  revenue: number;
  cogs: number;
  profit: number;
  marginPct: number;
  hasCost: boolean;
}

interface ProfitLossResponse {
  period: ReportPeriod;
  date: string;
  label: string;
  summary: {
    ordersCount: number;
    bookingsCount: number;
    productRevenue: number;
    deliveryCollected: number;
    serviceRevenue: number;
    grossRevenue: number;
    cogs: number;
    refunds: number;
    netProfit: number;
    marginPct: number;
    isProfit: boolean;
    totalUnitsSold: number;
    itemsWithCost: number;
    costCoveragePct: number;
  };
  breakdown: BreakdownRow[];
  productBreakdown: ProductProfitRow[];
}

function defaultDateForPeriod(period: ReportPeriod): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  if (period === 'daily') return `${y}-${m}-${d}`;
  if (period === 'monthly') return `${y}-${m}`;
  return String(y);
}

export const AdminReportsPage: React.FC = () => {
  const { toast } = useAdminToast();
  const [period, setPeriod] = useState<ReportPeriod>('monthly');
  const [dateValue, setDateValue] = useState<string>(() => defaultDateForPeriod('monthly'));
  const [data, setData] = useState<ProfitLossResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const handlePeriodChange = (next: ReportPeriod) => {
    setPeriod(next);
    setDateValue(defaultDateForPeriod(next));
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ period, date: dateValue });
      const res = await adminApi.get<ProfitLossResponse>(
        `/admin/reports/profit-loss?${qs.toString()}`
      );
      setData(res);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [period, dateValue, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const exportCsv = () => {
    if (!data) return;
    const headers = [
      'Period',
      'Orders',
      'Bookings',
      'Product Sales (INR)',
      'Delivery (INR)',
      'Services (INR)',
      'Gross Revenue (INR)',
      'Cost of Goods (INR)',
      'Refunds (INR)',
      'Net Profit/Loss (INR)',
      'Margin %',
    ];
    const rows = data.breakdown.map((r) => [
      r.label,
      r.ordersCount,
      r.bookingsCount,
      r.productRevenue,
      r.deliveryCollected,
      r.serviceRevenue,
      r.grossRevenue,
      r.cogs,
      r.refunds,
      r.netProfit,
      `${r.marginPct}%`,
    ]);
    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bellarynow-profit-loss-${data.period}-${data.date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 6 }, (_, i) => String(currentYear - i));

  const maxChartVal = data
    ? Math.max(
        1,
        ...data.breakdown.map((r) => Math.max(r.grossRevenue, Math.abs(r.netProfit)))
      )
    : 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profit & Loss Reports"
        subtitle="Track daily, monthly, and annual revenue, cost of goods, refunds, and net profit or loss."
        actions={
          <Button variant="secondary" onClick={exportCsv} disabled={!data}>
            <Download size={15} />
            Export CSV
          </Button>
        }
      />

      {/* Period Filter Controls: Daily | Monthly | Annual */}
      <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div className="inline-flex rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] p-1 self-start">
          {(
            [
              { key: 'daily', label: 'Daily Report' },
              { key: 'monthly', label: 'Monthly Report' },
              { key: 'annual', label: 'Annual Report' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handlePeriodChange(tab.key)}
              className={`px-4 py-2 rounded-[8px] text-xs sm:text-sm font-bold cursor-pointer transition-all ${
                period === tab.key
                  ? 'bg-[#14213D] text-white shadow-xs'
                  : 'text-[#5B6372] hover:text-[#14213D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5B6372]">
            {period === 'daily'
              ? 'Select Date:'
              : period === 'monthly'
              ? 'Select Month:'
              : 'Select Year:'}
          </span>
          {period === 'daily' && (
            <input
              type="date"
              value={dateValue}
              onChange={(e) => setDateValue(e.target.value)}
              className="h-10 px-3 rounded-[9px] border border-[#E5E1D8] bg-white text-sm font-semibold text-[#14213D]"
            />
          )}
          {period === 'monthly' && (
            <input
              type="month"
              value={dateValue}
              onChange={(e) => setDateValue(e.target.value)}
              className="h-10 px-3 rounded-[9px] border border-[#E5E1D8] bg-white text-sm font-semibold text-[#14213D]"
            />
          )}
          {period === 'annual' && (
            <select
              value={dateValue}
              onChange={(e) => setDateValue(e.target.value)}
              className="h-10 px-3 rounded-[9px] border border-[#E5E1D8] bg-white text-sm font-semibold text-[#14213D]"
            >
              {yearOptions.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {loading || !data ? (
        <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-8 text-center text-sm text-[#5B6372]">
          Calculating {period} profit &amp; loss report...
        </div>
      ) : (
        <>
          {/* Missing Cost Price Notice */}
          {data.summary.totalUnitsSold > 0 && data.summary.costCoveragePct < 100 && (
            <div className="rounded-[12px] border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-sm text-[#14213D]">
                <AlertCircle size={18} className="text-[#B45309] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">
                    Cost Price set for {data.summary.itemsWithCost} of {data.summary.totalUnitsSold} sold units ({data.summary.costCoveragePct}%).
                  </span>{' '}
                  Set purchase/cost prices in Stock so your profit &amp; loss numbers are 100% exact.
                </div>
              </div>
              <Button
                variant="secondary"
                className="shrink-0 !min-h-[34px] !py-1.5 !px-3 !text-xs"
                onClick={() => navigateAdmin('/admin/stock')}
              >
                Set Cost Prices in Stock →
              </Button>
            </div>
          )}

          {/* Profit / Loss Hero Banner + KPIs */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div
              className={`lg:col-span-5 rounded-[12px] border border-[#E5E1D8] p-6 border-l-4 shadow-2xs ${
                data.summary.isProfit
                  ? 'border-l-[#137A46] bg-gradient-to-br from-[#F0FDF4] to-white'
                  : 'border-l-[#C62828] bg-gradient-to-br from-[#FEF2F2] to-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5B6372]">
                  {data.label} • Net {data.summary.isProfit ? 'Profit' : 'Loss'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    data.summary.isProfit
                      ? 'bg-[#137A46]/10 text-[#137A46]'
                      : 'bg-[#C62828]/10 text-[#C62828]'
                  }`}
                >
                  {data.summary.isProfit ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                  {data.summary.marginPct}% Margin
                </span>
              </div>

              <div
                className={`font-heading font-extrabold text-3xl sm:text-4xl mt-3 tabular-nums ${
                  data.summary.isProfit ? 'text-[#137A46]' : 'text-[#C62828]'
                }`}
              >
                {data.summary.netProfit < 0 ? '-' : ''}
                {formatInr(Math.abs(data.summary.netProfit))}
              </div>

              <p className="text-xs text-[#5B6372] mt-2">
                Net Profit = Gross Revenue ({formatInr(data.summary.grossRevenue)}) − Cost of Goods (
                {formatInr(data.summary.cogs)}) − Refunds ({formatInr(data.summary.refunds)})
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 shadow-2xs">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B6372]">
                  Gross Revenue
                </div>
                <div className="font-heading font-extrabold text-xl text-[#14213D] mt-1 tabular-nums">
                  {formatInr(data.summary.grossRevenue)}
                </div>
                <div className="text-xs text-[#5B6372] mt-1">
                  {data.summary.ordersCount} orders • {data.summary.bookingsCount} bookings
                </div>
              </div>

              <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 shadow-2xs">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B6372]">
                  Cost of Goods (COGS)
                </div>
                <div className="font-heading font-extrabold text-xl text-[#B45309] mt-1 tabular-nums">
                  {formatInr(data.summary.cogs)}
                </div>
                <div className="text-xs text-[#5B6372] mt-1">
                  {data.summary.totalUnitsSold} units sold
                </div>
              </div>

              <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 shadow-2xs">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B6372]">
                  Refunds / Returns
                </div>
                <div className="font-heading font-extrabold text-xl text-[#C62828] mt-1 tabular-nums">
                  {formatInr(data.summary.refunds)}
                </div>
                <div className="text-xs text-[#5B6372] mt-1">Approved &amp; refunded</div>
              </div>

              <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 shadow-2xs">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B6372]">
                  Product Sales
                </div>
                <div className="font-heading font-extrabold text-lg text-[#14213D] mt-1 tabular-nums">
                  {formatInr(data.summary.productRevenue)}
                </div>
              </div>

              <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 shadow-2xs">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B6372]">
                  Delivery Collected
                </div>
                <div className="font-heading font-extrabold text-lg text-[#14213D] mt-1 tabular-nums">
                  {formatInr(data.summary.deliveryCollected)}
                </div>
              </div>

              <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 shadow-2xs">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B6372]">
                  Service Bookings
                </div>
                <div className="font-heading font-extrabold text-lg text-[#14213D] mt-1 tabular-nums">
                  {formatInr(data.summary.serviceRevenue)}
                </div>
              </div>
            </div>
          </div>

          {/* Visual Bar Chart */}
          <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 size={18} className="text-[#0284C7]" />
                <h2 className="font-heading font-bold text-base text-[#14213D]">
                  Revenue vs Net Profit / Loss ({data.label})
                </h2>
              </div>
              <div className="flex items-center gap-4 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-[#0284C7]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#0EA5E9]" /> Revenue
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#137A46]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#137A46]" /> Profit
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#C62828]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#C62828]" /> Loss
                </span>
              </div>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="min-w-[540px] flex items-end gap-2 h-44 pt-4 border-b border-[#E5E1D8]">
                {data.breakdown.map((row) => {
                  const revH = Math.round((row.grossRevenue / maxChartVal) * 100);
                  const profH = Math.round((Math.abs(row.netProfit) / maxChartVal) * 100);
                  return (
                    <div
                      key={row.key}
                      className="flex-1 min-w-[20px] flex flex-col items-center gap-1 group"
                      title={`${row.label}: Revenue ${formatInr(row.grossRevenue)} | Net ${
                        row.netProfit >= 0 ? 'Profit' : 'Loss'
                      } ${formatInr(Math.abs(row.netProfit))}`}
                    >
                      <div className="w-full flex items-end justify-center gap-1 h-32">
                        <div
                          style={{ height: `${Math.max(row.grossRevenue > 0 ? 4 : 0, revH)}%` }}
                          className="w-2.5 sm:w-3 rounded-t bg-[#38BDF8] group-hover:bg-[#0284C7] transition-all"
                        />
                        <div
                          style={{ height: `${Math.max(row.netProfit !== 0 ? 4 : 0, profH)}%` }}
                          className={`w-2.5 sm:w-3 rounded-t transition-all ${
                            row.netProfit >= 0 ? 'bg-[#137A46]' : 'bg-[#C62828]'
                          }`}
                        />
                      </div>
                      <span className="text-[10px] text-[#5B6372] truncate max-w-full">
                        {period === 'monthly' ? row.label.slice(0, 2) : row.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Breakdown Table */}
          <div className="bg-white rounded-[12px] border border-[#E5E1D8] overflow-hidden shadow-2xs">
            <div className="p-4 border-b border-[#E5E1D8] flex items-center justify-between">
              <h2 className="font-heading font-bold text-base text-[#14213D]">
                {period === 'daily'
                  ? 'Time-of-Day Breakdown'
                  : period === 'monthly'
                  ? 'Day-by-Day Breakdown'
                  : 'Month-by-Month Breakdown'}
              </h2>
              <span className="text-xs text-[#5B6372]">{data.label}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#FAF8F5] border-b border-[#E5E1D8] text-left text-[11px] font-bold uppercase tracking-wider text-[#5B6372]">
                  <tr>
                    <th className="py-3 px-4">Period</th>
                    <th className="py-3 px-3">Orders</th>
                    <th className="py-3 px-3">Gross Revenue</th>
                    <th className="py-3 px-3">COGS</th>
                    <th className="py-3 px-3">Refunds</th>
                    <th className="py-3 px-3">Net Profit / Loss</th>
                    <th className="py-3 px-4 text-right">Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE3]">
                  {data.breakdown.map((row) => (
                    <tr key={row.key} className="hover:bg-[#FAF8F5]/60">
                      <td className="py-2.5 px-4 font-semibold text-[#14213D]">{row.label}</td>
                      <td className="py-2.5 px-3 tabular-nums text-[#5B6372]">
                        {row.ordersCount}
                        {row.bookingsCount > 0 ? ` (+${row.bookingsCount} svc)` : ''}
                      </td>
                      <td className="py-2.5 px-3 tabular-nums font-semibold text-[#14213D]">
                        {formatInr(row.grossRevenue)}
                      </td>
                      <td className="py-2.5 px-3 tabular-nums text-[#B45309]">
                        {formatInr(row.cogs)}
                      </td>
                      <td className="py-2.5 px-3 tabular-nums text-[#C62828]">
                        {formatInr(row.refunds)}
                      </td>
                      <td
                        className={`py-2.5 px-3 tabular-nums font-bold ${
                          row.netProfit >= 0 ? 'text-[#137A46]' : 'text-[#C62828]'
                        }`}
                      >
                        {row.netProfit < 0 ? '-' : '+'}
                        {formatInr(Math.abs(row.netProfit))}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-xs font-semibold text-[#5B6372]">
                        {row.marginPct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Product-Wise Profit & Loss */}
          {data.productBreakdown.length > 0 && (
            <div className="bg-white rounded-[12px] border border-[#E5E1D8] overflow-hidden shadow-2xs">
              <div className="p-4 border-b border-[#E5E1D8]">
                <h2 className="font-heading font-bold text-base text-[#14213D]">
                  Product-Wise Profit &amp; Loss ({data.label})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#FAF8F5] border-b border-[#E5E1D8] text-left text-[11px] font-bold uppercase tracking-wider text-[#5B6372]">
                    <tr>
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-3">Units Sold</th>
                      <th className="py-3 px-3">Net Sales</th>
                      <th className="py-3 px-3">Cost (COGS)</th>
                      <th className="py-3 px-3">Profit / Loss</th>
                      <th className="py-3 px-4 text-right">Margin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0ECE3]">
                    {data.productBreakdown.map((p) => (
                      <tr key={p.productId} className="hover:bg-[#FAF8F5]/60">
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-[#14213D]">{p.name}</div>
                          <div className="text-xs text-[#5B6372]">{p.sku}</div>
                        </td>
                        <td className="py-2.5 px-3 tabular-nums font-semibold">{p.unitsSold}</td>
                        <td className="py-2.5 px-3 tabular-nums font-semibold text-[#14213D]">
                          {formatInr(p.revenue)}
                        </td>
                        <td className="py-2.5 px-3 tabular-nums text-[#B45309]">
                          {p.hasCost ? formatInr(p.cogs) : 'Not set'}
                        </td>
                        <td
                          className={`py-2.5 px-3 tabular-nums font-bold ${
                            p.profit >= 0 ? 'text-[#137A46]' : 'text-[#C62828]'
                          }`}
                        >
                          {p.profit < 0 ? '-' : '+'}
                          {formatInr(Math.abs(p.profit))}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-xs font-semibold text-[#5B6372]">
                          {p.marginPct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
