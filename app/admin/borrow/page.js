"use client";

import React, { useEffect, useState } from "react";
import { db, auth } from "@/config/firebase";
import {
  collection,
  onSnapshot,
  getDoc,
  updateDoc,
  doc,
  addDoc
} from "firebase/firestore";

import {
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button
} from "@mui/material";

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import toast from "react-hot-toast";
import { calculateFine } from "@/app/utils/fine";

const formatDate = (date) => {
  if (!date) return "-";
  if (date.toDate) return date.toDate().toLocaleDateString();
  if (date.seconds) return new Date(date.seconds * 1000).toLocaleDateString();
  return "-";
};

export default function AdminBorrowPage() {
  const [records, setRecords] = useState([]);
  const [defaulters, setDefaulters] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsub = null;

    const stopAuth = auth.onAuthStateChanged((user) => {
      if (!user) {
        setRecords([]);
        setDefaulters([]);
        setLoading(false);
        return;
      }

      unsub = onSnapshot(
        collection(db, "borrowRecords"),
        async (snap) => {
          const data = await Promise.all(
            snap.docs.map(async (d) => {
              const rec = { id: d.id, ...d.data() };

              if (!rec.userName && rec.userId) {
                const u = await getDoc(doc(db, "users", rec.userId));
                rec.userName = u.exists() ? u.data().fullName : "Unknown";
              }

              if (!rec.bookTitle && rec.bookId) {
                const b = await getDoc(doc(db, "books", rec.bookId));
                rec.bookTitle = b.exists() ? b.data().title : "Unknown Book";
              }

              return rec;
            })
          );

          setRecords(data);

          const def = data
            .map((r) => {
              const fine = calculateFine(r.dueDate, r.fineCleared);
              const due = r.dueDate?.toDate?.() || new Date(r.dueDate);

              if (fine > 0 && due && new Date() > due) {
                return {
                  ...r,
                  fine,
                  dueFormatted: formatDate(r.dueDate)
                };
              }
              return null;
            })
            .filter(Boolean);

          setDefaulters(def);
          setLoading(false);
        },
        (err) => {
          console.log("Snapshot stopped:", err.message);
        }
      );
    });

    return () => {
      if (unsub) unsub();
      stopAuth();
    };
  }, []);

  const exportDefaultersPDF = () => {
    const pdf = new jsPDF();

    pdf.text("MIU Library - Defaulters Report", 14, 15);

    autoTable(pdf, {
      startY: 25,
      head: [["#", "Student", "Book", "Due Date", "Fine"]],
      body: defaulters.map((d, i) => [
        i + 1,
        d.userName,
        d.bookTitle,
        d.dueFormatted,
        `₦${d.fine}`
      ])
    });

    pdf.save("defaulters_report.pdf");
  };

  const approveReturn = async (r) => {
    await updateDoc(doc(db, "borrowRecords", r.id), {
      status: "returned"
    });

    const book = await getDoc(doc(db, "books", r.bookId));

    if (book.exists()) {
      await updateDoc(doc(db, "books", r.bookId), {
        availableCopies: (book.data().availableCopies || 0) + 1
      });
    }

    toast.success("Return approved");
  };

  const clearFine = async (r) => {
    await updateDoc(doc(db, "borrowRecords", r.id), {
      fineCleared: true
    });

    await addDoc(collection(db, "notifications"), {
      userId: r.userId,
      message: `Your fine for "${r.bookTitle}" has been cleared.`,
      createdAt: new Date(),
      read: false
    });

    toast.success("Fine cleared");
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <CircularProgress />
      </div>
    );
  }

  return (
    <div className="p-4">

      {/* MAIN TABLE */}
      <div className="flex flex-col md:flex-row justify-between gap-4 mb-6">
        <h1 className="text-xl font-bold">Admin Borrow Records</h1>

        <Button variant="contained" onClick={exportDefaultersPDF}>
          Export PDF
        </Button>
      </div>

      <TableContainer component={Paper}>
        <Table>
          <TableHead sx={{ background: "#333" }}>
            <TableRow>
              <TableCell sx={{ color: "white" }}>Student</TableCell>
              <TableCell sx={{ color: "white" }}>Book</TableCell>
              <TableCell sx={{ color: "white" }}>Due</TableCell>
              <TableCell sx={{ color: "white" }}>Status</TableCell>
              <TableCell sx={{ color: "white" }}>Fine</TableCell>
              <TableCell sx={{ color: "white" }}>Action</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {records.map((r) => {
              const fine = calculateFine(r.dueDate, r.fineCleared);

              return (
                <TableRow key={r.id}>
                  <TableCell>{r.userName || "Unknown"}</TableCell>
                  <TableCell>{r.bookTitle || "Unknown Book"}</TableCell>
                  <TableCell>{formatDate(r.dueDate)}</TableCell>
                  <TableCell>{r.status}</TableCell>

                  <TableCell>
                    ₦{fine} {r.fineCleared && "(Cleared)"}
                  </TableCell>

                  <TableCell>
                    {r.status === "return_requested" && (
                      <Button onClick={() => approveReturn(r)}>
                        Approve
                      </Button>
                    )}

                    {fine > 0 && !r.fineCleared && (
                      <Button onClick={() => clearFine(r)}>
                        Clear Fine
                      </Button>
                    )}
                  </TableCell>

                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {/* ✅ DEFAULTERS TABLE */}
      {defaulters.length > 0 && (
        <div className="mt-10">
          <h2 className="text-lg font-bold mb-4">Defaulters</h2>

          <TableContainer component={Paper}>
            <Table>
              <TableHead sx={{ background: "#111" }}>
                <TableRow>
                  <TableCell sx={{ color: "white" }}>Student</TableCell>
                  <TableCell sx={{ color: "white" }}>Book</TableCell>
                  <TableCell sx={{ color: "white" }}>Due</TableCell>
                  <TableCell sx={{ color: "white" }}>Fine</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {defaulters.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>{d.userName}</TableCell>
                    <TableCell>{d.bookTitle}</TableCell>
                    <TableCell>{d.dueFormatted}</TableCell>
                    <TableCell>₦{d.fine}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </div>
      )}

    </div>
  );
}