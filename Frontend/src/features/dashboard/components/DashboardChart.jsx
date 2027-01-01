// Imports
import { useState } from "react";
import { FiBarChart2 } from "react-icons/fi";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
// Components
import CustomDropdown from "../../../shared/components/CustomDropdown";
// Currency Context
import { useCurrency } from "../../../app/providers/CurrencyProvider";
// Utilities
import { getDateRange } from "../utils/dashboardDateRange";
import {
  toMajorAmount,
  convertCurrency,
  formatCurrency,
} from "../../../shared/utils/currency";
// Styles
import "../styles/DashboardChart.css";
// Prepare Chart Months
function getChartMonths(dateRange, locale) {
  const start = new Date(`${dateRange.from}T00:00:00Z`);
  const end = new Date(`${dateRange.to}T00:00:00Z`);
  const totalMonths =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    end.getUTCMonth() -
    start.getUTCMonth() +
    1;
  if (!Number.isInteger(totalMonths)) return [];
  if (totalMonths < 1 || totalMonths > 120) return [];
  return Array.from({ length: totalMonths }, (_, index) => {
    const date = new Date(
      Date.UTC(
        start.getUTCFullYear(),
        start.getUTCMonth() + index,
        1,
      ),
    );
    return {
      month: date.toISOString().slice(0, 7),
      label: date.toLocaleDateString(locale || "en-IN", {
        month: "short",
        year: "2-digit",
        timeZone: "UTC",
      }),
      sales: 0,
      received: 0,
      expenses: 0,
    };
  });
}
// Prepare Monthly Currency-Wise Chart Data
function getChartData(
  months,
  monthlySales,
  monthlyPayments,
  monthlyExpenses,
  currency,
  rates,
  convertAll = true,
) {
  const chartData = months.map((month) => ({ ...month }));
  const monthMap = new Map(
    chartData.map((item) => [item.month, item]),
  );
  const financialData = [
    {
      records: monthlySales,
      field: "totalAmount",
      target: "sales",
    },
    {
      records: monthlyPayments,
      field: "receivedAmount",
      target: "received",
    },
    {
      records: monthlyExpenses,
      field: "totalExpenses",
      target: "expenses",
    },
  ];
  for (const financial of financialData) {
    for (const item of financial.records) {
      const month = monthMap.get(item.month);
      if (!month) continue;
      if (!convertAll && item.currency !== currency) continue;
      const amount = item[financial.field] ?? 0;
      if (!Number.isSafeInteger(amount)) return null;
      if (amount === 0) continue;
      const majorAmount = toMajorAmount(amount, item.currency);
      const convertedAmount = convertCurrency(
        majorAmount,
        item.currency,
        currency,
        rates,
      );
      if (convertedAmount === null) return null;
      month[financial.target] += convertedAmount;
      if (!Number.isFinite(month[financial.target])) return null;
    }
  }
  return chartData;
}
function DashboardChart({
  monthlySales = [],
  monthlyPayments = [],
  monthlyExpenses = [],
  dateRange = getDateRange("this-year"),
  currency = "INR",
}) {
  // Global Currency Information
  const {
    displayCurrency,
    locale,
    rates,
    loadingRates,
  } = useCurrency();
  const activeCurrency = displayCurrency || currency;
  // Original Currency Selection
  const [selectedCurrency, setSelectedCurrency] = useState("");
  // Available Original Currencies
  const currencyOptions = [
    ...new Set([
      ...monthlySales.map((item) => item.currency),
      ...monthlyPayments.map((item) => item.currency),
      ...monthlyExpenses.map((item) => item.currency),
    ]),
  ];
  if (currencyOptions.length === 0) {
    currencyOptions.push(activeCurrency);
  }
  const fallbackCurrency = currencyOptions.includes(selectedCurrency)
    ? selectedCurrency
    : currencyOptions.includes(activeCurrency)
      ? activeCurrency
      : currencyOptions[0];
  const requiresConversion = currencyOptions.some(
    (code) => code !== activeCurrency,
  );
  // Prepare Monthly Chart Data
  const months = getChartMonths(dateRange, locale);
  const convertedData = getChartData(
    months,
    monthlySales,
    monthlyPayments,
    monthlyExpenses,
    activeCurrency,
    rates,
  );
  const conversionAvailable = convertedData !== null;
  const chartCurrency = conversionAvailable
    ? activeCurrency
    : fallbackCurrency;
  // Preserve Original Currency When Conversion Fails
  const chartData = conversionAvailable
    ? convertedData
    : getChartData(
        months,
        monthlySales,
        monthlyPayments,
        monthlyExpenses,
        fallbackCurrency,
        {},
        false,
      );
  // Format Chart Amount
  function formatAmount(value) {
    return formatCurrency(
      value,
      chartCurrency,
      locale || "en-IN",
    );
  }
  // Frontend UI
  return (
    <>
      <section className="dashboard-chart">
        {/* Chart Header */}
        <header className="dashboard-chart-header">
          <div className="dashboard-chart-heading">
            <div className="dashboard-chart-icon">
              <FiBarChart2 aria-hidden="true" />
            </div>
            <div>
              <h3>Sales, Payments & Expenses</h3>
              <p>Monthly business performance</p>
            </div>
          </div>
          {/* Original Currency Selector */}
          {!conversionAvailable && currencyOptions.length > 1 ? (
            <CustomDropdown
              label="Chart currency"
              value={fallbackCurrency}
              options={currencyOptions.map((code) => ({
                value: code,
                label: code,
              }))}
              onChange={setSelectedCurrency}
            />
          ) : (
            <span className="dashboard-chart-currency">
              {chartCurrency}
            </span>
          )}
        </header>
        {/* Currency Conversion Status */}
        {requiresConversion && !conversionAvailable && (
          <p className="dashboard-data-notice" role="status">
            {loadingRates
              ? "Updating exchange rates..."
              : "Exchange rates are unavailable. Showing original currency amounts."}
          </p>
        )}
        {requiresConversion && conversionAvailable && (
          <p className="dashboard-data-notice">
            Amounts are estimated in {activeCurrency} using available exchange rates.
          </p>
        )}
        {/* Monthly Chart */}
        {chartData && chartData.length > 0 ? (
          <div className="dashboard-chart-content">
            <ResponsiveContainer width="100%" height={320}>
              <BarChart
                data={chartData}
                margin={{
                  top: 15,
                  right: 10,
                  bottom: 10,
                  left: 10,
                }}
                accessibilityLayer
              >
                <CartesianGrid
                  stroke="#e2e8f0"
                  strokeDasharray="4 4"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: "#64748b",
                    fontSize: 12,
                  }}
                />
                <YAxis
                  width={90}
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: "#64748b",
                    fontSize: 11,
                  }}
                  tickFormatter={formatAmount}
                />
                <Tooltip
                  formatter={formatAmount}
                  cursor={{ fill: "#edf4f8" }}
                  contentStyle={{
                    background: "#ffffff",
                    border: "1px solid #dce6ed",
                    borderRadius: "10px",
                    fontSize: "13px",
                  }}
                />
                <Legend iconType="circle" />
                <Bar
                  dataKey="sales"
                  name="Invoiced Amount"
                  fill="#071e39"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={30}
                />
                <Bar
                  dataKey="received"
                  name="Received Payments"
                  fill="#7ca9c2"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={30}
                />
                <Bar
                  dataKey="expenses"
                  name="Total Expenses"
                  fill="#64748b"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={30}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="dashboard-chart-empty">
            <FiBarChart2 size={32} aria-hidden="true" />
            <p>
              {chartData === null
                ? "Unable to display chart amounts."
                : "Select a valid date range of up to 120 months."}
            </p>
          </div>
        )}
      </section>
    </>
  );
}
export default DashboardChart;