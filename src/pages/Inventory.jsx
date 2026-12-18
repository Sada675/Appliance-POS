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
  ImagePlus,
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
    image: "",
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
    image: "",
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
    image: "",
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
    image: "",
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
    image: "",
  },
];

const categories = [
  "Washing Machines",
  "Dryers",
  "Heaters",
  "Other Appliances",
];

const emptyForm = {
  name: "",
  sku: "",
  category: "Washing Machines",
  purchasePrice: "",
  sellingPrice: "",
  quantity: "",
  minStock: "3",
  description: "",
  image: "",
};

const formatCurrency = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

const getProductImage = (product) =>
  product.image || product.imageUrl || product.photo || product.thumbnail || "";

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

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [recordsPerPage, setRecordsPerPage] = useState(5);

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  // Product states
  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Stock adjustment
  const [stockProduct, setStockProduct] = useState(null);
  const [stockAmount, setStockAmount] = useState("");
  const [stockAction, setStockAction] = useState("add");

  const [error, setError] = useState("");
  const [form, setForm] = useState({ ...emptyForm });

  // Save products to localStorage
  useEffect(() => {
    try {
      localStorage.setItem("appliance-pos-products", JSON.stringify(products));
    } catch {
      window.alert(
        "Unable to save product data. Please use a smaller product image.",
      );
    }
  }, [products]);

  // Dashboard Statistics
  const totalProducts = products.length;

  const totalStock = products.reduce(
    (total, product) => total + Number(product.quantity || 0),
    0,
  );

  const stockValue = products.reduce(
    (total, product) =>
      total +
      Number(product.purchasePrice || 0) * Number(product.quantity || 0),
    0,
  );

  const lowStock = products.filter(
    (product) =>
      Number(product.quantity) > 0 &&
      Number(product.quantity) <= Number(product.minStock),
  ).length;

  const outOfStock = products.filter(
    (product) => Number(product.quantity) === 0,
  ).length;

  // Search and Filters
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        String(product.name || "")
          .toLowerCase()
          .includes(searchText) ||
        String(product.sku || "")
          .toLowerCase()
          .includes(searchText);

      const matchesCategory =
        categoryFilter === "All" || product.category === categoryFilter;

      const quantity = Number(product.quantity || 0);
      const minimum = Number(product.minStock || 0);

      const matchesStock =
        stockFilter === "All" ||
        (stockFilter === "In Stock" && quantity > minimum) ||
        (stockFilter === "Low Stock" && quantity > 0 && quantity <= minimum) ||
        (stockFilter === "Out of Stock" && quantity === 0);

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

  const handleRecordsChange = (value) => {
    setRecordsPerPage(value === "all" ? "all" : Number(value));
    setCurrentPage(1);
  };

  // Open Add Product Modal
  const openAddModal = () => {
    setEditingProduct(null);
    setForm({ ...emptyForm });
    setError("");
    setShowModal(true);
  };

  // Open Edit Product Modal
  const openEditModal = (product) => {
    setEditingProduct(product);

    setForm({
      ...emptyForm,
      ...product,
      purchasePrice: String(product.purchasePrice ?? ""),
      sellingPrice: String(product.sellingPrice ?? ""),
      quantity: String(product.quantity ?? ""),
      minStock: String(product.minStock ?? "3"),
      image: getProductImage(product),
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

  // Handle Product Image Upload
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Image size must be smaller than 2 MB.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setForm((previous) => ({
        ...previous,
        image: String(reader.result || ""),
      }));

      setError("");
    };

    reader.onerror = () => {
      setError("Unable to read this image. Please try another image.");
    };

    reader.readAsDataURL(file);
  };

  // Remove Product Image
  const removeImage = () => {
    setForm((previous) => ({
      ...previous,
      image: "",
    }));
  };

  // Save Product
  // saveAsNew = false means update existing product
  // saveAsNew = true means create a separate product
  const handleSubmit = (e, saveAsNew = false) => {
    e.preventDefault();

    if (
      !form.name.trim() ||
      !form.sku.trim() ||
      form.purchasePrice === "" ||
      form.sellingPrice === "" ||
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

    // Check duplicate SKU
    const duplicateSku = products.some((product) => {
      const isSameProduct =
        !saveAsNew && editingProduct && product.id === editingProduct.id;

      return (
        !isSameProduct &&
        String(product.sku).trim().toLowerCase() ===
          form.sku.trim().toLowerCase()
      );
    });

    if (duplicateSku) {
      setError("This SKU already exists. Please use a unique SKU.");
      return;
    }

    const productData = {
      ...form,
      id: !saveAsNew && editingProduct ? editingProduct.id : Date.now(),
      name: form.name.trim(),
      sku: form.sku.trim(),
      purchasePrice,
      sellingPrice,
      quantity,
      minStock,
      image: form.image || "",
    };

    // Update Existing Product
    if (!saveAsNew && editingProduct) {
      setProducts((previous) =>
        previous.map((product) =>
          product.id === editingProduct.id ? productData : product,
        ),
      );
    } else {
      // Add New Product
      setProducts((previous) => [...previous, productData]);
    }

    setShowModal(false);
    setForm({ ...emptyForm });
    setEditingProduct(null);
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
    const quantity = Number(product.quantity || 0);
    const minimum = Number(product.minStock || 0);

    if (quantity === 0) {
      return {
        label: "Out of Stock",
        style: "bg-red-100 text-red-700",
      };
    }

    if (quantity <= minimum) {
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

    if (
      stockAction === "remove" &&
      amount > Number(stockProduct.quantity || 0)
    ) {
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
                  ? Number(product.quantity || 0) + amount
                  : Number(product.quantity || 0) - amount,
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
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Inventory Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage your products, prices and stock.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-5 py-3 font-semibold text-white transition hover:bg-teal-700"
        >
          <Plus size={19} />
          Add Product
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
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
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row">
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
              className="w-full rounded-lg border border-slate-200 py-3 pl-10 pr-4 outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-lg border border-slate-200 px-4 py-3 outline-none focus:ring-2 focus:ring-teal-500"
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
              className="rounded-lg border border-slate-200 px-4 py-3 outline-none focus:ring-2 focus:ring-teal-500"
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
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Products</h2>

            <p className="mt-1 text-sm text-slate-500">
              Showing {filteredProducts.length} of {totalProducts} products
            </p>
          </div>

          <Package size={23} className="text-slate-400" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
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
                  const productImage = getProductImage(product);

                  return (
                    <tr
                      key={product.id}
                      className="border-t border-slate-100 transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex min-w-56 items-center gap-3">
                          {productImage ? (
                            <img
                              src={productImage}
                              alt={product.name}
                              className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                              <Package size={22} />
                            </div>
                          )}

                          <div>
                            <div className="font-semibold text-slate-800">
                              {product.name}
                            </div>

                            <div className="mt-1 line-clamp-2 text-xs text-slate-400">
                              {product.description}
                            </div>
                          </div>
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
                          className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${status.style}`}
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
                            className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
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
                            className="rounded-lg p-2 text-teal-600 hover:bg-teal-50"
                          >
                            <ArrowUpDown size={17} />
                          </button>

                          <button
                            onClick={() => openEditModal(product)}
                            title="Edit Product"
                            className="rounded-lg p-2 text-orange-600 hover:bg-orange-50"
                          >
                            <Edit size={17} />
                          </button>

                          <button
                            onClick={() => deleteProduct(product.id)}
                            title="Delete Product"
                            className="rounded-lg p-2 text-red-600 hover:bg-red-50"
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
                  <td colSpan="8" className="py-12 text-center">
                    <PackageX size={40} className="mx-auto text-slate-300" />

                    <p className="mt-3 font-medium text-slate-500">
                      No products found.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredProducts.length > 0 && (
          <div className="flex flex-col gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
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
          title={editingProduct ? "Update Existing Product" : "Add New Product"}
          onClose={() => {
            setShowModal(false);
            setError("");
          }}
        >
          <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-4">
            {editingProduct && (
              <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">
                You are editing <strong>{editingProduct.name}</strong>.
                <p className="mt-1">
                  Choose <strong>Update Product</strong> to modify the existing
                  product, or <strong>Save as New Product</strong>
                  to create a separate product without changing the original.
                </p>
              </div>
            )}

            {/* Product Image Upload */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Product Image
              </label>

              <div className="flex flex-col gap-4 rounded-xl border border-dashed border-slate-300 p-4 sm:flex-row sm:items-center">
                {form.image ? (
                  <img
                    src={form.image}
                    alt="Product preview"
                    className="h-28 w-28 rounded-lg border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-28 w-28 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                    <ImagePlus size={32} />
                  </div>
                )}

                <div className="flex-1">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                    <ImagePlus size={17} />

                    {form.image ? "Change Image" : "Choose Image"}

                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>

                  <p className="mt-2 text-xs text-slate-500">
                    JPG, PNG or WEBP. Maximum size: 2 MB.
                  </p>

                  {form.image && (
                    <button
                      type="button"
                      onClick={removeImage}
                      className="mt-2 text-sm font-medium text-red-600 hover:text-red-700"
                    >
                      Remove Image
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Product Fields */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Category *
                </label>

                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-200 px-3 py-3 outline-none focus:ring-2 focus:ring-teal-500"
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
                step="1"
              />

              <Input
                label="Minimum Stock Alert *"
                name="minStock"
                type="number"
                value={form.minStock}
                onChange={handleChange}
                placeholder="Minimum stock"
                step="1"
              />
            </div>

            {/* Description */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Description
              </label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows="3"
                placeholder="Enter product description..."
                className="w-full resize-none rounded-lg border border-slate-200 px-3 py-3 outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            {/* Form Buttons */}
            <div className="flex flex-col-reverse justify-end gap-3 border-t pt-4 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  setError("");
                }}
                className="rounded-lg border border-slate-200 px-5 py-2.5 text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              {editingProduct && (
                <button
                  type="button"
                  onClick={(e) => handleSubmit(e, true)}
                  className="rounded-lg border border-teal-600 px-5 py-2.5 font-semibold text-teal-700 hover:bg-teal-50"
                >
                  Save as New Product
                </button>
              )}

              <button
                type="submit"
                className="rounded-lg bg-teal-600 px-5 py-2.5 font-semibold text-white hover:bg-teal-700"
              >
                {editingProduct ? "Update Product" : "Add Product"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Product Details Modal */}
      {showDetails && selectedProduct && (
        <Modal title="Product Details" onClose={() => setShowDetails(false)}>
          <div className="space-y-4">
            <div className="rounded-xl bg-teal-50 p-5">
              {getProductImage(selectedProduct) ? (
                <img
                  src={getProductImage(selectedProduct)}
                  alt={selectedProduct.name}
                  className="mb-4 h-40 w-full rounded-lg object-contain"
                />
              ) : (
                <Package size={35} className="mb-3 text-teal-600" />
              )}

              <h3 className="text-xl font-bold text-slate-800">
                {selectedProduct.name}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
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
                Number(selectedProduct.purchasePrice) *
                  Number(selectedProduct.quantity),
              )}
            />

            <Detail
              label="Description"
              value={selectedProduct.description || "No description"}
            />

            <button
              onClick={() => setShowDetails(false)}
              className="w-full rounded-lg bg-teal-600 py-3 font-semibold text-white hover:bg-teal-700"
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
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="font-semibold text-slate-800">
                {stockProduct.name}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Current Stock: {stockProduct.quantity}
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Stock Action
              </label>

              <select
                value={stockAction}
                onChange={(e) => {
                  setStockAction(e.target.value);
                  setError("");
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-3"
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
              step="1"
            />

            {error && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              onClick={handleStockUpdate}
              className="w-full rounded-lg bg-teal-600 py-3 font-semibold text-white hover:bg-teal-700"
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
  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{title}</p>

        <h2 className="mt-2 break-words text-xl font-bold text-slate-800">
          {value}
        </h2>
      </div>

      <div className={`shrink-0 rounded-xl p-3 ${color}`}>
        <Icon size={24} />
      </div>
    </div>
  </div>
);

const Modal = ({ title, children, onClose }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    onMouseDown={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}
  >
    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold text-slate-800">{title}</h2>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-2 hover:bg-slate-100"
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
  step,
}) => (
  <div>
    <label className="mb-2 block text-sm font-medium text-slate-700">
      {label}
    </label>

    <input
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      min={type === "number" ? 0 : undefined}
      step={step || (type === "number" ? "any" : undefined)}
      className="w-full rounded-lg border border-slate-200 px-3 py-3 outline-none focus:ring-2 focus:ring-teal-500"
    />
  </div>
);

const Detail = ({ label, value }) => (
  <div className="flex justify-between gap-4 border-b border-slate-100 pb-3">
    <span className="text-sm text-slate-500">{label}</span>

    <span className="text-right text-sm font-semibold text-slate-800">
      {value}
    </span>
  </div>
);

export default Inventory;
