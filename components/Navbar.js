"use client";
import { useState } from "react";
import Link from "next/link";
import { RxHamburgerMenu } from "react-icons/rx";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="bg-gray-900 text-white sticky top-0 z-50">

      <div className="flex justify-between items-center p-4">
        <h1 className="font-bold text-xl">MIU Library</h1>

        {/* DESKTOP */}
        <div className="hidden md:flex gap-6">
          <Link href="/">Home</Link>
          <Link href="/about">About</Link>
          <Link href="/login">Login</Link>
        </div>

        {/* MOBILE */}
        <RxHamburgerMenu
          className="md:hidden text-2xl"
          onClick={() => setOpen(!open)}
        />
      </div>

      {/* MOBILE MENU */}
      {open && (
        <div className="flex flex-col gap-3 px-4 pb-4 md:hidden">
          <Link href="/">Home</Link>
          <Link href="/about">About</Link>
          <Link href="/login">Login</Link>
        </div>
      )}
    </nav>
  );
}