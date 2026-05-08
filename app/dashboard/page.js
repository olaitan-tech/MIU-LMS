"use client";

import { useEffect, useState, useRef } from "react";
import { auth, db } from "@/config/firebase";
import { useRouter } from "next/navigation";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  getDocs,
  updateDoc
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

  const shownNotifications = useRef(new Set());

  // CERTIFICATE
  const generateCertificate = () => {

    if (!studentData) return;

    const pdf = new jsPDF("landscape");
    const logo = "/MIU.jpg";

    pdf.setFillColor(30, 64, 175);
    pdf.rect(0, 0, 297, 210, "F");

    pdf.setFillColor(234, 179, 8);
    pdf.rect(0, 170, 297, 40, "F");

    pdf.setDrawColor(255, 215, 0);
    pdf.setLineWidth(3);
    pdf.rect(10, 10, 277, 190);

    pdf.addImage(logo, "JPG", 20, 20, 35, 35);

    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(28);
    pdf.text("CERTIFICATE OF EXCELLENCE", 148, 60, {
      align: "center"
    });

    pdf.setFontSize(16);
    pdf.text("Awarded to", 148, 85, {
      align: "center"
    });

    pdf.setTextColor(16, 185, 129);
    pdf.setFontSize(26);
    pdf.text(studentData.fullName || "Student", 148, 105, {
      align: "center"
    });

    pdf.setTextColor(255, 255, 255);
    pdf.text("Outstanding library engagement", 148, 125, {
      align: "center"
    });

    pdf.text(`Score: ${engagementScore}`, 148, 145, {
      align: "center"
    });

    pdf.save("certificate.pdf");
  };

  useEffect(() => {

    let unsubBorrow = null;
    let unsubNotif = null;

    const unsubscribeAuth = auth.onAuthStateChanged(async (user) => {

      // ✅ FIX LOGOUT SNAPSHOT ERROR
      if (!user) {

        unsubBorrow && unsubBorrow();
        unsubNotif && unsubNotif();

        setLoading(false);

        router.replace("/login?type=student");
        return;
      }

      try {

        const userDoc = await getDoc(doc(db, "users", user.uid));

        if (!userDoc.exists()) {
          toast.error("User profile missing");
          router.replace("/login?type=student");
          return;
        }

        const userData = userDoc.data();

        setStudentData(userData);

        // BOOKS
        const booksSnap = await getDocs(collection(db, "books"));

        const books = booksSnap.docs.map((d) => ({
          id: d.id,
          ...d.data()
        }));

        const sortedBooks = [...books].sort(
          (a, b) => (b.borrowCount || 0) - (a.borrowCount || 0)
        );

        setMostBorrowedBook(sortedBooks[0] || null);

        if (sortedBooks[0]) {
          setRecommendation(
            `Try "${sortedBooks[0].title}" - trending now 🔥`
          );
        }

        // LEADERBOARD
        const usersSnap = await getDocs(collection(db, "users"));

        const students = usersSnap.docs
          .map((d) => ({
            id: d.id,
            ...d.data()
          }))
          .filter((u) => u.role === "student");

        const sortedStudents = [...students].sort(
          (a, b) => (b.engagementScore || 0) - (a.engagementScore || 0)
        );

        setLeaderboard(sortedStudents.slice(0, 5));

        const userRank =
          sortedStudents.findIndex((u) => u.id === user.uid) + 1;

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

        unsubBorrow = onSnapshot(
          borrowQ,
          (snap) => {

            const records = snap.docs.map((d) => ({
              id: d.id,
              ...d.data()
            }));

            let fine = 0;
            let score = 0;

            const today = new Date();

            records.forEach((r) => {

              if (!r.dueDate) return;

              const due =
                r.dueDate?.toDate?.() || new Date(r.dueDate);

              if (today > due && !r.fineCleared) {
                fine += calculateFine(
                  r.dueDate,
                  r.fineCleared
                );
              }

              if (r.status === "returned") {
                score += 10;
              }
            });

            setBorrowRecords(records);
            setFineAmount(fine);
            setFineStatus(fine > 0 ? "Unpaid" : "Cleared");
            setEngagementScore(score);
            setLoading(false);
          },
          (err) => {
            console.error(err);
          }
        );

        // NOTIFICATIONS
        const notifQ = query(
          collection(db, "notifications"),
          where("userId", "==", user.uid)
        );

        unsubNotif = onSnapshot(
          notifQ,
          (snap) => {

            const data = snap.docs.map((d) => ({
              id: d.id,
              ...d.data()
            }));

            data.forEach((n) => {

              if (!shownNotifications.current.has(n.id)) {

                toast.success(n.message);

                shownNotifications.current.add(n.id);
              }
            });

            setNotifications(data);
          },
          (err) => {
            console.error(err);
          }
        );

      } catch (err) {

        console.error(err);
        toast.error("Dashboard failed to load");
      }
    });

    return () => {

      unsubBorrow && unsubBorrow();
      unsubNotif && unsubNotif();
      unsubscribeAuth();
    };

  }, [router]);

  const markAsRead = async (n) => {

    try {

      await updateDoc(doc(db, "notifications", n.id), {
        read: true
      });

    } catch (err) {
      console.error(err);
    }
  };

  const unreadCount =
    notifications.filter((n) => !n.read).length;

  if (loading) {
    return (
      <p className="p-6 text-white">
        Loading...
      </p>
    );
  }

  return (
    <div className="p-6 bg-gray-900 min-h-screen text-white">

      <div className="flex justify-between items-center mb-6">

        <h1 className="text-2xl font-bold">
          Welcome, {studentData?.fullName}
        </h1>

        <div className="relative">

          <button
            onClick={() =>
              setShowNotifications(!showNotifications)
            }
            className="text-xl"
          >
            🔔
          </button>

          {unreadCount > 0 && (
            <span className="absolute -top-2 -right-2 bg-red-500 text-xs px-2 rounded-full">
              {unreadCount}
            </span>
          )}

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-72 bg-gray-800 p-3 rounded shadow-lg z-50 max-h-80 overflow-y-auto">

              {notifications.length === 0 && (
                <p className="text-sm text-gray-400">
                  No notifications
                </p>
              )}

              {notifications.map((n) => (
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

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">

        <Stat title="Borrowed" value={borrowRecords.length} />

        <Stat title="Fine" value={`₦${fineAmount}`} />

        <Stat title="Status" value={fineStatus} />

        <Stat title="Score" value={engagementScore} />

      </div>

      {mostBorrowedBook && (
        <Section title="🔥 Most Borrowed Book">
          <p className="font-bold">
            {mostBorrowedBook.title}
          </p>
        </Section>
      )}

      {recommendation && (
        <Section title="Recommendation">
          <p>{recommendation}</p>
        </Section>
      )}

      <Section title="🏆 Leaderboard">

        <p>Your Rank: #{rank}</p>

        {leaderboard.map((s, i) => (
          <p key={s.id}>
            {i + 1}. {s.fullName}
          </p>
        ))}
      </Section>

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
      <p className="text-xs text-gray-400">
        {title}
      </p>

      <h2 className="text-lg font-bold">
        {value}
      </h2>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-gray-800 p-4 rounded mb-4">

      <h2 className="font-semibold mb-2">
        {title}
      </h2>

      {children}
    </div>
  );
}