import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Receipt,
  UserRound,
  Wallet,
  Package,
  Printer,
  Phone,
} from "lucide-react";

const SALES_KEY = "appliance-pos-sales";
const PAYMENTS_KEY = "appliance-pos-khata-payments";

// Read data from localStorage
const readArray = (key) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

// Customer information
const getCustomerName = (sale) => {
  return String(sale?.customer?.name || "").trim();
};

const getCustomerPhone = (sale) => {
  return String(sale?.customer?.phone || "").trim();
};

// Sale calculations matching Sales component
const getTotal = (sale) => {
  return Number(sale?.total) || 0;
};

const getPaid = (sale) => {
  return Number(sale?.amountReceived ?? sale?.paid) || 0;
};

const getBalance = (sale) => {
  return Math.max(
    0,
    Number(sale?.remaining ?? getTotal(sale) - getPaid(sale)) || 0,
  );
};

const getChange = (sale) => {
  return Number(sale?.changeReturned ?? sale?.change) || 0;
};

const money = (amount) => `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString("en-PK", {
        dateStyle: "medium",
        timeStyle: "short",
      });
};

// Print functionality
const printSection = (elementId, documentTitle, selectedRange = null) => {
  const element = document.getElementById(elementId);

  if (!element) {
    alert("Could not find the content to print.");
    return;
  }

  const printWindow = window.open("", "_blank", "width=900,height=700");

  if (!printWindow) {
    alert("Please allow pop-ups in your browser to print.");
    return;
  }

  let printableContent;

  if (selectedRange) {
    printableContent = document.createElement("div");

    const heading = document.createElement("div");

    heading.innerHTML = `
      <h1>${selectedRange.customerName}</h1>
      <p>
        Transaction History · Transactions
        ${selectedRange.from} to ${selectedRange.to}
      </p>
      <hr style="margin: 16px 0; border: 0; border-top: 1px solid #cbd5e1;" />
    `;

    printableContent.appendChild(heading);

    element
      .querySelectorAll("[data-transaction-number]")
      .forEach((transaction) => {
        const number = Number(transaction.dataset.transactionNumber);

        if (number >= selectedRange.from && number <= selectedRange.to) {
          const copy = transaction.cloneNode(true);

          copy.querySelectorAll(".no-print").forEach((item) => item.remove());

          printableContent.appendChild(copy);
        }
      });
  } else {
    printableContent = element.cloneNode(true);

    printableContent
      .querySelectorAll(".no-print")
      .forEach((item) => item.remove());
  }

  printWindow.document.open();

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${documentTitle}</title>

        <meta charset="UTF-8" />

        <style>
          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            padding: 28px;
            color: #1e293b;
            background: white;
            font-family: Arial, Helvetica, sans-serif;
            font-size: 12px;
          }

          h1 { font-size: 22px; }
          h2 { font-size: 17px; }
          h3 { font-size: 14px; }
          h4 { font-size: 12px; }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
          }

          th, td {
            border: 1px solid #cbd5e1;
            padding: 8px;
            text-align: left;
          }

          th {
            background: #f1f5f9;
          }

          article {
            margin: 18px 0;
            padding: 14px;
            border: 1px solid #94a3b8;
            border-radius: 8px;
            break-inside: avoid;
          }

          article[class*="orange"] {
            border-left: 5px solid #ea580c;
          }

          article[class*="emerald"] {
            border-left: 5px solid #059669;
          }

          .grid {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
          }

          .grid > div {
            flex: 1 1 130px;
            min-width: 120px;
            padding: 9px;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
          }

          .bg-orange-50\\/70 { background: #fff7ed; }
          .bg-emerald-50\\/70 { background: #ecfdf5; }
          .bg-emerald-50\\/50 { background: #ecfdf5; }
          .bg-slate-50 { background: #f8fafc; }
          .bg-slate-100 { background: #f1f5f9; }

          .text-slate-500 { color: #64748b; }
          .text-slate-600 { color: #475569; }
          .text-slate-800 { color: #1e293b; }
          .text-slate-900 { color: #0f172a; }

          .text-orange-600 { color: #ea580c; }
          .text-emerald-700 { color: #047857; }

          .font-bold,
          .font-extrabold,
          .font-semibold {
            font-weight: bold;
          }

          .text-xs { font-size: 10px; }
          .text-sm { font-size: 12px; }
          .text-lg { font-size: 16px; }
          .text-xl { font-size: 18px; }

          .p-4 { padding: 12px; }
          .p-5 { padding: 14px; }

          .mt-1 { margin-top: 4px; }
          .mt-4 { margin-top: 12px; }

          svg {
            display: none !important;
          }

          @page {
            size: A4;
            margin: 12mm;
          }
        </style>
      </head>

      <body>
        ${printableContent.outerHTML}

        <script>
          window.onload = function () {
            window.focus();
            window.print();
          };

          window.onafterprint = function () {
            window.close();
          };
        </script>
      </body>
    </html>
  `);

  printWindow.document.close();
};

function CustomerKhataDetails() {
  const navigate = useNavigate();

  const { customerName } = useParams();

  const decodedName = decodeURIComponent(customerName || "");

  // Get sales and payments
  const sales = useMemo(() => readArray(SALES_KEY), []);

  const payments = useMemo(() => readArray(PAYMENTS_KEY), []);

  // Find customer's sales
  const customerSales = sales.filter(
    (sale) =>
      sale &&
      typeof sale === "object" &&
      getCustomerName(sale).toLowerCase() === decodedName.toLowerCase(),
  );

  // Find customer's payments
  const customerPayments = payments.filter(
    (payment) =>
      payment &&
      String(payment.customer || "").toLowerCase() ===
        decodedName.toLowerCase(),
  );

  // Customer phone
  const customerPhone = customerSales[0]?.customer?.phone || "";

  // Total purchases
  const totalPurchases = customerSales.reduce(
    (sum, sale) => sum + getTotal(sale),
    0,
  );

  // Amount paid at the time of sales
  const totalPaidOnSales = customerSales.reduce(
    (sum, sale) => sum + getPaid(sale),
    0,
  );

  // Total credit generated
  const totalCredit = customerSales.reduce(
    (sum, sale) => sum + getBalance(sale),
    0,
  );

  // Additional payments received later
  const totalReceived = customerPayments.reduce(
    (sum, payment) => sum + (Number(payment.amount) || 0),
    0,
  );

  // Remaining customer balance
  const remainingBalance = Math.max(0, totalCredit - totalReceived);

  // Combine sales and payment transactions
  const transactions = [
    ...customerSales.map((sale, index) => ({
      id: sale.id ?? sale.invoiceNumber ?? `sale-${index}`,
      type: "sale",
      date: sale.date,
      sale,
    })),

    ...customerPayments.map((payment, index) => ({
      id: payment.id ?? `payment-${index}`,
      type: "payment",
      date: payment.date || payment.createdAt,
      payment,
    })),
  ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

  const [rangeStart, setRangeStart] = useState("1");

  const [rangeEnd, setRangeEnd] = useState(String(transactions.length));

  // Print selected transactions
  const handlePrintRange = () => {
    const from = Number(rangeStart);
    const to = Number(rangeEnd);

    if (
      !Number.isInteger(from) ||
      !Number.isInteger(to) ||
      from < 1 ||
      to < from ||
      to > transactions.length
    ) {
      alert(`Please enter a valid range between 1 and ${transactions.length}.`);

      return;
    }

    printSection(
      "customer-khata-print-area",
      `${decodedName} - Transactions ${from} to ${to}`,
      {
        from,
        to,
        customerName: decodedName,
      },
    );
  };

  // Customer not found
  if (!customerSales.length && !customerPayments.length) {
    return (
      <div className="space-y-5">
        <button
          onClick={() => navigate("/khata")}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"
        >
          <ArrowLeft size={17} />
          Back to Khata
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <UserRound size={38} className="mx-auto mb-3 text-slate-300" />

          <h2 className="text-lg font-bold text-slate-800">
            Customer not found
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            No sales or payments were found for {decodedName}.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div id="customer-khata-print-area" className="space-y-6 pb-10">
      {/* HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button
            onClick={() => navigate("/khata")}
            className="no-print mb-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-600"
          >
            <ArrowLeft size={17} />
            Back to Customer Khata
          </button>

          <h1 className="text-2xl font-bold text-slate-800">
            Customer Transaction Details
          </h1>

          <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
            <UserRound size={16} />
            {decodedName}
          </p>

          {customerPhone && (
            <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
              <Phone size={16} />
              {customerPhone}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700">
            <Receipt size={18} />
            {transactions.length} Total Transactions
          </div>

          <button
            type="button"
            onClick={() =>
              printSection(
                "customer-khata-print-area",
                `${decodedName} - Complete Khata`,
              )
            }
            className="no-print inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
          >
            <Printer size={17} />
            Print All
          </button>
        </div>
      </div>

      {/* PRINT RANGE */}

      <div className="no-print flex flex-col gap-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-bold text-slate-800">
            Print a Specific Transaction Range
          </h2>

          <p className="mt-1 text-sm text-slate-600">
            Choose the first and last transaction numbers. There are{" "}
            {transactions.length} transactions available.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              From Transaction
            </span>

            <input
              type="number"
              min="1"
              max={transactions.length}
              value={rangeStart}
              onChange={(e) => setRangeStart(e.target.value)}
              className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-100"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              To Transaction
            </span>

            <input
              type="number"
              min="1"
              max={transactions.length}
              value={rangeEnd}
              onChange={(e) => setRangeEnd(e.target.value)}
              className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-100"
            />
          </label>

          <button
            type="button"
            onClick={handlePrintRange}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Printer size={17} />
            Print Selected
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Purchases"
          amount={money(totalPurchases)}
          icon={<Package size={20} />}
          tone="blue"
        />

        <SummaryCard
          title="Credit on Sales"
          amount={money(totalCredit)}
          icon={<ArrowUpRight size={20} />}
          tone="orange"
        />

        <SummaryCard
          title="Payments Received"
          amount={money(totalReceived)}
          icon={<ArrowDownLeft size={20} />}
          tone="green"
        />

        <SummaryCard
          title="Remaining Balance"
          amount={money(remainingBalance)}
          icon={<Wallet size={20} />}
          tone="red"
        />
      </div>

      {/* TRANSACTION HISTORY */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-lg font-bold text-slate-800">
            Complete Transaction History
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Every sale and payment recorded for this customer.
          </p>
        </div>

        <div className="space-y-5 bg-slate-50 p-4 sm:p-6">
          {transactions.map((transaction, index) => {
            const transactionNumber = transactions.length - index;

            return transaction.type === "sale" ? (
              <SaleTransaction
                key={`sale-${transaction.id}`}
                sale={transaction.sale}
                transactionNumber={transactionNumber}
                printId={`khata-transaction-${index}`}
                customerName={decodedName}
              />
            ) : (
              <PaymentTransaction
                key={`payment-${transaction.id}`}
                payment={transaction.payment}
                transactionNumber={transactionNumber}
                printId={`khata-transaction-${index}`}
                customerName={decodedName}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

// SALE TRANSACTION

function SaleTransaction({ sale, transactionNumber, printId, customerName }) {
  const items = Array.isArray(sale.items) ? sale.items : [];

  return (
    <article
      id={printId}
      data-transaction-number={transactionNumber}
      className="overflow-hidden rounded-2xl border border-orange-200 border-l-4 border-l-orange-500 bg-white shadow-sm"
    >
      <div className="flex flex-col gap-3 border-b border-orange-100 bg-orange-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-600 text-sm font-bold text-white">
            {transactionNumber}
          </span>

          <div>
            <h3 className="font-bold text-slate-900">
              Transaction {transactionNumber} · Sale
            </h3>

            <p className="mt-1 text-xs font-medium text-slate-600">
              Invoice: {sale.invoiceNumber || sale.id}
            </p>

            <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
              <CalendarDays size={13} />
              {formatDate(sale.date)}
            </p>
          </div>
        </div>

        <div className="no-print flex items-center gap-2 self-start">
          <span className="rounded-full border border-orange-200 bg-white px-3 py-1.5 text-xs font-bold text-orange-700">
            SALE
          </span>

          <button
            type="button"
            onClick={() =>
              printSection(
                printId,
                `Transaction ${transactionNumber} - ${customerName}`,
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-white px-3 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-100"
          >
            <Printer size={14} />
            Print
          </button>
        </div>
      </div>

      <div className="p-5">
        {/* SALE AMOUNTS */}

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
          <Amount label="Subtotal" value={money(sale.subtotal)} />

          <Amount label="Discount" value={money(sale.discount)} />

          <Amount label="Grand Total" value={money(getTotal(sale))} />

          <Amount label="Amount Received" value={money(getPaid(sale))} />

          <Amount label="Change Returned" value={money(getChange(sale))} />

          <Amount
            label="Remaining Balance"
            value={money(getBalance(sale))}
            highlight={getBalance(sale) > 0}
          />

          <Amount
            label="Payment Method"
            value={sale.paymentMethod || "Not specified"}
          />

          <Amount
            label="Payment Status"
            value={sale.status || "Not specified"}
          />
        </div>

        {/* PURCHASED ITEMS */}

        {items.length > 0 && (
          <div className="mt-5 overflow-x-auto">
            <h4 className="mb-2 text-sm font-semibold text-slate-700">
              Purchased Items
            </h4>

            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full min-w-[440px] text-left text-sm">
                <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-3 py-3">Product</th>
                    <th className="px-3 py-3">Quantity</th>
                    <th className="px-3 py-3">Price</th>
                    <th className="px-3 py-3">Total</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {items.map((item, index) => {
                    const quantity = Number(item.quantity) || 0;

                    const price = Number(item.price) || 0;

                    const total = Number(item.total) || quantity * price;

                    return (
                      <tr key={item.id ?? index}>
                        <td className="px-3 py-3 font-medium text-slate-700">
                          {item.name || "Product"}
                        </td>

                        <td className="px-3 py-3 text-slate-600">{quantity}</td>

                        <td className="px-3 py-3 text-slate-600">
                          {money(price)}
                        </td>

                        <td className="px-3 py-3 font-semibold text-slate-700">
                          {money(total)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

// PAYMENT TRANSACTION

function PaymentTransaction({
  payment,
  transactionNumber,
  printId,
  customerName,
}) {
  return (
    <article
      id={printId}
      data-transaction-number={transactionNumber}
      className="overflow-hidden rounded-2xl border border-emerald-200 border-l-4 border-l-emerald-500 bg-white shadow-sm"
    >
      <div className="flex flex-col gap-3 border-b border-emerald-100 bg-emerald-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">
            {transactionNumber}
          </span>

          <div>
            <h3 className="font-bold text-slate-900">
              Transaction {transactionNumber} · Payment Received
            </h3>

            <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
              <CalendarDays size={13} />
              {formatDate(payment.date || payment.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700">
            PAYMENT
          </span>

          <p className="text-lg font-extrabold text-emerald-700">
            + {money(payment.amount)}
          </p>

          <button
            type="button"
            onClick={() =>
              printSection(
                printId,
                `Transaction ${transactionNumber} - ${customerName}`,
              )
            }
            className="no-print inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <Printer size={14} />
            Print
          </button>
        </div>
      </div>

      <div className="p-5">
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 sm:grid-cols-2">
          <Amount label="Payment Amount" value={money(payment.amount)} />

          <Amount
            label="Payment Method"
            value={payment.method || "Not specified"}
          />
        </div>

        {payment.note && (
          <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
            <span className="font-semibold text-slate-800">Note:</span>{" "}
            {payment.note}
          </p>
        )}
      </div>
    </article>
  );
}

// AMOUNT COMPONENT

function Amount({ label, value, highlight = false }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>

      <p
        className={`mt-1 break-words text-sm font-bold ${
          highlight ? "text-orange-600" : "text-slate-800"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

// SUMMARY CARD

function SummaryCard({ title, amount, icon, tone }) {
  const tones = {
    blue: "bg-blue-50 text-blue-600",
    orange: "bg-orange-50 text-orange-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}
      >
        {icon}
      </div>

      <p className="mt-4 text-sm text-slate-500">{title}</p>

      <p className="mt-1 text-xl font-bold text-slate-800">{amount}</p>
    </div>
  );
}

export default CustomerKhataDetails;
