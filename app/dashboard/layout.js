"use client";

import { useState } from "react";
import Image from "next/image";
import { signOut } from "firebase/auth";
import { auth } from "@/config/firebase";
import { useRouter } from "next/navigation";

export default function DashboardLayout({ children }) {
  const router = useRouter();

  const [open, setOpen] = useState(false); // mobile drawer
  const [collapsed, setCollapsed] = useState(false); // tablet collapse

  const logout = async () => {
    await signOut(auth);
    router.push("/");
  };

  const go = (path) => {
    router.push(path);
    setOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-gray-900 text-white">

      {/* ================= MOBILE TOP BAR ================= */}
      <div className="md:hidden fixed top-0 left-0 w-full bg-gray-900 z-50 flex items-center justify-between px-4 py-3 border-b border-gray-800">
        
        <div className="flex items-center gap-2">
          <Image src="/MIU.JPG" alt="logo" width={30} height={30} />
          <span className="font-bold">MIU Library</span>
        </div>

        <button onClick={() => setOpen(true)} className="text-xl">
          ☰
        </button>
      </div>

      {/* ================= SIDEBAR (DESKTOP/TABLET) ================= */}
      <aside
        className={`
          hidden md:flex flex-col bg-gray-900 border-r border-gray-800
          transition-all duration-300
          ${collapsed ? "w-20" : "w-64"}
        `}
      >

        {/* TOP */}
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2">
            <Image src="/MIU.JPG" alt="logo" width={30} height={30} />
            {!collapsed && <span className="font-bold">MIU</span>}
          </div>

          <button onClick={() => setCollapsed(!collapsed)}>
            ☰
          </button>
        </div>

        {/* NAV */}
        <nav className="flex flex-col gap-2 px-2 mt-4">
          <NavItem label="Dashboard" collapsed={collapsed} onClick={() => go("/dashboard")} />
          <NavItem label="Borrow" collapsed={collapsed} onClick={() => go("/dashboard/borrow")} />
          <NavItem label="History" collapsed={collapsed} onClick={() => go("/dashboard/history")} />
        </nav>

        {/* LOGOUT */}
        <button
          onClick={logout}
          className="mt-auto m-3 bg-red-500 p-2 rounded hover:bg-red-600"
        >
          {collapsed ? "L" : "Logout"}
        </button>

      </aside>

      {/* ================= MOBILE DRAWER ================= */}
      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 md:hidden">

          <div className="w-64 h-full bg-gray-900 p-6 flex flex-col">

            <div className="flex justify-between items-center mb-6">
              <span className="font-bold">MIU Library</span>
              <button onClick={() => setOpen(false)}>✖</button>
            </div>

            <nav className="flex flex-col gap-4">
              <NavItem label="Dashboard" onClick={() => go("/dashboard")} />
              <NavItem label="Borrow" onClick={() => go("/dashboard/borrow")} />
              <NavItem label="History" onClick={() => go("/dashboard/history")} />
            </nav>

            <button
              onClick={logout}
              className="mt-auto bg-red-500 p-2 rounded"
            >
              Logout
            </button>

          </div>
        </div>
      )}

      {/* ================= MAIN CONTENT ================= */}
      <main className="flex-1 p-4 md:p-6 mt-14 md:mt-0">
        {children}
      </main>

    </div>
  );
}


// ================= NAV ITEM =================
function NavItem({ label, collapsed, onClick }) {
  return (
    <button
      onClick={onClick}
      className="text-left p-3 rounded hover:bg-gray-700 transition w-full"
    >
      {!collapsed ? label : label.charAt(0)}
    </button>
  );
}