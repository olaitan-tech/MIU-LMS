"use client";

import { useEffect, useState } from "react";
import { auth, db } from "@/config/firebase";
import {
  collection,
  query,
  where,
  onSnapshot,
  updateDoc,
  doc,
  increment
} from "firebase/firestore";

import {
  Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Button, Chip
} from "@mui/material";

import toast from "react-hot-toast";

// ✅ SAFE DATE FORMATTER
const formatDate = (date) => {
  if (!date) return "-";

  try {
    if (date.toDate) return date.toDate().toLocaleDateString();
    if (date.seconds) return new Date(date.seconds * 1000).toLocaleDateString();
    if (date instanceof Date) return date.toLocaleDateString();
    return "-";
  } catch {
    return "-";
  }
};

// ✅ CORRECT FINE LOGIC
const calculateFineFixed = (dueDate, fineCleared) => {
  if (!dueDate || fineCleared) return 0;

  try {
    const due = dueDate?.toDate?.() || new Date(dueDate);
    const today = new Date();

    if (today <= due) return 0;

    const daysLate = Math.floor(
      (today - due) / (1000 * 60 * 60 * 24)
    );

    // ✅ 3 DAYS GRACE
    if (daysLate <= 3) return 0;

    // ✅ ₦50 PER DAY AFTER GRACE
    return (daysLate - 3) * 50;

  } catch {
    return 0;
  }
};

export default function HistoryPage() {
  const [records, setRecords] = useState([]);

  useEffect(() => {
    let unsubSnap;

    const unsubAuth = auth.onAuthStateChanged((user) => {
      if (!user) return;

      const q = query(
        collection(db, "borrowRecords"),
        where("userId", "==", user.uid)
      );

      unsubSnap = onSnapshot(
        q,
        (snapshot) => {

          const data = snapshot.docs.map((docSnap) => {
            const record = { id: docSnap.id, ...docSnap.data() };

            const fine = calculateFineFixed(
              record.dueDate,
              record.fineCleared
            );

            return { ...record, fine };
          });

          setRecords(data);
        },
        (err) => {
          console.error("SNAPSHOT ERROR:", err);
          toast.error("Permission issue or network error");
        }
      );
    });

    return () => {
      if (unsubSnap) unsubSnap();
      unsubAuth();
    };
  }, []);

  const requestReturn = async (record) => {
    try {
      await updateDoc(doc(db, "borrowRecords", record.id), {
        status: "return_requested"
      });

      await updateDoc(doc(db, "users", auth.currentUser.uid), {
        engagementScore: increment(5)
      });

      toast.success("Return requested");
    } catch (err) {
      console.error(err);
      toast.error("Failed");
    }
  };

  return (
    <div className="p-6 bg-gray-100 min-h-screen">

      <h1 className="text-2xl font-bold mb-6 text-black">
        Borrow History
      </h1>

      {records.length === 0 ? (
        <p>No records yet</p>
      ) : (
        <TableContainer component={Paper}>
          <Table>

            <TableHead sx={{ backgroundColor: "#333" }}>
              <TableRow>
                <TableCell sx={{ color: "white" }}>Book</TableCell>
                <TableCell sx={{ color: "white" }}>Borrowed</TableCell>
                <TableCell sx={{ color: "white" }}>Due</TableCell>
                <TableCell sx={{ color: "white" }}>Status</TableCell>
                <TableCell sx={{ color: "white" }}>Fine</TableCell>
                <TableCell sx={{ color: "white" }}>Action</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {records.map((record) => (
                <TableRow key={record.id}>

                  {/* ✅ OLD DATA SAFE */}
                  <TableCell>
                    {record.bookTitle || "Unknown Book"}
                  </TableCell>

                  <TableCell>{formatDate(record.borrowDate)}</TableCell>
                  <TableCell>{formatDate(record.dueDate)}</TableCell>

                  <TableCell>
                    <Chip label={record.status || "unknown"} />
                  </TableCell>

                  <TableCell>
                    {record.fineCleared
                      ? "Cleared"
                      : `₦${record.fine}`}
                  </TableCell>

                  <TableCell>
                    {(record.status === "borrowed" || record.status === "overdue") && (
                      <Button onClick={() => requestReturn(record)}>
                        Request Return
                      </Button>
                    )}
                  </TableCell>

                </TableRow>
              ))}
            </TableBody>

          </Table>
        </TableContainer>
      )}
    </div>
  );
}