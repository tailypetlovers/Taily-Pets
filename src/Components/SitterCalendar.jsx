import React, { useState, useEffect } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { firestore } from "../Service/firebase";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";

export default function SitterCalendar({ sitterId }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sitterId, currentDate]);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const q = query(
        collection(firestore, "Bookings"),
        where("providerId", "==", sitterId),
        where("status", "in", ["Pending", "Accepted"])
      );
      const snapshot = await getDocs(q);
      const bookingsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        fromDate: doc.data().fromDate?.toDate(),
        toDate: doc.data().toDate?.toDate(),
      }));
      setBookings(bookingsData);
    } catch (err) {
      console.error("Error fetching bookings:", err);
    }
    setLoading(false);
  };

  // Get the first day of the month
  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  };

  // Get the last day of the month
  const getLastDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0);
  };

  // Get days to display (including prev/next month padding)
  const getCalendarDays = () => {
    const firstDay = getFirstDayOfMonth(currentDate);
    const lastDay = getLastDayOfMonth(currentDate);
    const startingDayOfWeek = firstDay.getDay(); // 0 = Sunday

    const days = [];

    // Add previous month's days to fill the week
    const prevMonthLastDay = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      0
    ).getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      days.push({
        day: prevMonthLastDay - i,
        date: new Date(
          currentDate.getFullYear(),
          currentDate.getMonth() - 1,
          prevMonthLastDay - i
        ),
        isCurrentMonth: false,
      });
    }

    // Add current month's days
    for (let day = 1; day <= lastDay.getDate(); day++) {
      days.push({
        day,
        date: new Date(currentDate.getFullYear(), currentDate.getMonth(), day),
        isCurrentMonth: true,
      });
    }

    // Add next month's days to complete the grid
    const remainingDays = 42 - days.length; // 6 weeks * 7 days
    for (let day = 1; day <= remainingDays; day++) {
      days.push({
        day,
        date: new Date(
          currentDate.getFullYear(),
          currentDate.getMonth() + 1,
          day
        ),
        isCurrentMonth: false,
      });
    }

    return days;
  };

  // Check if a date has a booking
  const getBookingsForDate = (date) => {
    const dateStr = date.toDateString();
    return bookings.filter((booking) => {
      if (!booking.fromDate || !booking.toDate) return false;
      const from = new Date(booking.fromDate).toDateString();
      const to = new Date(booking.toDate).toDateString();
      const fromTime = new Date(from).getTime();
      const toTime = new Date(to).getTime();
      const currentTime = new Date(dateStr).getTime();
      return currentTime >= fromTime && currentTime <= toTime;
    });
  };

  // Navigate months
  const goToPreviousMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1)
    );
  };

  const goToNextMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1)
    );
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const monthName = currentDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const calendarDays = getCalendarDays();
  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <CalendarIcon size={24} className="text-orange-500" />
          My Calendar
        </h2>
        <button
          onClick={goToToday}
          className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition text-sm"
        >
          Today
        </button>
      </div>

      {/* Month Navigation */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={goToPreviousMonth}
          className="p-2 hover:bg-gray-100 rounded-full transition"
        >
          <ChevronLeft size={24} />
        </button>
        <h3 className="text-xl font-semibold text-gray-700">{monthName}</h3>
        <button
          onClick={goToNextMonth}
          className="p-2 hover:bg-gray-100 rounded-full transition"
        >
          <ChevronRight size={24} />
        </button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mb-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-yellow-200 border border-yellow-400 rounded"></div>
          <span className="text-gray-600">Pending</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-200 border border-green-400 rounded"></div>
          <span className="text-gray-600">Accepted</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gray-100 border border-gray-300 rounded"></div>
          <span className="text-gray-600">Available</span>
        </div>
      </div>

      {loading ? (
        <p className="text-center text-gray-500 py-10">Loading calendar...</p>
      ) : (
        <div className="grid grid-cols-7 gap-1">
          {/* Week day headers */}
          {weekDays.map((day) => (
            <div
              key={day}
              className="text-center font-semibold text-gray-600 text-sm py-2"
            >
              {day}
            </div>
          ))}

          {/* Calendar days */}
          {calendarDays.map((dayObj, index) => {
            const dayBookings = getBookingsForDate(dayObj.date);
            const hasBookings = dayBookings.length > 0;
            const isToday =
              dayObj.date.toDateString() === new Date().toDateString();
            const isPending = dayBookings.some((b) => b.status === "Pending");
            const isAccepted = dayBookings.some((b) => b.status === "Accepted");

            return (
              <div
                key={index}
                className={`
                  relative min-h-[80px] p-2 border rounded-lg transition-all cursor-pointer
                  ${!dayObj.isCurrentMonth ? "bg-gray-50 text-gray-400" : "bg-white"}
                  ${isToday ? "ring-2 ring-orange-500" : ""}
                  ${
                    hasBookings
                      ? isPending
                        ? "bg-yellow-100 border-yellow-400 hover:bg-yellow-200"
                        : "bg-green-100 border-green-400 hover:bg-green-200"
                      : "hover:bg-gray-50"
                  }
                `}
                title={
                  hasBookings
                    ? dayBookings
                        .map(
                          (b) =>
                            `${b.userName} - ${b.serviceType} (${b.status})`
                        )
                        .join("\n")
                    : ""
                }
              >
                <div className="text-sm font-semibold">{dayObj.day}</div>
                {hasBookings && (
                  <div className="mt-1 space-y-1">
                    {dayBookings.slice(0, 2).map((booking, i) => (
                      <div
                        key={i}
                        className={`text-xs px-1 py-0.5 rounded truncate ${
                          booking.status === "Pending"
                            ? "bg-yellow-300 text-yellow-900"
                            : "bg-green-300 text-green-900"
                        }`}
                      >
                        {booking.userName?.split(" ")[0]}
                      </div>
                    ))}
                    {dayBookings.length > 2 && (
                      <div className="text-xs text-gray-600 font-medium">
                        +{dayBookings.length - 2} more
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Upcoming Bookings Summary */}
      {bookings.length > 0 && (
        <div className="mt-6 pt-6 border-t">
          <h3 className="font-semibold text-gray-700 mb-3">
            Upcoming Bookings ({bookings.length})
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {bookings
              .sort((a, b) => a.fromDate - b.fromDate)
              .map((booking) => (
                <div
                  key={booking.id}
                  className={`flex items-center justify-between p-3 rounded-lg text-sm ${
                    booking.status === "Pending"
                      ? "bg-yellow-50 border border-yellow-200"
                      : "bg-green-50 border border-green-200"
                  }`}
                >
                  <div>
                    <p className="font-medium text-gray-800">
                      {booking.userName}
                    </p>
                    <p className="text-gray-600 text-xs">
                      {booking.fromDate?.toLocaleDateString()} -{" "}
                      {booking.toDate?.toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 rounded text-xs font-semibold ${
                      booking.status === "Pending"
                        ? "bg-yellow-200 text-yellow-800"
                        : "bg-green-200 text-green-800"
                    }`}
                  >
                    {booking.status}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
