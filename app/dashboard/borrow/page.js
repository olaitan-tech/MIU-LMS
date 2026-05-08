"use client";

import { useEffect, useState } from "react";
import { auth, db } from "@/config/firebase";
import {
  collection,
  query,
  where,
  onSnapshot,
  getDocs,
  doc,
  runTransaction
} from "firebase/firestore";

import {
  Table, TableBody, TableCell,
  TableContainer, TableHead,
  TableRow, Paper, Button
} from "@mui/material";

import toast from "react-hot-toast";
import { calculateFine } from "@/app/utils/fine";

export default function BorrowPage() {
  const [books, setBooks] = useState([]);
  const [topBookId, setTopBookId] = useState(null);

  // ✅ LIVE BOOKS
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "books"), (snap) => {
      const data = snap.docs.map((d) => ({
        id: d.id,
        ...d.data()
      }));

      setBooks(data);

      const sorted = [...data].sort(
        (a, b) => (b.borrowCount || 0) - (a.borrowCount || 0)
      );

      setTopBookId(sorted[0]?.id || null);
    });

    return () => unsub();
  }, []);

  // 🔒 TRANSACTION SAFE BORROW
  const handleBorrow = async (book) => {
    const user = auth.currentUser;
    if (!user) return toast.error("Login required");

    try {
      await runTransaction(db, async (transaction) => {

        const userRef = doc(db, "users", user.uid);
        const bookRef = doc(db, "books", book.id);

        const userSnap = await transaction.get(userRef);
        const bookSnap = await transaction.get(bookRef);

        if (!userSnap.exists()) throw new Error("User profile missing");
        if (!bookSnap.exists()) throw new Error("Book not found");

        const userData = userSnap.data();
        const bookData = bookSnap.data();

        if ((bookData.availableCopies || 0) <= 0) {
          throw new Error("Book not available");
        }

        // 🔍 GET USER RECORDS
        const borrowQuery = query(
          collection(db, "borrowRecords"),
          where("userId", "==", user.uid)
        );

        const snap = await getDocs(borrowQuery);
        const records = snap.docs.map((d) => ({
          id: d.id,
          ...d.data()
        }));

        let totalFine = 0;
        let hasOverdue = false;

        const updates = [];

        records.forEach((r) => {
          const fine = calculateFine(r.dueDate, r.fineCleared);
          totalFine += fine;

          // ✅ AUTO OVERDUE UPDATE
          if (
            fine > 0 &&
            r.status === "borrowed"
          ) {
            const ref = doc(db, "borrowRecords", r.id);
            updates.push({ ref });
            hasOverdue = true;
          }

          if (
            fine > 0 &&
            (r.status === "borrowed" || r.status === "overdue")
          ) {
            hasOverdue = true;
          }
        });

        // 🔥 APPLY OVERDUE STATUS UPDATE
        updates.forEach(({ ref }) => {
          transaction.update(ref, { status: "overdue" });
        });

        if (hasOverdue) throw new Error("Overdue books exist");
        if (totalFine > 0) throw new Error(`Pay fine: ₦${totalFine}`);

        const active = records.filter(r => r.status === "borrowed");

        if (active.some(r => r.bookId === book.id)) {
          throw new Error("Already borrowed");
        }

        if (active.length >= 3) {
          throw new Error("Max 3 books allowed");
        }

        // 📅 Due date
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 7);

        // 🆕 CREATE RECORD
        const newRef = doc(collection(db, "borrowRecords"));

        transaction.set(newRef, {
          userId: user.uid,
          userName: userData.fullName || "Unknown",
          bookId: book.id,
          bookTitle: bookData.title || "Unknown Book",
          borrowDate: new Date(),
          dueDate,
          status: "borrowed",
          fineCleared: false
        });

        // 📚 UPDATE BOOK
        transaction.update(bookRef, {
          availableCopies: (bookData.availableCopies || 0) - 1,
          borrowCount: (bookData.borrowCount || 0) + 1
        });

        // 👤 UPDATE USER
        transaction.update(userRef, {
          borrowCount: (userData.borrowCount || 0) + 1,
          engagementScore: (userData.engagementScore || 0) + 2
        });

      });

      toast.success("Book borrowed successfully");

    } catch (err) {
      console.error("BORROW ERROR:", err);
      toast.error(err.message || "Borrow failed");
    }
  };

  return (
    <div className="p-4 md:p-6 bg-gray-900 min-h-screen text-white">

      <h1 className="text-xl md:text-2xl font-bold mb-6">
        Borrow Books
      </h1>

      <TableContainer component={Paper}>
        <Table>

          <TableHead sx={{ backgroundColor: "#111" }}>
            <TableRow>
              <TableCell sx={{ color: "white" }}>Title</TableCell>
              <TableCell sx={{ color: "white" }}>Author</TableCell>
              <TableCell sx={{ color: "white" }}>Available</TableCell>
              <TableCell sx={{ color: "white" }}>Borrow Count</TableCell>
              <TableCell sx={{ color: "white" }}>Action</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {books.map((book) => (
              <TableRow key={book.id}>

                <TableCell>
                  {book.title || "Untitled"}
                  {book.id === topBookId && " ⭐"}
                </TableCell>

                <TableCell>{book.author || "-"}</TableCell>
                <TableCell>{book.availableCopies ?? 0}</TableCell>
                <TableCell>{book.borrowCount ?? 0}</TableCell>

                <TableCell>
                  <Button
                    variant="contained"
                    disabled={(book.availableCopies || 0) <= 0}
                    onClick={() => handleBorrow(book)}
                  >
                    Borrow
                  </Button>
                </TableCell>

              </TableRow>
            ))}
          </TableBody>

        </Table>
      </TableContainer>

    </div>
  );
}