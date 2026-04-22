"use client";

import { useEffect, useState } from "react";

export default function Footer() {
  const [year, setYear] = useState("");

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="bg-gray-900 text-white text-center p-6 mt-0">
      <p className="text-sm">
        © {year} MIU Library System
      </p>
    </footer>
  );
}