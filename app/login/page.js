"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "@/config/firebase";
import { doc, getDoc } from "firebase/firestore";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const type = searchParams.get("type") || "student";

  const [matricNo, setMatricNo] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      let email;

      if (type === "admin") {
        if (!matricNo.includes("@")) {
          throw new Error("Admins must use email");
        }
        email = matricNo;
      } else {
        if (matricNo.includes("@")) {
          throw new Error("Students must use matric number");
        }
        email = `${matricNo.toLowerCase()}@library.com`;
      }

      const res = await signInWithEmailAndPassword(auth, email, password);

      const snap = await getDoc(doc(db, "users", res.user.uid));

      if (!snap.exists()) throw new Error("User not found");

      const role = snap.data().role;

      if (role !== type) {
        throw new Error("Wrong portal access");
      }

      router.replace(role === "admin" ? "/admin" : "/dashboard");

    } catch (err) {
      setError(err.message || "Login failed");
    }

    setLoading(false);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-900 text-white px-4">
      <form onSubmit={handleLogin} className="w-full max-w-sm flex flex-col gap-4">
        <h1 className="text-2xl font-bold text-center">
          {type === "admin" ? "Admin Login" : "Student Login"}
        </h1>

        <input
          type="text"
          placeholder={type === "admin" ? "Admin Email" : "Matric Number"}
          value={matricNo}
          onChange={(e) => setMatricNo(e.target.value)}
          className="p-3 rounded bg-gray-800 w-full"
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="p-3 rounded bg-gray-800 w-full"
        />

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button className="bg-emerald-500 p-3 rounded">
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>
    </div>
  );
}