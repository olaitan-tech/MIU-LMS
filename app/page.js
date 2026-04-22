"use client";
import { useRouter } from "next/navigation";

export default function LandingPage() {
  const router = useRouter();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white">
      <img src="/MIU.jpg" className="w-20 h-20" />
      <h1 className="text-4xl font-bold mb-6">Mewar International University Library</h1>
      <p className="mb-10 text-center max-w-xl">
        Welcome! Choose your portal to continue.
      </p>
      <div className="flex gap-6">
        <button
          onClick={() => router.push("/login?type=student")}
          className="bg-emerald-500 hover:bg-emerald-600 px-6 py-3 rounded-lg"> Student Portal </button>
        <button
          onClick={() => router.push("/login?type=admin")}
          className="bg-gray-700 hover:bg-gray-600 px-6 py-3 rounded-lg"
        >
          Admin Portal
        </button>
      </div>
    </div>
  );
}