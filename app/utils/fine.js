export const calculateFine = (dueDate, fineCleared) => {
  if (!dueDate || fineCleared) return 0;

  try {
    const now = new Date();

    // Handle Firestore Timestamp OR normal Date
    const due =
      typeof dueDate?.toDate === "function"
        ? dueDate.toDate()
        : new Date(dueDate);

    // Not overdue
    if (now <= due) return 0;

    // ✅ Use FLOOR (not CEIL)
    const daysLate = Math.floor(
      (now - due) / (1000 * 60 * 60 * 24)
    );

    // ✅ 3-day grace period
    if (daysLate <= 3) return 0;

    const chargeableDays = daysLate - 3;

    // ✅ ₦50/day with cap ₦1500
    return Math.min(chargeableDays * 50, 1500);

  } catch (err) {
    console.error("Fine calc error:", err);
    return 0;
  }
};