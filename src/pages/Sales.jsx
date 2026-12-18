import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  Package,
  Receipt,
  X,
  Printer,
  CheckCircle,
} from "lucide-react";

const formatCurrency = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

// Update these defaults, or save the same fields in localStorage under
// "appliance-pos-shop-details" to show your shop's actual details on receipts.
const DEFAULT_SHOP_DETAILS = {
  name: "Appliance POS",
  address: "",
  phone: "",
};

const getShopDetails = () => {
  try {
    return {
      ...DEFAULT_SHOP_DETAILS,
      ...(JSON.parse(localStorage.getItem("appliance-pos-shop-details")) || {}),
    };
  } catch {
    return DEFAULT_SHOP_DETAILS;
  }
};

const getProductImage = (product) =>
  product?.image ||
  product?.imageUrl ||
  product?.photo ||
  product?.thumbnail ||
  "";

const Sales = () => {
  const [products, setProducts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("appliance-pos-products")) || [];
    } catch {
      return [];
    }
  });

  const [sales, setSales] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("appliance-pos-sales")) || [];
    } catch {
      return [];
    }
  });

  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);
  const [discount, setDiscount] = useState(0);
  const [paidAmount, setPaidAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [lastSale, setLastSale] = useState(null);
  const [showInvoice, setShowInvoice] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [printDate, setPrintDate] = useState(new Date());
  const [shopDetails] = useState(getShopDetails);

  useEffect(() => {
    localStorage.setItem("appliance-pos-products", JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem("appliance-pos-sales", JSON.stringify(sales));
  }, [sales]);

  // Customer records are currently collected from previous sales.
  const existingCustomers = useMemo(() => {
    const customerMap = new Map();

    sales.forEach((sale) => {
      const name = String(sale?.customer?.name || "").trim();
      const phone = String(sale?.customer?.phone || "").trim();
      if (!name || !phone) return;

      const key = `${name.toLowerCase()}|${phone.replace(/\D/g, "")}`;
      if (!customerMap.has(key)) customerMap.set(key, { name, phone });
    });

    return Array.from(customerMap.values());
  }, [sales]);

  const customerSuggestions = useMemo(() => {
    const nameQuery = customerName.trim().toLowerCase();
    const phoneQuery = customerPhone.replace(/\D/g, "");
    if (!nameQuery && !phoneQuery) return [];

    return existingCustomers
      .filter((customer) => {
        const matchesName =
          nameQuery && customer.name.toLowerCase().includes(nameQuery);
        const digits = customer.phone.replace(/\D/g, "");
        const matchesPhone = phoneQuery && digits.includes(phoneQuery);
        return matchesName || matchesPhone;
      })
      .slice(0, 6);
  }, [existingCustomers, customerName, customerPhone]);

  const selectCustomer = (customer) => {
    setCustomerName(customer.name);
    setCustomerPhone(customer.phone);
    setShowCustomerSuggestions(false);
    setError("");
  };

  const filteredProducts = useMemo(
    () =>
      products.filter((product) => {
        const productName = String(product.name || "").toLowerCase();
        const sku = String(product.sku || "").toLowerCase();
        const query = search.toLowerCase();
        const matchesSearch =
          productName.includes(query) || sku.includes(query);
        const matchesCategory =
          category === "All" || product.category === category;
        return matchesSearch && matchesCategory && Number(product.quantity) > 0;
      }),
    [products, search, category],
  );

  const subtotal = cart.reduce(
    (sum, item) =>
      sum + Number(item.sellingPrice) * (Number(item.cartQuantity) || 0),
    0,
  );
  const validDiscount = Math.min(subtotal, Math.max(0, Number(discount) || 0));
  const total = subtotal - validDiscount;
  const paid = Number(paidAmount) || 0;
  const remaining = Math.max(0, total - paid);
  const change = Math.max(0, paid - total);

  // Add one unit from the product list. Adjust the exact quantity in the cart.
  const addToCart = (product) => {
    setError("");

    setCart((previous) => {
      const existing = previous.find((item) => item.id === product.id);
      const currentQuantity = existing?.cartQuantity || 0;
      const newQuantity = currentQuantity + 1;
      const availableStock = Number(product.quantity) || 0;

      if (newQuantity > availableStock) {
        setError(
          `Only ${Math.max(0, availableStock - currentQuantity)} more unit(s) of ${product.name} are available.`,
        );
        return previous;
      }

      if (existing) {
        return previous.map((item) =>
          item.id === product.id
            ? { ...item, cartQuantity: newQuantity }
            : item,
        );
      }

      return [...previous, { ...product, cartQuantity: 1 }];
    });
  };

  const updateQuantity = (id, amount) => {
    setError("");
    setCart((previous) =>
      previous
        .map((item) => {
          if (item.id !== id) return item;
          const product = products.find((entry) => entry.id === id);
          const newQuantity = item.cartQuantity + amount;

          if (!product || newQuantity > Number(product.quantity)) {
            setError("Not enough stock available.");
            return item;
          }

          return { ...item, cartQuantity: newQuantity };
        })
        .filter((item) => item.cartQuantity > 0),
    );
  };

  const removeItem = (id) => {
    setCart((previous) => previous.filter((item) => item.id !== id));
    setError("");
  };

  // A phone number may belong to only one customer name.
  // Selecting the existing customer from suggestions remains valid.
  const validateCustomerPhone = () => {
    const phoneDigits = customerPhone.replace(/\D/g, "");
    const enteredName = customerName.trim().toLowerCase();

    if (!phoneDigits || !enteredName) return true;

    const conflictingCustomer = existingCustomers.find((customer) => {
      const savedDigits = customer.phone.replace(/\D/g, "");
      const savedName = customer.name.trim().toLowerCase();
      return savedDigits === phoneDigits && savedName !== enteredName;
    });

    if (conflictingCustomer) {
      const message = `This phone number is already registered to ${conflictingCustomer.name}. Please select the existing customer or enter a different phone number.`;
      setError(message);
      window.alert(message);
      return false;
    }

    return true;
  };

  const completeSale = () => {
    setError("");

    if (cart.length === 0) {
      setError("Please add products to your cart.");
      return;
    }
    if (!customerName.trim()) {
      setError("Please enter customer name.");
      return;
    }
    if (!customerPhone.trim()) {
      setError("Please enter customer phone number.");
      return;
    }
    if (!validateCustomerPhone()) return;

    if (paymentMethod === "Credit" && paid > total) {
      setError("Paid amount cannot exceed the bill total.");
      return;
    }
    if (paid < 0 || !Number.isFinite(paid)) {
      setError("Enter a valid paid amount.");
      return;
    }
    if (paymentMethod !== "Credit" && paid < total) {
      setError("Please collect the full payment or select Credit.");
      return;
    }

    const stockAvailable = cart.every((item) => {
      const product = products.find((entry) => entry.id === item.id);
      return product && Number(product.quantity) >= item.cartQuantity;
    });

    if (!stockAvailable) {
      setError("Some products have insufficient stock.");
      return;
    }

    const invoiceNumber = generateInvoiceNumber(sales);
    const newSale = {
      id: Date.now(),
      invoiceNumber,
      customer: {
        name: customerName.trim(),
        phone: customerPhone.trim(),
      },
      items: cart.map((item) => ({
        id: item.id,
        name: item.name,
        sku: item.sku,
        image: getProductImage(item),
        quantity: item.cartQuantity,
        price: item.sellingPrice,
        total: item.sellingPrice * item.cartQuantity,
      })),
      subtotal,
      discount: validDiscount,
      total,
      paid,
      amountReceived: paid,
      remaining,
      change,
      changeReturned: change,
      paymentMethod,
      status: remaining === 0 ? "Paid" : "Partial",
      date: new Date().toISOString(),
    };

    const updatedProducts = products.map((product) => {
      const soldItem = cart.find((item) => item.id === product.id);
      if (!soldItem) return product;
      return {
        ...product,
        quantity: Number(product.quantity) - soldItem.cartQuantity,
      };
    });

    setProducts(updatedProducts);
    setSales((previous) => [newSale, ...previous]);
    setLastSale(newSale);
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setShowCustomerSuggestions(false);
    setDiscount(0);
    setPaidAmount("");
    setPaymentMethod("Cash");
    setSuccess(true);
  };

  const startNewSale = () => {
    setSuccess(false);
    setLastSale(null);
    setError("");
    setShowCustomerSuggestions(false);
  };

  const printInvoice = (sale = lastSale) => {
    if (!sale) return;
    const printedAt = new Date();
    setPrintDate(printedAt);

    const invoiceWindow = window.open("", "_blank");
    if (!invoiceWindow) {
      window.alert("Please allow pop-ups to print the invoice.");
      return;
    }

    const invoice = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${escapeHTML(sale.invoiceNumber)}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 35px; color: #222; }
          .header { text-align: center; border-bottom: 2px solid #ddd; padding-bottom: 15px; }
          .shop-details { line-height: 1.5; color: #555; }
          .details { margin: 25px 0; line-height: 1.8; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border-bottom: 1px solid #ddd; padding: 12px; text-align: left; }
          .product-image { width: 48px; height: 48px; object-fit: contain; }
          .total { margin-top: 25px; text-align: right; line-height: 2; }
          .footer { margin-top: 40px; text-align: center; }
          @media print { button { display: none; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${escapeHTML(shopDetails.name || "Appliance POS")}</h1>
          <div class="shop-details">
            ${shopDetails.address ? `<div>${escapeHTML(shopDetails.address)}</div>` : ""}
            ${shopDetails.phone ? `<div>Phone: ${escapeHTML(shopDetails.phone)}</div>` : ""}
          </div>
          <p>Sales Invoice</p>
          <h3>${escapeHTML(sale.invoiceNumber)}</h3>
        </div>
        <div class="details">
          <strong>Customer:</strong> ${escapeHTML(sale.customer?.name)}<br/>
          <strong>Phone:</strong> ${escapeHTML(sale.customer?.phone || "N/A")}<br/>
          <strong>Receipt Date:</strong> ${new Date(sale.date).toLocaleString()}<br/>
          <strong>Print Date:</strong> ${printedAt.toLocaleString()}<br/>
          <strong>Payment:</strong> ${escapeHTML(sale.paymentMethod)}
        </div>
        <table>
          <thead><tr><th>Image</th><th>Product</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
          <tbody>
            ${sale.items
              .map(
                (item) => `
              <tr>
                <td>${item.image ? `<img class="product-image" src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" />` : "—"}</td>
                <td>${escapeHTML(item.name)}</td>
                <td>${item.quantity}</td>
                <td>${formatCurrency(item.price)}</td>
                <td>${formatCurrency(item.total)}</td>
              </tr>
            `,
              )
              .join("")}
          </tbody>
        </table>
        <div class="total">
          Subtotal: ${formatCurrency(sale.subtotal)}<br/>
          Discount: ${formatCurrency(sale.discount)}<br/>
          <strong>Grand Total: ${formatCurrency(sale.total)}</strong><br/>
          <strong>Amount Received: ${formatCurrency(sale.amountReceived ?? sale.paid)}</strong><br/>
          Remaining Balance: ${formatCurrency(sale.remaining)}<br/>
          <strong>Change Returned to Customer: ${formatCurrency(sale.changeReturned ?? sale.change)}</strong>
        </div>
        <div class="footer"><p>Thank you for shopping with us!</p></div>
        <script>window.onload = function() { window.print(); };</script>
      </body>
      </html>
    `;

    invoiceWindow.document.write(invoice);
    invoiceWindow.document.close();
  };

  const printHistoryInvoice = (sale) => {
    setPrintDate(new Date());
    setLastSale(sale);
    setShowHistory(false);
    setShowInvoice(true);
  };

  return (
    <div className="sales-page space-y-6">
      {/* Hide browser number-input spinner controls throughout this page. */}
      <style>{`
        .sales-page input[type="number"]::-webkit-inner-spin-button,
        .sales-page input[type="number"]::-webkit-outer-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        .sales-page input[type="number"] {
          -moz-appearance: textfield;
          appearance: textfield;
        }
      `}</style>

      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Sales / POS</h1>
          <p className="text-sm text-slate-500 mt-1">
            Create customer bills and process sales.
          </p>
        </div>
        <button
          onClick={() => setShowHistory(true)}
          className="flex items-center justify-center gap-2 px-5 py-3 border border-slate-200 bg-white rounded-lg text-slate-700 hover:bg-slate-50"
        >
          <Receipt size={19} />
          Sales History ({sales.length})
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-5">
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <div className="relative">
              <Search
                size={19}
                className="absolute left-3 top-3.5 text-slate-400"
              />
              <input
                type="text"
                placeholder="Search products by name or SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              {[
                "All",
                "Washing Machines",
                "Dryers",
                "Heaters",
                "Other Appliances",
              ].map((item) => (
                <button
                  key={item}
                  onClick={() => setCategory(item)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium ${
                    category === item
                      ? "bg-teal-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-400 transition"
              >
                <div className="flex justify-between items-start gap-3">
                  <div className="w-28 h-24 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center overflow-hidden">
                    {getProductImage(product) ? (
                      <img
                        src={getProductImage(product)}
                        alt={product.name}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <Package className="text-teal-600" size={30} />
                    )}
                  </div>
                  <span className="text-xs bg-green-50 text-green-700 px-3 py-1 rounded-full whitespace-nowrap">
                    Stock: {product.quantity}
                  </span>
                </div>

                <h3 className="font-semibold text-slate-800 mt-4">
                  {product.name}
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  SKU: {product.sku}
                </p>

                <div className="mt-4">
                  <p className="text-xs text-slate-400">Selling Price</p>
                  <p className="font-bold text-lg text-teal-700">
                    {formatCurrency(product.sellingPrice)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => addToCart(product)}
                  className="w-full mt-4 flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white py-2.5 rounded-lg"
                >
                  <Plus size={18} />
                  Add to Cart
                </button>
              </div>
            ))}
          </div>

          {filteredProducts.length === 0 && (
            <div className="bg-white p-12 text-center rounded-xl border border-slate-200">
              <Package size={40} className="mx-auto text-slate-300" />
              <p className="text-slate-500 mt-3">
                No available products found.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart size={21} className="text-teal-600" />
                <h2 className="font-bold text-lg">Shopping Cart</h2>
              </div>
              <span className="bg-teal-100 text-teal-700 rounded-full px-3 py-1 text-sm font-semibold">
                {cart.length}
              </span>
            </div>

            <div className="p-5 space-y-4 max-h-80 overflow-y-auto">
              {cart.length === 0 ? (
                <div className="text-center py-10">
                  <ShoppingCart size={40} className="mx-auto text-slate-300" />
                  <p className="text-slate-400 mt-3 text-sm">
                    Your cart is empty.
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Add products to start a sale.
                  </p>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="border-b border-slate-100 pb-4">
                    <div className="flex justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 shrink-0 rounded-lg bg-slate-50 flex items-center justify-center overflow-hidden">
                          {getProductImage(item) ? (
                            <img
                              src={getProductImage(item)}
                              alt={item.name}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Package className="text-teal-600" size={22} />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-sm text-slate-800">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-400 mt-1">
                            {formatCurrency(item.sellingPrice)}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="text-red-500 hover:bg-red-50 p-2 rounded-lg h-fit"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={`cart-qty-${item.id}`}
                          className="text-xs text-slate-500"
                        >
                          Qty:
                        </label>
                        <input
                          id={`cart-qty-${item.id}`}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={
                            Number(item.cartQuantity) > 0
                              ? String(item.cartQuantity)
                              : ""
                          }
                          onChange={(e) => {
                            const value = e.target.value;
                            if (value !== "" && !/^\d+$/.test(value)) return;

                            if (value === "") {
                              setCart((previous) =>
                                previous.map((cartItem) =>
                                  cartItem.id === item.id
                                    ? { ...cartItem, cartQuantity: 0 }
                                    : cartItem,
                                ),
                              );
                              return;
                            }

                            const quantity = Number(value);
                            const availableProduct = products.find(
                              (product) => product.id === item.id,
                            );

                            if (
                              quantity > Number(availableProduct?.quantity || 0)
                            ) {
                              setError(
                                `Only ${availableProduct?.quantity || 0} unit(s) are available for ${item.name}.`,
                              );
                              return;
                            }

                            setError("");
                            setCart((previous) =>
                              previous.map((cartItem) =>
                                cartItem.id === item.id
                                  ? { ...cartItem, cartQuantity: quantity }
                                  : cartItem,
                              ),
                            );
                          }}
                          onBlur={() => {
                            setCart((previous) =>
                              previous.map((cartItem) =>
                                cartItem.id === item.id &&
                                cartItem.cartQuantity < 1
                                  ? { ...cartItem, cartQuantity: 1 }
                                  : cartItem,
                              ),
                            );
                          }}
                          className="w-20 border border-slate-200 rounded-lg px-2 py-1.5 text-center font-semibold outline-none focus:ring-2 focus:ring-teal-500"
                          aria-label={`Quantity of ${item.name}`}
                        />
                        <span className="text-xs text-slate-400">
                          /{" "}
                          {products.find((product) => product.id === item.id)
                            ?.quantity ?? 0}{" "}
                          in stock
                        </span>
                      </div>
                      <p className="font-bold text-sm text-slate-800">
                        {formatCurrency(item.sellingPrice * item.cartQuantity)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="font-bold text-slate-800">Customer Information</h2>
            <input
              type="text"
              placeholder="Customer Name *"
              value={customerName}
              required
              autoComplete="off"
              onFocus={() => setShowCustomerSuggestions(true)}
              onChange={(e) => {
                setCustomerName(e.target.value);
                setShowCustomerSuggestions(true);
                setError("");
              }}
              className="w-full border border-slate-200 rounded-lg px-3 py-3 outline-none focus:ring-2 focus:ring-teal-500"
            />
            <input
              type="tel"
              placeholder="Phone Number *"
              value={customerPhone}
              required
              autoComplete="off"
              onFocus={() => setShowCustomerSuggestions(true)}
              onChange={(e) => {
                setCustomerPhone(e.target.value);
                setShowCustomerSuggestions(true);
                setError("");
              }}
              onBlur={() => {
                // Delay lets a suggestion click complete before validating.
                window.setTimeout(() => {
                  if (customerPhone.trim() && customerName.trim()) {
                    validateCustomerPhone();
                  }
                }, 150);
              }}
              className="w-full border border-slate-200 rounded-lg px-3 py-3 outline-none focus:ring-2 focus:ring-teal-500"
            />

            {showCustomerSuggestions &&
              (customerName.trim() || customerPhone.trim()) && (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  {customerSuggestions.length > 0 ? (
                    <>
                      <p className="px-3 py-2 text-xs font-semibold text-slate-500 bg-slate-50">
                        Existing customers
                      </p>
                      {customerSuggestions.map((customer) => (
                        <button
                          key={`${customer.name}-${customer.phone}`}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => selectCustomer(customer)}
                          className="w-full text-left px-3 py-3 border-t border-slate-100 hover:bg-teal-50 transition"
                        >
                          <span className="block text-sm font-semibold text-slate-800">
                            {customer.name}
                          </span>
                          <span className="block text-xs text-slate-500 mt-1">
                            {customer.phone}
                          </span>
                        </button>
                      ))}
                    </>
                  ) : (
                    <p className="px-3 py-3 text-xs text-slate-500">
                      No matching customer found. You can continue with a new
                      customer.
                    </p>
                  )}
                </div>
              )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="font-bold text-slate-800">Payment Summary</h2>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-semibold">{formatCurrency(subtotal)}</span>
            </div>

            <div>
              <label className="text-sm text-slate-500" htmlFor="sale-discount">
                Discount (Rs.)
              </label>
              <input
                id="sale-discount"
                type="text"
                inputMode="decimal"
                value={discount}
                onChange={(e) => {
                  const value = e.target.value;

                  if (/^\d*\.?\d*$/.test(value)) {
                    setDiscount(value);
                  }
                }}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 mt-2 outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex justify-between items-center border-t border-slate-200 pt-4">
              <span className="font-bold text-slate-800">Grand Total</span>
              <span className="font-bold text-xl text-teal-700">
                {formatCurrency(total)}
              </span>
            </div>

            <div>
              <label
                className="text-sm text-slate-500"
                htmlFor="payment-method"
              >
                Payment Method
              </label>
              <select
                id="payment-method"
                value={paymentMethod}
                onChange={(e) => {
                  setPaymentMethod(e.target.value);
                  setError("");
                }}
                className="w-full border border-slate-200 rounded-lg px-3 py-3 mt-2 outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="EasyPaisa">EasyPaisa</option>
                <option value="JazzCash">JazzCash</option>
                <option value="Other Wallet">Other Wallet</option>
                <option value="Credit">Credit / Khata</option>
              </select>
            </div>

            <div>
              <label className="text-sm text-slate-500" htmlFor="paid-amount">
                Amount Received from Customer (Rs.)
              </label>
              <input
                id="paid-amount"
                type="text"
                inputMode="decimal"
                value={paidAmount}
                onChange={(e) => {
                  const value = e.target.value;

                  if (/^\d*\.?\d*$/.test(value)) {
                    setPaidAmount(value);
                  }
                }}
                placeholder="Enter amount customer gives you"
                className="w-full border border-slate-200 rounded-lg px-3 py-3 mt-2 outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="bg-slate-50 rounded-lg p-4 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Remaining Balance</span>
                <span className="font-semibold text-red-600">
                  {formatCurrency(remaining)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">
                  Change to Return to Customer
                </span>
                <span className="font-semibold text-green-600">
                  {formatCurrency(change)}
                </span>
              </div>
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
                {error}
              </p>
            )}

            <button
              onClick={completeSale}
              disabled={cart.length === 0}
              className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white py-3 rounded-lg font-semibold transition"
            >
              <CheckCircle size={19} />
              Complete Sale
            </button>
          </div>
        </div>
      </div>

      {success && lastSale && (
        <Modal title="Sale Completed Successfully" onClose={startNewSale}>
          <div className="text-center py-4">
            <CheckCircle size={60} className="mx-auto text-green-500" />
            <h2 className="text-xl font-bold text-slate-800 mt-4">
              Sale Completed!
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Invoice: {lastSale.invoiceNumber}
            </p>
            <p className="text-2xl font-bold text-teal-700 mt-5">
              {formatCurrency(lastSale.total)}
            </p>
            <div className="mt-4 space-y-2 rounded-lg bg-slate-50 p-4 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Amount received</span>
                <strong>
                  {formatCurrency(lastSale.amountReceived ?? lastSale.paid)}
                </strong>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Change returned</span>
                <strong className="text-green-600">
                  {formatCurrency(lastSale.changeReturned ?? lastSale.change)}
                </strong>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Remaining balance</span>
                <strong className="text-red-600">
                  {formatCurrency(lastSale.remaining)}
                </strong>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-7">
              <button
                onClick={() => printInvoice()}
                className="flex items-center justify-center gap-2 bg-teal-600 text-white py-3 rounded-lg"
              >
                <Printer size={18} />
                Print Invoice
              </button>
              <button
                onClick={startNewSale}
                className="bg-slate-100 text-slate-700 py-3 rounded-lg font-semibold"
              >
                New Sale
              </button>
            </div>
          </div>
        </Modal>
      )}

      {showHistory && (
        <Modal title="Sales History" onClose={() => setShowHistory(false)}>
          <div className="space-y-4">
            {sales.length === 0 ? (
              <p className="text-center text-slate-500 py-10">
                No sales recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="p-3">Invoice</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Total</th>
                      <th className="p-3">Payment</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sales.map((sale) => (
                      <tr
                        key={sale.id}
                        className="border-b border-slate-100 text-sm"
                      >
                        <td className="p-3 font-medium">
                          {sale.invoiceNumber}
                        </td>
                        <td className="p-3">{sale.customer?.name}</td>
                        <td className="p-3 font-semibold">
                          {formatCurrency(sale.total)}
                        </td>
                        <td className="p-3">{sale.paymentMethod}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-1 rounded-full text-xs ${
                              sale.status === "Paid"
                                ? "bg-green-100 text-green-700"
                                : "bg-orange-100 text-orange-700"
                            }`}
                          >
                            {sale.status}
                          </span>
                        </td>
                        <td className="p-3">
                          <button
                            onClick={() => printHistoryInvoice(sale)}
                            className="text-teal-600 hover:text-teal-800"
                            title="Preview invoice"
                          >
                            <Printer size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Modal>
      )}

      {showInvoice && lastSale && (
        <Modal title="Invoice Preview" onClose={() => setShowInvoice(false)}>
          <div className="space-y-4">
            <div className="text-center border-b pb-4">
              <h2 className="text-2xl font-bold">
                {shopDetails.name || "Appliance POS"}
              </h2>
              {shopDetails.address && (
                <p className="text-sm text-slate-500">{shopDetails.address}</p>
              )}
              {shopDetails.phone && (
                <p className="text-sm text-slate-500">
                  Phone: {shopDetails.phone}
                </p>
              )}
              <p className="text-sm text-slate-500 mt-1">Sales Invoice</p>
              <p className="font-semibold mt-2">{lastSale.invoiceNumber}</p>
            </div>
            <p className="text-sm">Customer: {lastSale.customer?.name}</p>
            <p className="text-sm">
              Phone: {lastSale.customer?.phone || "N/A"}
            </p>
            <p className="text-sm">
              Receipt Date: {new Date(lastSale.date).toLocaleString()}
            </p>
            <p className="text-sm">Print Date: {printDate.toLocaleString()}</p>
            {lastSale.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 border-b pb-2 text-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-12 h-12 object-contain rounded bg-slate-50"
                    />
                  ) : (
                    <Package className="text-teal-600 shrink-0" size={22} />
                  )}
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                </div>
                <span className="font-semibold">
                  {formatCurrency(item.total)}
                </span>
              </div>
            ))}
            <div className="space-y-2 text-sm text-right">
              <p>Subtotal: {formatCurrency(lastSale.subtotal)}</p>
              <p>Discount: {formatCurrency(lastSale.discount)}</p>
              <p className="font-bold text-lg">
                Grand Total: {formatCurrency(lastSale.total)}
              </p>
              <p>
                Amount Received:{" "}
                {formatCurrency(lastSale.amountReceived ?? lastSale.paid)}
              </p>
              <p className="text-red-600">
                Remaining: {formatCurrency(lastSale.remaining)}
              </p>
              <p className="text-green-600">
                Change Returned:{" "}
                {formatCurrency(lastSale.changeReturned ?? lastSale.change)}
              </p>
            </div>
            <button
              onClick={() => printInvoice()}
              className="w-full bg-teal-600 text-white py-3 rounded-lg flex justify-center gap-2"
            >
              <Printer size={18} />
              Print Invoice
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

const Modal = ({ title, children, onClose }) => (
  <div
    className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    onMouseDown={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}
  >
    <div className="bg-white w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl">
      <div className="flex justify-between items-center p-5 border-b sticky top-0 bg-white">
        <h2 className="font-bold text-lg text-slate-800">{title}</h2>
        <button onClick={onClose} aria-label="Close modal">
          <X size={21} />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </div>
  </div>
);

function generateInvoiceNumber(sales) {
  const now = new Date();
  const year = String(now.getFullYear()).slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const prefix = `INV-${year}${month}-`;

  const highestSequence = sales.reduce((highest, sale) => {
    const invoiceNumber = sale.invoiceNumber || "";
    if (!invoiceNumber.startsWith(prefix)) return highest;
    const sequence = Number(invoiceNumber.slice(prefix.length));
    return Number.isInteger(sequence) && sequence > highest
      ? sequence
      : highest;
  }, 0);

  return `${prefix}${String(highestSequence + 1).padStart(3, "0")}`;
}

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
}

export default Sales;
