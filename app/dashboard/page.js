"use client";

import { useEffect, useState, useRef } from "react";
import { auth, db } from "@/config/firebase";
import { useRouter } from "next/navigation";
import {
  doc, getDoc, collection, query, where,
  onSnapshot, addDoc, getDocs, updateDoc
} from "firebase/firestore";
import { jsPDF } from "jspdf";
import toast from "react-hot-toast";
import { calculateFine } from "../utils/fine";

export default function Dashboard() {
  const router = useRouter();

  const [studentData, setStudentData] = useState(null);
  const [borrowRecords, setBorrowRecords] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [rank, setRank] = useState(null);

  const [fineAmount, setFineAmount] = useState(0);
  const [fineStatus, setFineStatus] = useState("Cleared");
  const [engagementScore, setEngagementScore] = useState(0);

  const [mostBorrowedBook, setMostBorrowedBook] = useState(null);
  const [recommendation, setRecommendation] = useState("");

  const [showNotifications, setShowNotifications] = useState(false);
  const [loading, setLoading] = useState(true);

  // track shown notifications (avoid repeat toast)
  const shownNotifications = useRef(new Set());

  // CERTIFICATE
  const generateCertificate = () => {
    const doc = new jsPDF("landscape");
    const logo = "/MIU.jpg";

    doc.setFillColor(30, 64, 175);
    doc.rect(0, 0, 297, 210, "F");

    doc.setFillColor(234, 179, 8);
    doc.rect(0, 170, 297, 40, "F");

    doc.setDrawColor(255, 215, 0);
    doc.setLineWidth(3);
    doc.rect(10, 10, 277, 190);

    doc.addImage(logo, "JPG", 20, 20, 35, 35);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(28);
    doc.text("CERTIFICATE OF EXCELLENCE", 148, 60, { align: "center" });

    doc.setFontSize(16);
    doc.text("Awarded to", 148, 85, { align: "center" });

    doc.setTextColor(16, 185, 129);
    doc.setFontSize(26);
    doc.text(studentData.fullName, 148, 105, { align: "center" });

    doc.setTextColor(255, 255, 255);
    doc.text("Outstanding library engagement", 148, 125, { align: "center" });

    doc.text(`Score: ${engagementScore}`, 148, 145, { align: "center" });

    doc.save("certificate.pdf");
  };

  useEffect(() => {
    let unsubBorrow, unsubNotif;

    auth.onAuthStateChanged(async (user) => {
      if (!user) return router.replace("/login?type=student");

      const userDoc = await getDoc(doc(db, "users", user.uid));
      const userData = userDoc.data();
      setStudentData(userData);

      // MOST BORROWED BOOK
      const booksSnap = await getDocs(collection(db, "books"));
      const books = booksSnap.docs.map(d => ({ id: d.id, ...d.data() }));

      const sortedBooks = books.sort(
        (a, b) => (b.borrowCount || 0) - (a.borrowCount || 0)
      );

      setMostBorrowedBook(sortedBooks[0]);

      if (sortedBooks[0]) {
        setRecommendation(`Try "${sortedBooks[0].title}" - trending now 🔥`);
      }

      // LEADERBOARD
      const usersSnap = await getDocs(collection(db, "users"));
      const students = usersSnap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(u => u.role === "student");

      const sorted = students.sort(
        (a, b) => (b.engagementScore || 0) - (a.engagementScore || 0)
      );

      setLeaderboard(sorted.slice(0, 5));
      const userRank = sorted.findIndex(u => u.id === user.uid) + 1;
      setRank(userRank);

      // CERTIFICATE NOTIFICATION
      if (userRank === 1 && !userData.certificateNotified) {
        await addDoc(collection(db, "notifications"), {
          userId: user.uid,
          message: "You earned a certificate!",
          createdAt: new Date(),
          read: false
        });

        await updateDoc(doc(db, "users", user.uid), {
          certificateNotified: true
        });
      }

      // BORROW RECORDS
      const borrowQ = query(
        collection(db, "borrowRecords"),
        where("userId", "==", user.uid)
      );

      unsubBorrow = onSnapshot(borrowQ, (snap) => {
        const records = snap.docs.map(d => ({ id: d.id, ...d.data() }));

        let fine = 0;
        let score = 0;
        const today = new Date();

        records.forEach(r => {
          if (!r.dueDate) return;

          const due = r.dueDate.toDate();

          if (today > due && !r.fineCleared) {
            fine += calculateFine(r.dueDate, r.fineCleared);
          }

          if (r.status === "returned") score += 10;
        });

        setBorrowRecords(records);
        setFineAmount(fine);
        setFineStatus(fine > 0 ? "Unpaid" : "Cleared");
        setEngagementScore(score);
        setLoading(false);
      });

      // NOTIFICATIONS (REAL-TIME + SMART TOAST)
      const notifQ = query(
        collection(db, "notifications"),
        where("userId", "==", user.uid)
      );

      unsubNotif = onSnapshot(notifQ, (snap) => {
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));

        //  toast only NEW ones
        data.forEach(n => {
          if (!shownNotifications.current.has(n.id)) {
            toast.success(n.message);
            shownNotifications.current.add(n.id);
          }
        });

        setNotifications(data);
      });
    });

    return () => {
      unsubBorrow && unsubBorrow();
      unsubNotif && unsubNotif();
    };
  }, [router]);

  //  MARK AS READ (when clicked)
  const markAsRead = async (n) => {
    await updateDoc(doc(db, "notifications", n.id), {
      read: true
    });
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  if (loading) return <p className="p-6 text-white">Loading...</p>;

  return (
    <div className="p-6 bg-gray-900 min-h-screen text-white">

      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">
          Welcome, {studentData?.fullName}
        </h1>

        {/*  NOTIFICATION */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="text-xl"> 🔔</button>

          {/* BADGE */}
          {unreadCount > 0 && (
            <span className="absolute -top-2 -right-2 bg-red-500 text-xs px-2 rounded-full">
              {unreadCount}
            </span>
          )}

          {/* DROPDOWN */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-72 bg-gray-800 p-3 rounded shadow-lg z-50 max-h-80 overflow-y-auto">

              {notifications.length === 0 && (
                <p className="text-sm text-gray-400">No notifications</p>
              )}

              {notifications.map(n => (
                <div
                  key={n.id}
                  onClick={() => markAsRead(n)}
                  className={`p-2 text-sm border-b cursor-pointer hover:bg-gray-700 ${
                    !n.read ? "bg-gray-700" : ""
                  }`}
                >
                  {n.message}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Stat title="Borrowed" value={borrowRecords.length} />
        <Stat title="Fine" value={`₦${fineAmount}`} />
        <Stat title="Status" value={fineStatus} />
        <Stat title="Score" value={engagementScore} />
      </div>

      {/* MOST BORROWED */}
      {mostBorrowedBook && (
        <Section title="🔥 Most Borrowed Book">
          <p className="font-bold">{mostBorrowedBook.title}</p>
        </Section>
      )}

      {/* RECOMMENDATION */}
      {recommendation && (
        <Section title="Recommendation">
          <p>{recommendation}</p>
        </Section>
      )}

      {/* LEADERBOARD */}
      <Section title="🏆 Leaderboard">
        <p>Your Rank: #{rank}</p>
        {leaderboard.map((s, i) => (
          <p key={s.id}>{i + 1}. {s.fullName}</p>
        ))}
      </Section>

      {/* CERTIFICATE */}
      {rank === 1 && (
        <button
          onClick={generateCertificate}
          className="mt-6 bg-yellow-500 px-5 py-2 rounded text-black"
        >
           Download Certificate
        </button>
      )}
    </div>
  );
}

function Stat({ title, value }) {
  return (
    <div className="bg-gray-800 p-3 rounded text-center">
      <p className="text-xs text-gray-400">{title}</p>
      <h2 className="text-lg font-bold">{value}</h2>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-gray-800 p-4 rounded mb-4">
      <h2 className="font-semibold mb-2">{title}</h2>
      {children}
    </div>
  );
}