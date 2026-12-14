import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  DollarSign,
  ShoppingBag,
  Package,
  AlertTriangle,
  ArrowUpRight,
  Receipt,
  CalendarDays,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const formatCurrency = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK", {
    maximumFractionDigits: 0,
  })}`;

const toDate = (value) => {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

const startOfDay = (date) => {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
};

const sameDay = (first, second) =>
  first.getFullYear() === second.getFullYear() &&
  first.getMonth() === second.getMonth() &&
  first.getDate() === second.getDate();

const getSaleAmount = (sale) =>
  Number(sale?.total ?? sale?.grandTotal ?? sale?.totalAmount ?? 0) || 0;

const getSaleCustomer = (sale) =>
  sale?.customer?.name ||
  sale?.customerName ||
  (typeof sale?.customer === "string" ? sale.customer : "") ||
  "Walk-in Customer";

const getSaleStatus = (sale) => {
  const balance =
    Number(sale?.remaining ?? sale?.balance ?? sale?.remainingBalance ?? 0) ||
    0;

  const status = String(
    sale?.status ?? sale?.paymentStatus ?? "",
  ).toLowerCase();

  if (balance <= 0 || status === "paid") return "Paid";
  if (status === "partial") return "Partial";

  return "Pending";
};

const getStockStatus = (product) => {
  const stock = Number(product?.quantity) || 0;
  const minimum = Number(product?.minStock ?? 5) || 0;

  if (stock <= 0) return "Out of Stock";
  if (stock <= minimum) return "Low Stock";

  return "In Stock";
};

const Dashboard = () => {
  // Read products from localStorage
  const [products] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("appliance-pos-products") || "[]",
      );

      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  // Read sales from localStorage
  const [sales] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("appliance-pos-sales") || "[]",
      );

      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const navigate = useNavigate();

  const [chartPeriod, setChartPeriod] = useState("week");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [recordsPerPage, setRecordsPerPage] = useState(5);

  const now = new Date();
  const today = startOfDay(now);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  // Dashboard Statistics
  const dashboardStats = useMemo(() => {
    const validSales = sales.filter((sale) => sale && typeof sale === "object");

    const todaySales = validSales
      .filter((sale) => {
        const date = toDate(sale.date ?? sale.saleDate ?? sale.createdAt);

        return date && sameDay(date, today);
      })
      .reduce((sum, sale) => sum + getSaleAmount(sale), 0);

    const monthlySales = validSales
      .filter((sale) => {
        const date = toDate(sale.date ?? sale.saleDate ?? sale.createdAt);

        return date && date >= monthStart && date <= now;
      })
      .reduce((sum, sale) => sum + getSaleAmount(sale), 0);

    const lowStock = products.filter(
      (product) => getStockStatus(product) === "Low Stock",
    ).length;

    const outOfStock = products.filter(
      (product) => getStockStatus(product) === "Out of Stock",
    ).length;

    return {
      todaySales,
      monthlySales,
      totalProducts: products.length,
      lowStock,
      outOfStock,
    };
  }, [sales, products, today, monthStart, now]);

  // Sales Chart Data
  const chartData = useMemo(() => {
    if (chartPeriod === "week") {
      return Array.from({ length: 7 }, (_, index) => {
        const date = new Date(today);

        date.setDate(today.getDate() - (6 - index));

        const total = sales.reduce((sum, sale) => {
          const saleDate = toDate(
            sale?.date ?? sale?.saleDate ?? sale?.createdAt,
          );

          return saleDate && sameDay(saleDate, date)
            ? sum + getSaleAmount(sale)
            : sum;
        }, 0);

        return {
          label: date.toLocaleDateString("en-US", {
            weekday: "short",
          }),
          sales: total,
        };
      });
    }

    const daysInMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
    ).getDate();

    return Array.from({ length: daysInMonth }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth(), index + 1);

      const total = sales.reduce((sum, sale) => {
        const saleDate = toDate(
          sale?.date ?? sale?.saleDate ?? sale?.createdAt,
        );

        return saleDate && sameDay(saleDate, date)
          ? sum + getSaleAmount(sale)
          : sum;
      }, 0);

      return {
        label: String(index + 1),
        sales: total,
      };
    });
  }, [sales, chartPeriod, today, now]);

  // Stock Summary
  const stockSummary = useMemo(() => {
    const inStock = products.filter(
      (product) => getStockStatus(product) === "In Stock",
    ).length;

    const lowStock = products.filter(
      (product) => getStockStatus(product) === "Low Stock",
    ).length;

    const outOfStock = products.filter(
      (product) => getStockStatus(product) === "Out of Stock",
    ).length;

    const total = products.length || 1;

    return [
      {
        label: "In Stock",
        count: inStock,
        color: "bg-teal-500",
        width: (inStock / total) * 100,
      },
      {
        label: "Low Stock",
        count: lowStock,
        color: "bg-orange-500",
        width: (lowStock / total) * 100,
      },
      {
        label: "Out of Stock",
        count: outOfStock,
        color: "bg-red-500",
        width: (outOfStock / total) * 100,
      },
    ];
  }, [products]);

  // Recent Sales - Sort by latest date
  const recentSales = useMemo(
    () =>
      [...sales]
        .filter((sale) => sale && typeof sale === "object")
        .sort((a, b) => {
          const dateA =
            toDate(a.date ?? a.saleDate ?? a.createdAt)?.getTime() || 0;

          const dateB =
            toDate(b.date ?? b.saleDate ?? b.createdAt)?.getTime() || 0;

          return dateB - dateA;
        }),
    [sales],
  );

  // Pagination Calculations
  const totalPages =
    recordsPerPage === "all"
      ? 1
      : Math.ceil(recentSales.length / Number(recordsPerPage));

  const safeCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));

  const startIndex =
    recordsPerPage === "all"
      ? 0
      : (safeCurrentPage - 1) * Number(recordsPerPage);

  const paginatedSales =
    recordsPerPage === "all"
      ? recentSales
      : recentSales.slice(startIndex, startIndex + Number(recordsPerPage));

  const endIndex = startIndex + paginatedSales.length;

  // Handle Records Per Page Change
  const handleRecordsChange = (value) => {
    setRecordsPerPage(value === "all" ? "all" : Number(value));
    setCurrentPage(1);
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-teal-600">
            <CalendarDays size={16} />
            Business Dashboard
          </p>

          <h1 className="text-2xl font-bold text-slate-800 md:text-3xl">
            Business Overview
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Live overview based on your sales and inventory records.
          </p>
        </div>

        <button
          onClick={() => window.location.reload()}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Dashboard Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            title: "Today's Sales",
            value: formatCurrency(dashboardStats.todaySales),
            description: "Sales recorded today",
            icon: DollarSign,
            iconClass: "bg-teal-100 text-teal-700",
          },
          {
            title: "This Month's Sales",
            value: formatCurrency(dashboardStats.monthlySales),
            description: "Month-to-date sales",
            icon: ShoppingBag,
            iconClass: "bg-blue-100 text-blue-700",
          },
          {
            title: "Total Products",
            value: dashboardStats.totalProducts.toLocaleString("en-PK"),
            description: "Products in inventory",
            icon: Package,
            iconClass: "bg-purple-100 text-purple-700",
          },
          {
            title: "Low Stock",
            value: dashboardStats.lowStock.toLocaleString("en-PK"),
            description: `${dashboardStats.outOfStock} products out of stock`,
            icon: AlertTriangle,
            iconClass: "bg-orange-100 text-orange-700",
          },
        ].map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    {card.title}
                  </p>

                  <h2 className="mt-3 text-2xl font-bold text-slate-800">
                    {card.value}
                  </h2>
                </div>

                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.iconClass}`}
                >
                  <Icon size={21} />
                </div>
              </div>

              <p className="mt-3 text-xs text-slate-500">{card.description}</p>
            </div>
          );
        })}
      </div>

      {/* Charts and Stock Summary */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Sales Overview */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-2">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Sales Overview
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Actual sales recorded in your POS
              </p>
            </div>

            <select
              value={chartPeriod}
              onChange={(event) => setChartPeriod(event.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
            >
              <option value="week">Last 7 Days</option>
              <option value="month">This Month</option>
            </select>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{
                  top: 8,
                  right: 12,
                  left: 4,
                  bottom: 4,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />

                <XAxis dataKey="label" tick={{ fontSize: 12 }} />

                <YAxis
                  width={75}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(value) =>
                    value >= 1000 ? `${Math.round(value / 1000)}k` : value
                  }
                />

                <Tooltip
                  formatter={(value) => [formatCurrency(value), "Sales"]}
                  labelFormatter={(label) =>
                    chartPeriod === "month" ? `Day ${label}` : label
                  }
                />

                <Line
                  type="monotone"
                  dataKey="sales"
                  name="Sales"
                  stroke="#0d9488"
                  strokeWidth={3}
                  dot={{ r: 3 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Stock Summary */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-800">Stock Summary</h2>

          <p className="mt-1 text-sm text-slate-500">
            Current inventory status
          </p>

          <div className="mt-8 space-y-6">
            {stockSummary.map((item) => (
              <div key={item.label}>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="text-slate-600">{item.label}</span>

                  <span className="font-semibold text-slate-800">
                    {item.count}
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${item.color}`}
                    style={{ width: `${item.width}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {dashboardStats.lowStock > 0 || dashboardStats.outOfStock > 0 ? (
            <div className="mt-8 rounded-xl border border-orange-100 bg-orange-50 p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-orange-800">
                <AlertTriangle size={16} />
                Inventory Alert
              </p>

              <p className="mt-1 text-xs leading-5 text-orange-700">
                {dashboardStats.lowStock} products are low on stock and{" "}
                {dashboardStats.outOfStock} are out of stock.
              </p>

              <button
                onClick={() => navigate("/inventory")}
                className="mt-3 text-xs font-bold text-orange-800 underline underline-offset-2"
              >
                Review inventory
              </button>
            </div>
          ) : (
            <div className="mt-8 rounded-xl border border-teal-100 bg-teal-50 p-4">
              <p className="text-sm font-bold text-teal-800">
                Inventory looks good
              </p>

              <p className="mt-1 text-xs text-teal-700">
                No products currently need stock attention.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Recent Sales */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center sm:p-6">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Recent Sales</h2>

            <p className="mt-1 text-sm text-slate-500">
              Latest customer transactions from your POS
            </p>
          </div>

          <button
            onClick={() => navigate("/sales")}
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            View Sales <ArrowUpRight size={16} />
          </button>
        </div>

        {recentSales.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Receipt className="mx-auto text-slate-300" size={36} />

            <p className="mt-3 font-semibold text-slate-700">
              No sales recorded yet
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Completed POS transactions will appear here.
            </p>
          </div>
        ) : (
          <>
            {/* Sales Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Invoice</th>
                    <th className="px-6 py-4">Customer</th>
                    <th className="px-6 py-4">Products</th>
                    <th className="px-6 py-4">Amount</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedSales.map((sale, index) => {
                    const saleDate = toDate(
                      sale.date ?? sale.saleDate ?? sale.createdAt,
                    );

                    const productNames = Array.isArray(sale.items)
                      ? sale.items
                          .map((item) => item.name)
                          .filter(Boolean)
                          .join(", ")
                      : "—";

                    const status = getSaleStatus(sale);

                    return (
                      <tr
                        key={
                          sale.id ?? sale.invoiceNumber ?? startIndex + index
                        }
                        className="border-t border-slate-100 transition hover:bg-slate-50"
                      >
                        <td className="px-6 py-4 font-semibold text-slate-700">
                          {sale.invoiceNumber ||
                            `Sale ${startIndex + index + 1}`}
                        </td>

                        <td className="px-6 py-4 text-sm text-slate-600">
                          {getSaleCustomer(sale)}
                        </td>

                        <td
                          className="max-w-[240px] truncate px-6 py-4 text-sm text-slate-600"
                          title={productNames}
                        >
                          {productNames || "—"}
                        </td>

                        <td className="px-6 py-4 font-semibold text-slate-800">
                          {formatCurrency(getSaleAmount(sale))}
                        </td>

                        <td className="px-6 py-4 text-sm text-slate-500">
                          {saleDate
                            ? saleDate.toLocaleDateString("en-PK")
                            : "—"}
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              status === "Paid"
                                ? "bg-green-100 text-green-700"
                                : status === "Partial"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-orange-100 text-orange-700"
                            }`}
                          >
                            {status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="flex flex-col gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              {/* Records Per Page */}
              <div className="flex items-center gap-3">
                <span className="whitespace-nowrap text-sm text-slate-500">
                  Rows per page:
                </span>

                <select
                  value={recordsPerPage}
                  onChange={(e) => handleRecordsChange(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-teal-500"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value="all">All</option>
                </select>

                <span className="text-sm text-slate-500">records</span>
              </div>

              {/* Showing Records */}
              <p className="whitespace-nowrap text-sm text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-700">
                  {startIndex + 1}-{endIndex}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-700">
                  {recentSales.length}
                </span>{" "}
                sales
              </p>

              {/* Page Navigation */}
              {recordsPerPage !== "all" && totalPages > 1 && (
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    onClick={() => setCurrentPage(safeCurrentPage - 1)}
                    disabled={safeCurrentPage === 1}
                    className="flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>

                  {Array.from(
                    { length: totalPages },
                    (_, index) => index + 1,
                  ).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`h-9 min-w-9 rounded-lg px-3 text-sm font-semibold transition ${
                        safeCurrentPage === page
                          ? "bg-teal-600 text-white shadow-sm"
                          : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    onClick={() => setCurrentPage(safeCurrentPage + 1)}
                    disabled={safeCurrentPage === totalPages}
                    className="flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
};

export default Dashboard;
