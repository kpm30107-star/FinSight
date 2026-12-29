import {
    Area,
    Bar,
    BarChart,
    CartesianGrid,
    ComposedChart,
    Legend,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import "./FinancialCharts.css";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
});

function formatCurrency(value) {
    return currencyFormatter.format(Number(value) || 0);
}

function formatMonth(month) {
    const date = new Date(`${month}-01T00:00:00`);
    return Number.isNaN(date.getTime())
        ? month
        : new Intl.DateTimeFormat("en-IN", {
            month: "short",
            year: "2-digit",
        }).format(date);
}

function ChartTooltip({ active, payload, label }) {
    if (!active || !payload?.length) {
        return null;
    }

    return (
        <div className="financial-chart-tooltip">
            {label && <strong>{formatMonth(label)}</strong>}
            {payload.map((item) => (
                <p key={item.dataKey} style={{ color: item.color || item.fill }}>
                    <span>{item.name || item.dataKey}</span>
                    <strong>{formatCurrency(item.value)}</strong>
                </p>
            ))}
        </div>
    );
}

function ChartPanel({ title, description, children, className = "" }) {
    return (
        <section className={`financial-chart-panel ${className}`}>
            <div className="financial-chart-heading">
                <h3>{title}</h3>
                <p>{description}</p>
            </div>
            {children}
        </section>
    );
}

function FinancialCharts({ report }) {
    const profitability = report?.profitability || {};
    const monthlyBreakdown = Array.isArray(report?.monthly_breakdown)
        ? report.monthly_breakdown
        : [];
    const hasMonthlyRevenueAndExpenses =
        monthlyBreakdown.length > 0 &&
        monthlyBreakdown.every(
            (month) =>
                typeof month.monthly_revenue === "number" &&
                Number.isFinite(month.monthly_revenue) &&
                typeof month.monthly_expenses === "number" &&
                Number.isFinite(month.monthly_expenses)
        );
    const expenseItems = [
        ["Cost of goods sold", profitability.cost_of_goods_sold],
        ["Operating expenses", profitability.operating_expenses],
        ["Interest", profitability.interest_expense],
        ["Taxes", profitability.tax_expense],
    ].filter(([, value]) => typeof value === "number" && Number.isFinite(value));

    const profitabilityItems = [
        ["Gross profit", profitability.gross_profit],
        ["Operating profit", profitability.operating_profit],
        ["Estimated net profit", profitability.estimated_net_profit],
    ]
        .filter(([, value]) => typeof value === "number" && Number.isFinite(value))
        .map(([name, value]) => ({ name, amount: value }));

    return (
        <section className="financial-charts" aria-label="Financial analysis charts">
            <div className="financial-charts-intro">
                <div>
                    <p className="eyebrow">VISUAL ANALYSIS</p>
                    <h2>Financial performance</h2>
                </div>
                <p>Charts are based on the uploaded transactions and backend analysis.</p>
            </div>

            <div className="financial-chart-grid">
                <ChartPanel
                    title="Revenue vs expenses"
                    description="Monthly sales revenue compared with categorized expenses."
                >
                    {hasMonthlyRevenueAndExpenses ? (
                        <div className="financial-chart-container">
                            <ResponsiveContainer width="100%" height="100%">
                                <ComposedChart
                                    data={monthlyBreakdown}
                                    margin={{ top: 8, right: 12, bottom: 0, left: 4 }}
                                >
                                    <CartesianGrid stroke="#edf1ef" vertical={false} />
                                    <XAxis
                                        dataKey="month"
                                        tickFormatter={formatMonth}
                                        tick={{ fill: "#82918b", fontSize: 10 }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <YAxis
                                        tickFormatter={(value) => formatCurrency(value)}
                                        tick={{ fill: "#82918b", fontSize: 10 }}
                                        axisLine={false}
                                        tickLine={false}
                                        width={76}
                                    />
                                    <Tooltip content={<ChartTooltip />} />
                                    <Legend
                                        verticalAlign="bottom"
                                        height={30}
                                        wrapperStyle={{ fontSize: 11, color: "#65766e" }}
                                    />
                                    <Bar
                                        dataKey="monthly_revenue"
                                        name="Revenue"
                                        fill="#4c9870"
                                        radius={[4, 4, 0, 0]}
                                    />
                                    <Bar
                                        dataKey="monthly_expenses"
                                        name="Expenses"
                                        fill="#d5866d"
                                        radius={[4, 4, 0, 0]}
                                    />
                                </ComposedChart>
                            </ResponsiveContainer>
                            <p className="financial-chart-note">
                                Revenue includes transactions categorized as sales revenue.
                                Expenses include categorized COGS, operating expenses,
                                interest and taxes; loan principal repayments are excluded.
                            </p>
                        </div>
                    ) : (
                        <p className="financial-chart-empty">
                            Monthly revenue and categorized expenses are not available in
                            this saved report. Re-analyse the CSV to include the monthly
                            category breakdown.
                        </p>
                    )}
                </ChartPanel>

                <ChartPanel
                    title="Expense breakdown"
                    description="Expense categories explicitly calculated in the report."
                >
                    {expenseItems.length ? (
                        <>
                            <div className="financial-chart-container">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={expenseItems.map(([name, amount]) => ({
                                            name,
                                            amount,
                                        }))}
                                        layout="vertical"
                                        margin={{ top: 4, right: 20, bottom: 4, left: 8 }}
                                    >
                                        <CartesianGrid stroke="#edf1ef" horizontal={false} />
                                        <XAxis
                                            type="number"
                                            tickFormatter={(value) => formatCurrency(value)}
                                            tick={{ fill: "#82918b", fontSize: 10 }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            type="category"
                                            dataKey="name"
                                            width={124}
                                            tick={{ fill: "#65766e", fontSize: 10 }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <Tooltip content={<ChartTooltip />} />
                                        <Bar
                                            dataKey="amount"
                                            name="Expense"
                                            fill="#5c9a78"
                                            radius={[0, 5, 5, 0]}
                                            maxBarSize={24}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                            <p className="financial-chart-note">
                                Other or uncategorized expenses are not shown: the API
                                provides net category totals, not gross debit amounts by
                                category.
                            </p>
                        </>
                    ) : (
                        <p className="financial-chart-empty">
                            Expense category values are not available in this report.
                        </p>
                    )}
                </ChartPanel>

                <ChartPanel
                    title="Cash flow trend"
                    description="Monthly inflows, outflows and net cash flow."
                >
                    {monthlyBreakdown.length ? (
                        <>
                            <div className="financial-chart-container">
                                <ResponsiveContainer width="100%" height="100%">
                                    <ComposedChart
                                        data={monthlyBreakdown}
                                        margin={{ top: 8, right: 12, bottom: 0, left: 4 }}
                                    >
                                        <CartesianGrid stroke="#edf1ef" vertical={false} />
                                        <XAxis
                                            dataKey="month"
                                            tickFormatter={formatMonth}
                                            tick={{ fill: "#82918b", fontSize: 10 }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            tickFormatter={(value) => formatCurrency(value)}
                                            tick={{ fill: "#82918b", fontSize: 10 }}
                                            axisLine={false}
                                            tickLine={false}
                                            width={76}
                                        />
                                        <Tooltip content={<ChartTooltip />} />
                                        <Legend
                                            verticalAlign="bottom"
                                            height={30}
                                            wrapperStyle={{ fontSize: 11, color: "#65766e" }}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="total_inflows"
                                            name="Inflows"
                                            stroke="#4c9870"
                                            fill="#d9eee1"
                                            fillOpacity={0.75}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="total_outflows"
                                            name="Outflows"
                                            stroke="#d5866d"
                                            fill="#f7e4dc"
                                            fillOpacity={0.55}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="net_cash_flow"
                                            name="Net cash flow"
                                            stroke="#526fa8"
                                            strokeWidth={2.5}
                                            dot={{ r: 3 }}
                                        />
                                    </ComposedChart>
                                </ResponsiveContainer>
                            </div>
                            <p className="financial-chart-note">
                                Cash flow shows all recorded credits and debits; it is not
                                the same as sales revenue and expenses.
                            </p>
                        </>
                    ) : (
                        <p className="financial-chart-empty">
                            Monthly cash flow data is not available in this report.
                        </p>
                    )}
                </ChartPanel>

                <ChartPanel
                    title="Profitability"
                    description="Profit measures returned by the financial analysis."
                >
                    {profitabilityItems.length ? (
                        <div className="financial-chart-container">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={profitabilityItems}
                                    layout="vertical"
                                    margin={{ top: 4, right: 20, bottom: 4, left: 8 }}
                                >
                                    <CartesianGrid stroke="#edf1ef" horizontal={false} />
                                    <XAxis
                                        type="number"
                                        tickFormatter={(value) => formatCurrency(value)}
                                        tick={{ fill: "#82918b", fontSize: 10 }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <YAxis
                                        type="category"
                                        dataKey="name"
                                        width={124}
                                        tick={{ fill: "#65766e", fontSize: 10 }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <Tooltip content={<ChartTooltip />} />
                                    <Bar
                                        dataKey="amount"
                                        name="Profit"
                                        fill="#5879a7"
                                        radius={[0, 5, 5, 0]}
                                        maxBarSize={27}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <p className="financial-chart-empty">
                            Profitability values are not available in this report.
                        </p>
                    )}
                </ChartPanel>
            </div>
        </section>
    );
}

export default FinancialCharts;
