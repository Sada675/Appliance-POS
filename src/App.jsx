import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "./layouts/MainLayout";

import Dashboard from "./pages/Dashboard";
import Inventory from "./pages/Inventory";
import Sales from "./pages/Sales";
import Khata from "./pages/Khata";
import CustomerKhataDetails from "./pages/CustomerKhataDetails";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="sales" element={<Sales />} />
          <Route path="khata" element={<Khata />} />
          <Route
            path="khata/:customerName"
            element={<CustomerKhataDetails />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
