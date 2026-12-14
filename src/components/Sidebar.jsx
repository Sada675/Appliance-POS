import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  BookUser,
  Settings,
  LogOut,
  Store,
} from "lucide-react";

import { NavLink } from "react-router-dom";

const Sidebar = () => {
  const menuItems = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "Inventory", path: "/inventory", icon: Package },
    { name: "Sales", path: "/sales", icon: ShoppingCart },
    { name: "Khata", path: "/khata", icon: BookUser },
  ];

  return (
    <aside className="w-64 min-h-screen bg-slate-900 text-white flex flex-col">
      <div className="p-6 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="bg-teal-500 p-2 rounded-lg">
            <Store size={23} />
          </div>

          <div>
            <h1 className="text-xl font-bold">Appliance POS</h1>
            <p className="text-xs text-slate-400">Management System</p>
          </div>
        </div>
      </div>

      <div className="px-4 py-6 flex-1">
        <p className="text-xs uppercase text-slate-500 mb-4 px-3">Main Menu</p>

        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                    isActive
                      ? "bg-teal-600 text-white"
                      : "text-slate-300 hover:bg-slate-800"
                  }`
                }
              >
                <Icon size={20} />
                <span className="font-medium">{item.name}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-700 space-y-2">
        <button className="flex items-center gap-3 px-4 py-3 text-slate-300 hover:text-white">
          <Settings size={20} />
          Settings
        </button>

        <button className="flex items-center gap-3 px-4 py-3 text-slate-300 hover:text-white">
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
