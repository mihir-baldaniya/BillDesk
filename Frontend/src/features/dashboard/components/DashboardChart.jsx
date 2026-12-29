import { useState } from "react";
import { FiBarChart2 } from "react-icons/fi";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer, } from "recharts";
import { getDateRange } from "../utils/dashboardDateRange";
import { formatDashboardCurrency, } from "../utils/dashboardCurrency";
import "../styles/DashboardChart.css";

// Prepare Monthly Chart Data
function getChartData(monthlySales, monthlyPayments, dateRange, currency) {
  const start = new Date(`${dateRange.from}T00:00:00Z`);
  const end = new Date(`${dateRange.to}T00:00:00Z`);

  // Calculate Number of Months
  const totalMonths =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    end.getUTCMonth() -
    start.getUTCMonth() +
    1;

  // Limit Chart Size
  if (!Number.isInteger(totalMonths)) return [];
  if (totalMonths < 1 || totalMonths > 120) return [];

  // Prepare All Months
  return Array.from({ length: totalMonths }, (_, index) => {
    const date = new Date(
      Date.UTC(
        start.getUTCFullYear(),
        start.getUTCMonth() + index,
        1,
      ),
    );

    const month = date.toISOString().slice(0, 7);

    // Find Monthly Sales
    const sales = monthlySales.find(
      (item) =>
        item.month === month &&
        item.currency === currency,
    );

    // Find Monthly Payments
    const payment = monthlyPayments.find(
      (item) =>
        item.month === month &&
        item.currency === currency,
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
    };
  });
}

function DashboardChart({
  monthlySales = [],
  monthlyPayments = [],
  dateRange = getDateRange("this-year"),
  currency = "INR",
}) {
  // Selected Currency
  const [selectedCurrency, setSelectedCurrency] = useState(currency);

  // Available Currencies
  const currencyOptions = [
    ...new Set([
      currency,
      ...monthlySales.map((item) => item.currency),
      ...monthlyPayments.map((item) => item.currency),
    ]),
  ];

  // Active Currency
  const activeCurrency = currencyOptions.includes(selectedCurrency)
    ? selectedCurrency
    : currency;

  // Monthly Chart Data
  const chartData = getChartData(
    monthlySales,
    monthlyPayments,
    dateRange,
    activeCurrency,
  );

  // Format Chart Amount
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
            <h3>Sales & Payments</h3>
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
              {/* Chart Grid */}
              <CartesianGrid
                stroke="#e2e8f0"
                strokeDasharray="4 4"
                vertical={false}
              />

              {/* Month Axis */}
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{
                  fill: "#64748b",
                  fontSize: 12,
                }}
              />

              {/* Amount Axis */}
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

              {/* Hover Information */}
              <Tooltip
                formatter={formatAmount}
                cursor={{
                  fill: "#edf4f8",
                }}
                contentStyle={{
                  background: "#ffffff",
                  border: "1px solid #dce6ed",
                  borderRadius: "10px",
                  fontSize: "13px",
                }}
              />

              {/* Chart Legend */}
              <Legend iconType="circle" />

              {/* Invoiced Sales */}
              <Bar
                dataKey="sales"
                name="Invoiced Amount"
                fill="#071e39"
                radius={[5, 5, 0, 0]}
                maxBarSize={30}
              />

              {/* Received Payments */}
              <Bar
                dataKey="received"
                name="Received Payments"
                fill="#7ca9c2"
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