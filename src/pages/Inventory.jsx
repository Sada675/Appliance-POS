import { useEffect, useMemo, useState } from "react";

import {
  Package,
  Plus,
  Search,
  Edit,
  Trash2,
  AlertTriangle,
  X,
  Boxes,
  DollarSign,
  PackageX,
  Eye,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const initialProducts = [
  {
    id: 1,
    name: "Samsung Washing Machine",
    sku: "WM-001",
    category: "Washing Machines",
    purchasePrice: 65000,
    sellingPrice: 78000,
    quantity: 12,
    minStock: 3,
    description: "Samsung automatic washing machine",
  },
  {
    id: 2,
    name: "LG Front Load Washer",
    sku: "WM-002",
    category: "Washing Machines",
    purchasePrice: 85000,
    sellingPrice: 99000,
    quantity: 5,
    minStock: 3,
    description: "LG front load washing machine",
  },
  {
    id: 3,
    name: "Electric Room Heater",
    sku: "HT-001",
    category: "Heaters",
    purchasePrice: 4500,
    sellingPrice: 6000,
    quantity: 20,
    minStock: 5,
    description: "Electric room heater",
  },
  {
    id: 4,
    name: "Automatic Clothes Dryer",
    sku: "DR-001",
    category: "Dryers",
    purchasePrice: 55000,
    sellingPrice: 68000,
    quantity: 2,
    minStock: 3,
    description: "Automatic clothes dryer",
  },
  {
    id: 5,
    name: "Gas Room Heater",
    sku: "HT-002",
    category: "Heaters",
    purchasePrice: 8000,
    sellingPrice: 10500,
    quantity: 0,
    minStock: 3,
    description: "Gas room heater",
  },
];

const categories = [
  "Washing Machines",
  "Dryers",
  "Heaters",
  "Other Appliances",
];

const formatCurrency = (amount) =>
  `Rs. ${Number(amount).toLocaleString("en-PK")}`;

const Inventory = () => {
  const [products, setProducts] = useState(() => {
    try {
      const saved = localStorage.getItem("appliance-pos-products");
      return saved ? JSON.parse(saved) : initialProducts;
    } catch {
      return initialProducts;
    }
  });

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [stockFilter, setStockFilter] = useState("All");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [recordsPerPage, setRecordsPerPage] = useState(5);

  const [showModal, setShowModal] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [stockProduct, setStockProduct] = useState(null);
  const [stockAmount, setStockAmount] = useState("");
  const [stockAction, setStockAction] = useState("add");

  const [error, setError] = useState("");

  const emptyForm = {
    name: "",
    sku: "",
    category: "Washing Machines",
    purchasePrice: "",
    sellingPrice: "",
    quantity: "",
    minStock: "3",
    description: "",
  };

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem("appliance-pos-products", JSON.stringify(products));
  }, [products]);

  // Dashboard Statistics

  const totalProducts = products.length;

  const totalStock = products.reduce(
    (total, product) => total + Number(product.quantity),
    0,
  );

  const stockValue = products.reduce(
    (total, product) => total + product.purchasePrice * product.quantity,
    0,
  );

  const lowStock = products.filter(
    (product) => product.quantity > 0 && product.quantity <= product.minStock,
  ).length;

  const outOfStock = products.filter(
    (product) => product.quantity === 0,
  ).length;

  // Search and Filters

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.sku.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === "All" || product.category === categoryFilter;

      const matchesStock =
        stockFilter === "All" ||
        (stockFilter === "In Stock" && product.quantity > product.minStock) ||
        (stockFilter === "Low Stock" &&
          product.quantity > 0 &&
          product.quantity <= product.minStock) ||
        (stockFilter === "Out of Stock" && product.quantity === 0);

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, search, categoryFilter, stockFilter]);

  // Pagination Calculations

  const totalPages =
    recordsPerPage === "all"
      ? 1
      : Math.ceil(filteredProducts.length / Number(recordsPerPage));

  const safeCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));

  const startIndex =
    recordsPerPage === "all"
      ? 0
      : (safeCurrentPage - 1) * Number(recordsPerPage);

  const paginatedProducts =
    recordsPerPage === "all"
      ? filteredProducts
      : filteredProducts.slice(startIndex, startIndex + Number(recordsPerPage));

  const endIndex = startIndex + paginatedProducts.length;

  // Handle Records Per Page Change

  const handleRecordsChange = (value) => {
    setRecordsPerPage(value === "all" ? "all" : Number(value));

    setCurrentPage(1);
  };

  // Open Add Product Modal

  const openAddModal = () => {
    setEditingProduct(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  // Open Edit Product Modal

  const openEditModal = (product) => {
    setEditingProduct(product);

    setForm({
      ...product,
      purchasePrice: String(product.purchasePrice),
      sellingPrice: String(product.sellingPrice),
      quantity: String(product.quantity),
      minStock: String(product.minStock),
    });

    setError("");
    setShowModal(true);
  };

  // Handle Form Input

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Save Product

  const handleSubmit = (e) => {
    e.preventDefault();

    if (
      !form.name.trim() ||
      !form.sku.trim() ||
      !form.purchasePrice ||
      !form.sellingPrice ||
      form.quantity === "" ||
      form.minStock === ""
    ) {
      setError("Please fill all required fields.");
      return;
    }

    const purchasePrice = Number(form.purchasePrice);
    const sellingPrice = Number(form.sellingPrice);
    const quantity = Number(form.quantity);
    const minStock = Number(form.minStock);

    if (
      !Number.isFinite(purchasePrice) ||
      !Number.isFinite(sellingPrice) ||
      !Number.isInteger(quantity) ||
      !Number.isInteger(minStock) ||
      purchasePrice <= 0 ||
      sellingPrice <= 0 ||
      quantity < 0 ||
      minStock < 0
    ) {
      setError("Please enter valid prices and stock quantities.");
      return;
    }

    const duplicateSku = products.some(
      (product) =>
        product.sku.toLowerCase() === form.sku.trim().toLowerCase() &&
        product.id !== editingProduct?.id,
    );

    if (duplicateSku) {
      setError("This SKU already exists. Please use a unique SKU.");
      return;
    }

    const productData = {
      ...form,
      id: editingProduct ? editingProduct.id : Date.now(),
      name: form.name.trim(),
      sku: form.sku.trim(),
      purchasePrice,
      sellingPrice,
      quantity,
      minStock,
    };

    if (editingProduct) {
      setProducts((previous) =>
        previous.map((product) =>
          product.id === editingProduct.id ? productData : product,
        ),
      );
    } else {
      setProducts((previous) => [...previous, productData]);
    }

    setShowModal(false);
    setForm(emptyForm);
    setError("");
    setCurrentPage(1);
  };

  // Delete Product

  const deleteProduct = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product?",
    );

    if (!confirmed) return;

    setProducts((previous) => previous.filter((product) => product.id !== id));
  };

  // Stock Status

  const getStockStatus = (product) => {
    if (product.quantity === 0) {
      return {
        label: "Out of Stock",
        style: "bg-red-100 text-red-700",
      };
    }

    if (product.quantity <= product.minStock) {
      return {
        label: "Low Stock",
        style: "bg-orange-100 text-orange-700",
      };
    }

    return {
      label: "In Stock",
      style: "bg-green-100 text-green-700",
    };
  };

  // Stock Adjustment

  const handleStockUpdate = () => {
    const amount = Number(stockAmount);

    if (!Number.isInteger(amount) || amount <= 0) {
      setError("Enter a valid positive whole number.");
      return;
    }

    if (stockAction === "remove" && amount > stockProduct.quantity) {
      setError("Stock cannot be less than zero.");
      return;
    }

    setProducts((previous) =>
      previous.map((product) =>
        product.id === stockProduct.id
          ? {
              ...product,
              quantity:
                stockAction === "add"
                  ? product.quantity + amount
                  : product.quantity - amount,
            }
          : product,
      ),
    );

    setStockProduct(null);
    setStockAmount("");
    setError("");
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Inventory Management
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            Manage your products, prices and stock.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-5 py-3 rounded-lg font-semibold transition"
        >
          <Plus size={19} />
          Add Product
        </button>
      </div>

      {/* Statistics */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard
          title="Total Products"
          value={totalProducts}
          icon={Package}
          color="bg-blue-100 text-blue-600"
        />

        <StatCard
          title="Total Stock Units"
          value={totalStock}
          icon={Boxes}
          color="bg-purple-100 text-purple-600"
        />

        <StatCard
          title="Stock Value"
          value={formatCurrency(stockValue)}
          icon={DollarSign}
          color="bg-teal-100 text-teal-600"
        />

        <StatCard
          title="Low / Out of Stock"
          value={`${lowStock} / ${outOfStock}`}
          icon={AlertTriangle}
          color="bg-orange-100 text-orange-600"
        />
      </div>

      {/* Search and Filters */}

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-3 text-slate-400"
              size={19}
            />

            <input
              type="text"
              placeholder="Search products by name or SKU..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="border border-slate-200 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="All">All Categories</option>

              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <select
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="border border-slate-200 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="All">All Stock</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>
        </div>
      </div>

      {/* Products Table */}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-lg text-slate-800">Products</h2>

            <p className="text-sm text-slate-500 mt-1">
              Showing {filteredProducts.length} of {totalProducts} products
            </p>
          </div>

          <Package size={23} className="text-slate-400" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-4">Product</th>
                <th className="px-5 py-4">SKU</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Purchase Price</th>
                <th className="px-5 py-4">Selling Price</th>
                <th className="px-5 py-4">Quantity</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>

            <tbody>
              {paginatedProducts.length > 0 ? (
                paginatedProducts.map((product) => {
                  const status = getStockStatus(product);

                  return (
                    <tr
                      key={product.id}
                      className="border-t border-slate-100 hover:bg-slate-50 transition"
                    >
                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-800">
                          {product.name}
                        </div>

                        <div className="text-xs text-slate-400 mt-1">
                          {product.description}
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {product.sku}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {product.category}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {formatCurrency(product.purchasePrice)}
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                        {formatCurrency(product.sellingPrice)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-800">
                          {product.quantity}
                        </div>

                        <div className="text-xs text-slate-400">
                          Min: {product.minStock}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${status.style}`}
                        >
                          {status.label}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedProduct(product);
                              setShowDetails(true);
                            }}
                            title="View Details"
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                          >
                            <Eye size={17} />
                          </button>

                          <button
                            onClick={() => {
                              setStockProduct(product);
                              setStockAmount("");
                              setStockAction("add");
                              setError("");
                            }}
                            title="Update Stock"
                            className="p-2 text-teal-600 hover:bg-teal-50 rounded-lg"
                          >
                            <ArrowUpDown size={17} />
                          </button>

                          <button
                            onClick={() => openEditModal(product)}
                            title="Edit Product"
                            className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg"
                          >
                            <Edit size={17} />
                          </button>

                          <button
                            onClick={() => deleteProduct(product.id)}
                            title="Delete Product"
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="8" className="text-center py-12">
                    <PackageX size={40} className="mx-auto text-slate-300" />

                    <p className="text-slate-500 mt-3 font-medium">
                      No products found.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}

        {filteredProducts.length > 0 && (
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
                {filteredProducts.length}
              </span>{" "}
              products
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

      {/* Add / Edit Product Modal */}

      {showModal && (
        <Modal
          title={editingProduct ? "Edit Product" : "Add New Product"}
          onClose={() => setShowModal(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Product Name *"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter product name"
              />

              <Input
                label="SKU *"
                name="sku"
                value={form.sku}
                onChange={handleChange}
                placeholder="Example: WM-001"
              />

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Category *
                </label>

                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="w-full border border-slate-200 rounded-lg px-3 py-3 outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Purchase Price (Rs.) *"
                name="purchasePrice"
                type="number"
                value={form.purchasePrice}
                onChange={handleChange}
                placeholder="Enter purchase price"
              />

              <Input
                label="Selling Price (Rs.) *"
                name="sellingPrice"
                type="number"
                value={form.sellingPrice}
                onChange={handleChange}
                placeholder="Enter selling price"
              />

              <Input
                label="Quantity *"
                name="quantity"
                type="number"
                value={form.quantity}
                onChange={handleChange}
                placeholder="Available stock"
              />

              <Input
                label="Minimum Stock Alert *"
                name="minStock"
                type="number"
                value={form.minStock}
                onChange={handleChange}
                placeholder="Minimum stock"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Description
              </label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows="3"
                placeholder="Enter product description..."
                className="w-full border border-slate-200 rounded-lg px-3 py-3 outline-none focus:ring-2 focus:ring-teal-500 resize-none"
              />
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-5 py-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-semibold"
              >
                {editingProduct ? "Update Product" : "Save Product"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Product Details Modal */}

      {showDetails && selectedProduct && (
        <Modal title="Product Details" onClose={() => setShowDetails(false)}>
          <div className="space-y-4">
            <div className="bg-teal-50 p-5 rounded-xl">
              <Package size={35} className="text-teal-600 mb-3" />

              <h3 className="font-bold text-xl text-slate-800">
                {selectedProduct.name}
              </h3>

              <p className="text-sm text-slate-500 mt-1">
                SKU: {selectedProduct.sku}
              </p>
            </div>

            <Detail label="Category" value={selectedProduct.category} />

            <Detail
              label="Purchase Price"
              value={formatCurrency(selectedProduct.purchasePrice)}
            />

            <Detail
              label="Selling Price"
              value={formatCurrency(selectedProduct.sellingPrice)}
            />

            <Detail
              label="Available Quantity"
              value={selectedProduct.quantity}
            />

            <Detail label="Minimum Stock" value={selectedProduct.minStock} />

            <Detail
              label="Total Stock Cost"
              value={formatCurrency(
                selectedProduct.purchasePrice * selectedProduct.quantity,
              )}
            />

            <Detail
              label="Description"
              value={selectedProduct.description || "No description"}
            />

            <button
              onClick={() => setShowDetails(false)}
              className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-lg py-3 font-semibold"
            >
              Close
            </button>
          </div>
        </Modal>
      )}

      {/* Stock Adjustment Modal */}

      {stockProduct && (
        <Modal
          title="Update Product Stock"
          onClose={() => {
            setStockProduct(null);
            setError("");
          }}
        >
          <div className="space-y-5">
            <div className="bg-slate-50 p-4 rounded-lg">
              <p className="font-semibold text-slate-800">
                {stockProduct.name}
              </p>

              <p className="text-sm text-slate-500 mt-1">
                Current Stock: {stockProduct.quantity}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Stock Action
              </label>

              <select
                value={stockAction}
                onChange={(e) => {
                  setStockAction(e.target.value);
                  setError("");
                }}
                className="w-full border border-slate-200 rounded-lg px-3 py-3"
              >
                <option value="add">Add Stock</option>
                <option value="remove">Remove Stock</option>
              </select>
            </div>

            <Input
              label="Quantity"
              type="number"
              value={stockAmount}
              onChange={(e) => setStockAmount(e.target.value)}
              placeholder="Enter quantity"
            />

            {error && (
              <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
                {error}
              </p>
            )}

            <button
              onClick={handleStockUpdate}
              className="w-full bg-teal-600 hover:bg-teal-700 text-white py-3 rounded-lg font-semibold"
            >
              Update Stock
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

// Reusable Components

const StatCard = ({ title, value, icon: Icon, color }) => (
  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
    <div className="flex justify-between items-center gap-3">
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{title}</p>

        <h2 className="text-xl font-bold text-slate-800 mt-2 break-words">
          {value}
        </h2>
      </div>

      <div className={`p-3 rounded-xl shrink-0 ${color}`}>
        <Icon size={24} />
      </div>
    </div>
  </div>
);

const Modal = ({ title, children, onClose }) => (
  <div
    className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    onMouseDown={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}
  >
    <div className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-xl">
      <div className="flex justify-between items-center p-5 border-b border-slate-200 sticky top-0 bg-white z-10">
        <h2 className="text-lg font-bold text-slate-800">{title}</h2>

        <button
          type="button"
          onClick={onClose}
          className="p-2 hover:bg-slate-100 rounded-lg"
        >
          <X size={20} />
        </button>
      </div>

      <div className="p-5">{children}</div>
    </div>
  </div>
);

const Input = ({
  label,
  name,
  value,
  onChange,
  type = "text",
  placeholder,
}) => (
  <div>
    <label className="block text-sm font-medium text-slate-700 mb-2">
      {label}
    </label>

    <input
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      min={type === "number" ? 0 : undefined}
      step={type === "number" ? "1" : undefined}
      className="w-full border border-slate-200 rounded-lg px-3 py-3 outline-none focus:ring-2 focus:ring-teal-500"
    />
  </div>
);

const Detail = ({ label, value }) => (
  <div className="flex justify-between gap-4 border-b border-slate-100 pb-3">
    <span className="text-sm text-slate-500">{label}</span>

    <span className="text-sm font-semibold text-slate-800 text-right">
      {value}
    </span>
  </div>
);

export default Inventory;
