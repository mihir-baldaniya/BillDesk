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

// Utilities
import { getDateRange } from "../utils/dashboardDateRange";
import { formatDashboardCurrency } from "../utils/dashboardCurrency";

// Styles
import "../styles/DashboardChart.css";

// Prepare Monthly Chart Data
function getChartData(
  monthlySales,
  monthlyPayments,
  monthlyExpenses,
  dateRange,
  currency,
) {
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

    const month = date.toISOString().slice(0, 7);

    const sales = monthlySales.find(
      (item) => item.month === month && item.currency === currency,
    );

    const payment = monthlyPayments.find(
      (item) => item.month === month && item.currency === currency,
    );

    const expense = monthlyExpenses.find(
      (item) => item.month === month && item.currency === currency,
    );

    return {
      month,
      label: date.toLocaleDateString("en-IN", {
        month: "short",
        year: "2-digit",
        timeZone: "UTC",
      }),
      sales: sales?.totalAmount ?? 0,
      received: payment?.receivedAmount ?? 0,
      expenses: expense?.totalExpenses ?? 0,
    };
  });
}

function DashboardChart({
  monthlySales = [],
  monthlyPayments = [],
  monthlyExpenses = [],
  dateRange = getDateRange("this-year"),
  currency = "INR",
}) {
  // Currency State
  const [selectedCurrency, setSelectedCurrency] = useState(currency);

  // Available Currencies
  const currencyOptions = [
    ...new Set([
      currency,
      ...monthlySales.map((item) => item.currency),
      ...monthlyPayments.map((item) => item.currency),
      ...monthlyExpenses.map((item) => item.currency),
    ]),
  ];

  const activeCurrency = currencyOptions.includes(selectedCurrency)
    ? selectedCurrency
    : currency;

  // Monthly Chart Data
  const chartData = getChartData(
    monthlySales,
    monthlyPayments,
    monthlyExpenses,
    dateRange,
    activeCurrency,
  );

  // Format Amount
  function formatAmount(value) {
    return formatDashboardCurrency(value, activeCurrency);
  }

  return (
    <section className="dashboard-chart">
      {/* Chart Header */}
      <header className="dashboard-chart-header">
        <div className="dashboard-chart-heading">
          <div className="dashboard-chart-icon">
            <FiBarChart2 />
          </div>

          <div>
            <h3>Sales, Payments & Expenses</h3>
            <p>Monthly business performance</p>
          </div>
        </div>

        {/* Currency Selector */}
        {currencyOptions.length > 1 ? (
          <select
            className="dashboard-chart-currency"
            aria-label="Chart currency"
            value={activeCurrency}
            onChange={(event) =>
              setSelectedCurrency(event.target.value)
            }
          >
            {currencyOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        ) : null}
      </header>

      {/* Monthly Chart */}
      {chartData.length > 0 ? (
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
          <FiBarChart2 size={32} />

          <p>Select a valid date range of up to 120 months.</p>
        </div>
      )}
    </section>
  );
}

export default DashboardChart;