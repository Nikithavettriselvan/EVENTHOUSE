
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  MapPin,
  CheckCircle2,
  Ticket,
  QrCode,
  Download,
} from "lucide-react";
import Navbar from "../components/Navbar";
import api from "../api/axios";

const dateTime = (d) =>
  new Date(d).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

const TABS = ["All", "Attended"];

function statusOf(t) {
  if (t.checked_in_at) return "attended";
  if (new Date(t.event.end_time) < new Date()) return "ended";
  return "upcoming";
}

function StatusChip({ status }) {
  const styles = {
    attended: "bg-green-50 text-green-700",
    upcoming: "bg-emerald-50 text-emerald-700",
    ended: "bg-slate-100 text-slate-600",
  };

  const labels = {
    attended: "Attended",
    upcoming: "Upcoming",
    ended: "Ended",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium ${styles[status]}`}
    >
      {status === "attended" && <CheckCircle2 size={11} />}
      {labels[status]}
    </span>
  );
}

function MyTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("All");

  // Fetch registered tickets
  useEffect(() => {
    api
      .get("/registrations/mine")
      .then((res) => setTickets(res.data))
      .catch(() => setError("Could not load your tickets."))
      .finally(() => setLoading(false));
  }, []);

  // Download Certificate
  const downloadCertificate = async (registrationId, eventTitle) => {
    try {
      const res = await api.get(
        `/registrations/${registrationId}/certificate`,
        {
          responseType: "blob",
        }
      );

      const url = window.URL.createObjectURL(
        new Blob([res.data], { type: "application/pdf" })
      );

      const a = document.createElement("a");
      a.href = url;
      a.download = `${eventTitle}-certificate.pdf`;

      document.body.appendChild(a);
      a.click();
      a.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(
        "Certificate not available yet. It unlocks after the event ends."
      );
    }
  };

  // Cancel Registration
  const cancelRegistration = async (registrationId) => {
    if (!window.confirm("Cancel this registration?")) return;

    try {
      await api.delete(`/registrations/${registrationId}`);

      setTickets((prev) =>
        prev.filter((t) => t.id !== registrationId)
      );
    } catch (err) {
      alert(
        err.response?.data?.detail || "Could not cancel registration"
      );
    }
  };

  // Filter tickets
  const shown =
    tab === "Attended"
      ? tickets.filter((t) => t.checked_in_at)
      : tickets;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-900">
          My Tickets
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Manage your event passes and check-in QR codes.
        </p>

        {/* Tabs */}
        <div className="mt-5 grid grid-cols-2 rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
          {TABS.map((name) => (
            <button
              key={name}
              onClick={() => setTab(name)}
              className={`rounded-lg py-2 text-sm font-semibold ${
                tab === name
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading && (
          <p className="mt-6 text-slate-600">
            Loading...
          </p>
        )}

        {/* Error */}
        {error && (
          <p className="mt-6 text-red-600">
            {error}
          </p>
        )}

        {/* Empty State */}
        {!loading && !error && shown.length === 0 && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 text-center">
            <Ticket className="mx-auto text-slate-400" />

            <p className="mt-2 text-slate-600">
              {tab === "Attended"
                ? "You haven't attended any event yet."
                : "You haven't registered for any event yet."}
            </p>

            {tab === "All" && (
              <Link
                to="/events"
                className="mt-3 inline-block font-semibold text-indigo-600 hover:underline"
              >
                Browse events
              </Link>
            )}
          </div>
        )}

        {/* Ticket Cards */}
        <div className="mt-5 space-y-4">
          {shown.map((t) => {
            const status = statusOf(t);

            const eventEnded =
              new Date(t.event.end_time) < new Date();

            return (
              <div
                key={t.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                {/* Event Type and Status */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-indigo-50 px-2 py-1 text-[11px] font-semibold uppercase text-indigo-700">
                    {t.event.event_type}
                  </span>

                  <StatusChip status={status} />
                </div>

                {/* Event Title */}
                <Link
                  to={`/events/${t.event.id}`}
                  className="mt-3 block text-lg font-bold text-slate-900 hover:text-indigo-600"
                >
                  {t.event.title}
                </Link>

                {/* Event Date */}
                <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
                  <Calendar size={14} />
                  {dateTime(t.event.start_time)}
                </p>

                {/* Venue */}
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <MapPin
                    size={14}
                    className="text-indigo-600"
                  />

                  <div>
                    <p className="text-[10px] text-slate-500">
                      Venue
                    </p>

                    <p className="font-semibold text-slate-800">
                      {t.event.venue}
                    </p>
                  </div>
                </div>

                {/* Show QR - Upcoming Events */}
                {status === "upcoming" && (
                  <Link
                    to={`/my-tickets/${t.id}`}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    <QrCode size={16} />
                    Show QR
                  </Link>
                )}

                {/* Cancel Registration - Before Event Starts */}
                {!t.checked_in_at &&
                  new Date(t.event.start_time) > new Date() && (
                    <button
                      onClick={() => cancelRegistration(t.id)}
                      className="mt-3 w-full rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                    >
                      Cancel Registration
                    </button>
                  )}

                {/* Download Certificate - Attended + Event Ended */}
                {t.checked_in_at && eventEnded && (
                  <button
                    onClick={() =>
                      downloadCertificate(t.id, t.event.title)
                    }
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    <Download size={16} />
                    Download Certificate
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

export default MyTickets;
