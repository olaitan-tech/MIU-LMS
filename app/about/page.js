"use client";

import Image from "next/image";

export default function AboutPage() {
  return (
    <div className="bg-gray-900 text-white min-h-screen px-4 md:px-10 py-10">

      <div className="text-center max-w-3xl mx-auto mb-12">
        <h1 className="text-3xl md:text-5xl font-bold mb-4">
          About MIU Library System
        </h1>
        <p className="text-gray-400 text-sm md:text-lg">
          A smart library management system designed to improve borrowing,
          tracking, and accountability within university libraries.
        </p>
      </div>

      <div className="flex justify-center mb-12">
        <Image
          src="/lib.png" 
          alt="library"
          width={600}
          height={300}
          className="rounded-xl object-cover w-full max-w-4xl h-48 md:h-72"
        />
      </div>

      {/* PROJECT OVERVIEW */}
      <div className="grid md:grid-cols-2 gap-10 mb-16">

        <div>
          <h2 className="text-2xl font-semibold mb-4">Project Overview</h2>
          <p className="text-gray-400 leading-relaxed">
            The MIU Library Management System is built to solve common
            challenges faced in manual library operations. It provides
            real-time tracking of borrowed books, automated overdue detection,
            fine calculation, and role-based access for students and
            administrators.
          </p>
        </div>

        <div>
          <h2 className="text-2xl font-semibold mb-4">Objectives</h2>
          <ul className="text-gray-400 space-y-2">
            <li>• Automate book borrowing and return process</li>
            <li>• Reduce loss of books</li>
            <li>• Enforce borrowing restrictions</li>
            <li>• Improve student accountability</li>
            <li>• Provide admin-level monitoring tools</li>
          </ul>
        </div>

      </div>

      {/* FEATURES */}
      <div className="mb-16">
        <h2 className="text-2xl font-semibold mb-8 text-center">
          Key Features
        </h2>

        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6">

          <Feature title="Smart Borrowing" desc="Students can borrow up to 3 books with restriction rules." />
          <Feature title="Overdue Detection" desc="Automatic detection and blocking for overdue books." />
          <Feature title="Fine System" desc="Real-time fine calculation and admin clearing system." />
          <Feature title="Admin Dashboard" desc="Monitor students, books, and borrow activity." />
          <Feature title="PDF Reports" desc="Generate structured defaulters reports." />
          <Feature title="Real-time Updates" desc="Live database updates using Firebase." />

        </div>
      </div>

      {/* TECH STACK */}
      <div className="text-center max-w-3xl mx-auto">
        <h2 className="text-2xl font-semibold mb-4">Technology Stack</h2>
        <p className="text-gray-400">
          Built using Next.js, Firebase (Authentication & Firestore),
          Tailwind CSS, Material UI, and Recharts for data visualization.
        </p>
      </div>

    </div>
  );
}


//  FEATURE CARD
function Feature({ title, desc }) {
  return (
    <div className="bg-gray-800 p-5 rounded-xl hover:bg-gray-700 transition">
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-sm text-gray-400">{desc}</p>
    </div>
  );
}