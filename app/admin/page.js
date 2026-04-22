"use client";
import { useEffect, useState } from "react";
import { db, auth } from "@/config/firebase";
import { useRouter } from "next/navigation";
import { collection, onSnapshot, doc, getDoc } from "firebase/firestore";

import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell
} from "recharts";

import {
  Badge,
  IconButton,
  Menu,
  MenuItem,
  Typography
} from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";
import { calculateFine } from "../utils/fine";

export default function AdminDashboard() {

  const router = useRouter();

  const [stats, setStats] = useState({
    students: 0,
    books: 0,
    lockers: 0,
    borrowed: 0,
    activeLockers: 0,
    overdue: 0,
    totalFines: 0 // ✅ NEW
  });

  const [chartData, setChartData] = useState([]);
  const [pieData, setPieData] = useState([]);

  // 🔔 Notification state
  const [anchorEl, setAnchorEl] = useState(null);
  const [overdueList, setOverdueList] = useState([]);
  const [seenOverdueIds, setSeenOverdueIds] = useState(new Set());

  const open = Boolean(anchorEl);

  const handleOpen = (event) => setAnchorEl(event.currentTarget);
  const handleClose = () => setAnchorEl(null);

  // 🔐 ROLE PROTECTION
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {

      if (!user) {
        router.replace("/login?type=admin");
        return;
      }

      const snap = await getDoc(doc(db, "users", user.uid));

      if (!snap.exists() || snap.data().role !== "admin") {
        router.replace("/dashboard");
      }

    });

    return () => unsubscribe();
  }, []);

  // 📊 DATA + REAL-TIME ALERTS
  useEffect(() => {

    const unsubUsers = onSnapshot(collection(db, "users"), (usersSnap) => {

      const totalStudents = usersSnap.docs.filter(
        d => d.data().role === "student"
      ).length;

      const unsubBooks = onSnapshot(collection(db, "books"), (booksSnap) => {

        const unsubBorrow = onSnapshot(collection(db, "borrowRecords"), (borrowSnap) => {

          const unsubLockers = onSnapshot(collection(db, "lockers"), (lockerSnap) => {

            let overdue = 0;
            let activeLockers = 0;
            let newOverdue = [];
            let totalFines = 0; // ✅ NEW

            borrowSnap.forEach(docSnap => {
              const data = docSnap.data();

              // ✅ SAFE fine calculation (fix crash)
              const fine = calculateFine(data.dueDate, data.fineCleared);
              totalFines += fine;

              // ✅ AUTO overdue detection (better than relying on status)
              const due =
                data.dueDate?.toDate?.() || new Date(data.dueDate);

              if (due && new Date() > due && !data.fineCleared) {
                overdue++;

                if (!seenOverdueIds.has(docSnap.id)) {
                  newOverdue.push({ id: docSnap.id, ...data });
                }
              }
            });

            lockerSnap.forEach(doc => {
              if (doc.data().status === "occupied") activeLockers++;
            });

            // ✅ update only NEW overdue
            if (newOverdue.length > 0) {
              setOverdueList(prev => [...newOverdue, ...prev]);

              setSeenOverdueIds(prev => {
                const updated = new Set(prev);
                newOverdue.forEach(item => updated.add(item.id));
                return updated;
              });
            }

            setStats({
              students: totalStudents,
              books: booksSnap.size,
              lockers: lockerSnap.size,
              borrowed: borrowSnap.size,
              activeLockers,
              overdue,
              totalFines // ✅ NEW
            });

            setChartData([
              { name: "Students", value: totalStudents },
              { name: "Books", value: booksSnap.size },
              { name: "Lockers", value: lockerSnap.size }
            ]);

            setPieData([
              { name: "Borrowed", value: borrowSnap.size },
              { name: "Overdue", value: overdue }
            ]);

          });

          return () => unsubLockers();
        });

        return () => unsubBorrow();
      });

      return () => unsubBooks();
    });

    return () => unsubUsers();
  }, [seenOverdueIds]);

  return (
    <div className="p-6 text-white">

      {/* HEADER */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>

        {/* 🔔 Notification Bell */}
        <IconButton onClick={handleOpen} color="inherit">
          <Badge badgeContent={overdueList.length} color="error">
            <NotificationsIcon />
          </Badge>
        </IconButton>

        <Menu anchorEl={anchorEl} open={open} onClose={handleClose}>
          {overdueList.length === 0 ? (
            <MenuItem>No overdue alerts</MenuItem>
          ) : (
            overdueList.slice(0, 5).map(item => (
              <MenuItem key={`${item.id}-${item.userId}`}>
                <Typography variant="body2">
                  📕 {item.bookTitle || "Unknown Book"}
                </Typography>
              </MenuItem>
            ))
          )}
        </Menu>
      </div>

      {/* STATS */}
      <div className="grid md:grid-cols-3 gap-6 mb-10">

        <Card title="Students" value={stats.students} />
        <Card title="Books" value={stats.books} />
        <Card title="Lockers" value={stats.lockers} />

        <Card title="Borrowed" value={stats.borrowed} />
        <Card title="Active Lockers" value={stats.activeLockers} />
        <Card title="Overdue" value={stats.overdue} />

        {/* ✅ NEW CARD */}
        <Card title="Total Fines" value={`₦${stats.totalFines}`} />

      </div>

      {/* CHARTS */}
      <div className="grid md:grid-cols-2 gap-10">

        <div className="bg-gray-900 p-6 rounded-xl">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <XAxis dataKey="name" stroke="#ccc" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-gray-900 p-6 rounded-xl">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
               <Tooltip />
              <Pie data={pieData} dataKey="value" outerRadius={100}>
                <Cell fill="#22c55e" />
                <Cell fill="#ef4444" />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

      </div>

    </div>
  );
}

function Card({ title, value }) {
  return (
    <div className="bg-gray-800 p-6 rounded-xl">
      <p>{title}</p>
      <h2 className="text-3xl font-bold">{value}</h2>
    </div>
  );
}