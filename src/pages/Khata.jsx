import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";

import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Users,
  Search,
  Plus,
  X,
  ArrowUpRight,
  ArrowDownLeft,
  Receipt,
  Eye,
  CheckCircle,
  History,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const SALES_KEY = "appliance-pos-sales";
const PAYMENTS_KEY = "appliance-pos-khata-payments";

// Safely read LocalStorage
const readStorageArray = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch (error) {
    console.error(`Could not read ${key} from LocalStorage:`, error);
    return [];
  }
};

// Get Customer Name
const getCustomerName = (sale) => {
  const customer =
    sale?.customerName ??
    sale?.customer?.name ??
    sale?.customer?.fullName ??
    sale?.customer ??
    sale?.name ??
    "";

  return String(customer).trim();
};

// Get Sale Total
const getSaleTotal = (sale) =>
  Number(sale?.grandTotal ?? sale?.totalAmount ?? sale?.total ?? 0) || 0;

// Get Sale Paid Amount
const getSalePaid = (sale) =>
  Number(sale?.paid ?? sale?.amountPaid ?? sale?.paidAmount ?? 0) || 0;

// Get Sale Balance
const getSaleBalance = (sale) => {
  const storedBalance = sale?.balance ?? sale?.remainingBalance;

  if (
    storedBalance !== undefined &&
    storedBalance !== null &&
    storedBalance !== ""
  ) {
    return Math.max(0, Number(storedBalance) || 0);
  }

  return Math.max(0, getSaleTotal(sale) - getSalePaid(sale));
};

function Khata() {
  const navigate = useNavigate();

  // Load Sales
  const [sales] = useState(() => readStorageArray(SALES_KEY));

  // Load Payments
  const [payments, setPayments] = useState(() =>
    readStorageArray(PAYMENTS_KEY),
  );

  // Search
  const [search, setSearch] = useState("");

  // Customer Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [recordsPerPage, setRecordsPerPage] = useState(5);

  // Payment Modal
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [paymentNote, setPaymentNote] = useState("");

  const [notification, setNotification] = useState("");

  // Save Payments
  useEffect(() => {
    try {
      localStorage.setItem(PAYMENTS_KEY, JSON.stringify(payments));
    } catch (error) {
      console.error("Could not save Khata payments:", error);
    }
  }, [payments]);

  // Group Sales By Customer
  const customers = useMemo(() => {
    const customerMap = {};

    sales.forEach((sale) => {
      if (!sale || typeof sale !== "object") return;

      const name = getCustomerName(sale);

      if (!name || name.toLowerCase() === "walk-in customer") {
        return;
      }

      if (!customerMap[name]) {
        customerMap[name] = {
          name,
          totalPurchases: 0,
          totalPaid: 0,
          totalCredit: 0,
          transactions: [],
        };
      }

      customerMap[name].totalPurchases += getSaleTotal(sale);

      customerMap[name].totalPaid += getSalePaid(sale);

      customerMap[name].totalCredit += getSaleBalance(sale);

      customerMap[name].transactions.push(sale);
    });

    return Object.values(customerMap).map((customer) => {
      const receivedPayments = payments
        .filter((p) => p && p.customer === customer.name)
        .reduce((total, p) => total + (Number(p.amount) || 0), 0);

      return {
        ...customer,
        receivedPayments,
        remainingBalance: Math.max(0, customer.totalCredit - receivedPayments),
      };
    });
  }, [sales, payments]);

  // Dashboard Statistics

  const totalCredit = customers.reduce(
    (sum, customer) => sum + customer.totalCredit,
    0,
  );

  const totalReceived = customers.reduce(
    (sum, customer) => sum + customer.receivedPayments,
    0,
  );

  const totalOutstanding = customers.reduce(
    (sum, customer) => sum + customer.remainingBalance,
    0,
  );

  // Search Customers

  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) =>
      customer.name.toLowerCase().includes(search.toLowerCase()),
    );
  }, [customers, search]);

  // Pagination Calculations

  const totalPages =
    recordsPerPage === "all"
      ? 1
      : Math.ceil(filteredCustomers.length / Number(recordsPerPage));

  const safeCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));

  const startIndex =
    recordsPerPage === "all"
      ? 0
      : (safeCurrentPage - 1) * Number(recordsPerPage);

  const paginatedCustomers =
    recordsPerPage === "all"
      ? filteredCustomers
      : filteredCustomers.slice(
          startIndex,
          startIndex + Number(recordsPerPage),
        );

  const endIndex = startIndex + paginatedCustomers.length;

  // Handle Records Per Page Change

  const handleRecordsChange = (value) => {
    setRecordsPerPage(value === "all" ? "all" : Number(value));
    setCurrentPage(1);
  };

  // Record Payment

  const handlePayment = (e) => {
    e.preventDefault();

    const amount = Number(paymentAmount);

    if (!selectedCustomer || !Number.isFinite(amount) || amount <= 0) {
      return;
    }

    if (amount > selectedCustomer.remainingBalance) {
      alert("Payment cannot exceed the outstanding balance.");
      return;
    }

    const newPayment = {
      id: Date.now(),
      customer: selectedCustomer.name,
      amount,
      method: paymentMethod,
      note: paymentNote,
      date: new Date().toISOString(),
    };

    setPayments((prev) => [...prev, newPayment]);

    setPaymentAmount("");
    setPaymentNote("");
    setShowPaymentModal(false);
    setSelectedCustomer(null);

    setNotification("Payment recorded successfully!");

    setTimeout(() => setNotification(""), 3000);
  };

  // Currency Formatter

  const formatCurrency = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

  // Open Payment Modal

  const openPaymentModal = (customer) => {
    setSelectedCustomer(customer);
    setShowPaymentModal(true);
  };

  // Close Payment Modal

  const closePaymentModal = () => {
    setShowPaymentModal(false);
    setPaymentAmount("");
    setPaymentNote("");
    setSelectedCustomer(null);
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Page Header */}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Customer Khata</h1>

          <p className="text-sm text-slate-500 mt-1">
            Manage customer credit, payments and outstanding balances.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-2.5 rounded-xl">
          <Wallet size={19} />

          <span className="text-sm font-semibold">Credit Management</span>
        </div>
      </div>

      {/* Notification */}

      {notification && (
        <div className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-xl flex items-center gap-2">
          <CheckCircle size={19} />
          {notification}
        </div>
      )}

      {/* Statistics */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Credit Given"
          amount={formatCurrency(totalCredit)}
          icon={<TrendingUp size={22} />}
          color="blue"
        />

        <StatCard
          title="Payments Received"
          amount={formatCurrency(totalReceived)}
          icon={<TrendingDown size={22} />}
          color="green"
        />

        <StatCard
          title="Outstanding Balance"
          amount={formatCurrency(totalOutstanding)}
          icon={<Wallet size={22} />}
          color="red"
        />

        <StatCard
          title="Total Customers"
          amount={customers.length}
          icon={<Users size={22} />}
          color="purple"
        />
      </div>

      {/* Customer Accounts Table */}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {/* Table Header */}

        <div className="p-5 border-b border-slate-200">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="font-bold text-lg text-slate-800">
                Customer Accounts
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Track credit and payments for every customer.
              </p>
            </div>

            {/* Search */}

            <div className="relative w-full md:w-72">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                placeholder="Search customer..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
        </div>

        {/* Table */}

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Purchases</th>
                <th className="px-5 py-4">Credit</th>
                <th className="px-5 py-4">Received</th>
                <th className="px-5 py-4">Remaining</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>

            <tbody>
              {paginatedCustomers.length > 0 ? (
                paginatedCustomers.map((customer) => (
                  <tr
                    key={customer.name}
                    className="border-t border-slate-100 hover:bg-slate-50 transition"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                          {customer.name.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <p className="font-semibold text-slate-800">
                            {customer.name}
                          </p>

                          <p className="text-xs text-slate-400">
                            {customer.transactions.length} transactions
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-slate-700">
                      {formatCurrency(customer.totalPurchases)}
                    </td>

                    <td className="px-5 py-4 text-sm text-blue-600 font-semibold">
                      {formatCurrency(customer.totalCredit)}
                    </td>

                    <td className="px-5 py-4 text-sm text-green-600 font-semibold">
                      {formatCurrency(customer.receivedPayments)}
                    </td>

                    <td className="px-5 py-4 text-sm font-bold text-red-600">
                      {formatCurrency(customer.remainingBalance)}
                    </td>

                    <td className="px-5 py-4">
                      {customer.remainingBalance > 0 ? (
                        <span className="bg-red-100 text-red-700 px-3 py-1.5 rounded-full text-xs font-semibold">
                          Pending
                        </span>
                      ) : (
                        <span className="bg-green-100 text-green-700 px-3 py-1.5 rounded-full text-xs font-semibold">
                          Paid
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            navigate(
                              `/khata/${encodeURIComponent(customer.name)}`,
                            )
                          }
                          title="View Transaction Details"
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        >
                          <Eye size={17} />
                        </button>

                        {customer.remainingBalance > 0 && (
                          <button
                            onClick={() => openPaymentModal(customer)}
                            title="Receive Payment"
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                          >
                            <Plus size={17} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="text-center py-12">
                    <Users size={40} className="mx-auto text-slate-300" />

                    <p className="text-slate-500 mt-3 font-medium">
                      No customer records found.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls - Same as Inventory */}

        {filteredCustomers.length > 0 && (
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
                {filteredCustomers.length}
              </span>{" "}
              customers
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
        )}
      </div>

      {/* Recent Payments */}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center gap-2">
          <History size={20} className="text-blue-600" />

          <div>
            <h2 className="font-bold text-lg text-slate-800">
              Recent Payments
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Latest customer payments.
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {payments.length > 0 ? (
            [...payments]
              .reverse()
              .slice(0, 5)
              .map((payment) => (
                <div
                  key={payment.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
                      <ArrowDownLeft size={20} />
                    </div>

                    <div>
                      <p className="font-semibold text-slate-800">
                        {payment.customer}
                      </p>

                      <p className="text-xs text-slate-400">
                        {new Date(payment.date).toLocaleDateString()} ·{" "}
                        {payment.method}
                      </p>
                    </div>
                  </div>

                  <p className="font-bold text-green-600">
                    + {formatCurrency(payment.amount)}
                  </p>
                </div>
              ))
          ) : (
            <div className="text-center py-10 text-slate-400">
              <Receipt size={30} className="mx-auto mb-2 opacity-40" />
              No payments recorded yet.
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}

      {showPaymentModal && selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  Receive Payment
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  {selectedCustomer.name}
                </p>
              </div>

              <button
                onClick={closePaymentModal}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="bg-red-50 rounded-xl p-4 mb-5">
              <p className="text-sm text-red-500">Outstanding Balance</p>

              <h3 className="text-2xl font-bold text-red-600 mt-1">
                {formatCurrency(selectedCustomer.remainingBalance)}
              </h3>
            </div>

            <form onSubmit={handlePayment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Payment Amount
                </label>

                <input
                  type="number"
                  min="1"
                  max={selectedCustomer.remainingBalance}
                  step="0.01"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="Enter amount"
                  className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Payment Method
                </label>

                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl p-3 outline-none"
                >
                  <option>Cash</option>
                  <option>Bank Transfer</option>
                  <option>JazzCash</option>
                  <option>EasyPaisa</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Note (Optional)
                </label>

                <textarea
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="Add payment details..."
                  rows="3"
                  className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={!paymentAmount || Number(paymentAmount) <= 0}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition"
              >
                Confirm Payment
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Reusable Statistics Card

function StatCard({ title, amount, icon, color }) {
  const styles = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center ${styles[color]}`}
        >
          {icon}
        </div>

        <ArrowUpRight size={18} className="text-slate-300" />
      </div>

      <p className="text-sm text-slate-500 mt-4">{title}</p>

      <h2 className="text-xl font-bold text-slate-800 mt-1">{amount}</h2>
    </div>
  );
}

export default Khata;
