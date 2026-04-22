"use client";

import { useEffect, useState } from "react";
import { auth } from "@/config/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useRouter } from "next/navigation";

export default function Profile() {
  const [user, setUser] = useState(null);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
    setUser(user);
  });

  return () => unsubscribe();

}, []);

  const handleLogout = async () => {
    await signOut(auth);
    router.push("/");
  };

  if (!user) return <p>Loading...</p>;

  return (
    <div className="max-w-md mx-auto bg-gray-800 p-6 rounded-2xl shadow-xl">
      <div className="flex justify-center">
        <img
         src={user.photoURL || "/default.png"}
         alt="profile"
         className="w-20 h-20 rounded-full"
        />
      </div>

      <p className="text-center py-4 border-b border-gray-600">
        {user.email}
      </p>

      <button
        onClick={handleLogout}
        className="mt-4 w-full bg-red-500 hover:bg-red-600 p-3 rounded-lg"
      >
        Log Out
      </button>
    </div>
  );
}