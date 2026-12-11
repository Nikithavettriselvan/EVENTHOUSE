
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft, Calendar, MapPin, Building2, Hourglass, Users, Clock, UserPlus,
  CheckCircle2, Search, ScanLine, Pencil, Download,
} from "lucide-react";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

const dateOnly = (d) =>
  new Date(d).toLocaleDateString("en-IN", { dateStyle: "medium" });

const timeOnly = (d) =>
  new Date(d).toLocaleTimeString("en-IN", { timeStyle: "short" });

const dateTime = (d) =>
  new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function closesIn(deadline) {
  const ms = new Date(deadline) - new Date();
  if (ms <= 0) return "Registration closed";

  const hours = Math.floor(ms / 36e5);

  if (hours < 1) return `Closes in ${Math.max(1, Math.floor(ms / 6e4))} min`;
  if (hours < 48) return `Closes in ${hours} hours`;

  return `Closes in ${Math.floor(hours / 24)} days`;
}

function InfoCell({ icon: Icon, label, value, sub }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600">
        <Icon size={16} />
      </span>

      <div className="min-w-0">
        <p className="text-[11px] font-medium text-slate-500">{label}</p>
        <p className="text-sm font-semibold text-slate-900">{value}</p>
        {sub && <p className="text-xs text-slate-500">{sub}</p>}
      </div>
    </div>
  );
}

function StatusChip({ attendee, ended }) {
  if (attendee.checked_in_at) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-1 text-[11px] font-medium text-green-700">
        <CheckCircle2 size={11} /> Attended · {timeOnly(attendee.checked_in_at)}
      </span>
    );
  }

  return ended ? (
    <span className="rounded-full bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700">
      Absent
    </span>
  ) : (
    <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">
      Not yet
    </span>
  );
}

function AttendeesPanel({ eventId, attendees, loading, error, ended, event }) {
  const [tab, setTab] = useState("registered");
  const [query, setQuery] = useState("");
  const [downloading, setDownloading] = useState(false);

  const attendedCount = attendees.filter((a) => a.checked_in_at).length;
  const restCount = attendees.length - attendedCount;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();

    return attendees.filter((a) => {
      const tabOk = tab === "registered" || a.checked_in_at;

      const searchOk =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        (a.register_number || "").toLowerCase().includes(q);

      return tabOk && searchOk;
    });
  }, [attendees, tab, query]);

  const stats = [
    { label: "Registered", value: attendees.length },
    { label: "Attended", value: attendedCount },
    { label: ended ? "Absent" : "Pending", value: restCount },
  ];

  // Download registered or attended students as Excel
  const handleDownload = async () => {
    setDownloading(true);

    try {
      const res = await api.get(`/registrations/events/${eventId}/export`, {
        params: { type: tab },
        responseType: "blob",
      });

      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");

      a.href = url;
      a.download = `${tab}-students.xlsx`;

      document.body.appendChild(a);
      a.click();
      a.remove();

      URL.revokeObjectURL(url);
    } catch {
      alert("Could not download the file.");
    } finally {
      setDownloading(false);
    }
  };

  // Download event report as PDF
  const downloadReport = async () => {
    try {
      const res = await api.get(`/registrations/events/${event.id}/report`, {
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(
        new Blob([res.data], { type: "application/pdf" })
      );

      const a = document.createElement("a");
      a.href = url;
      a.download = `${event.title}-report.pdf`;

      document.body.appendChild(a);
      a.click();
      a.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert("Report is available only after the event ends.");
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Attendees</h2>

      <div className="mt-4 grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] font-medium uppercase text-slate-500">
              {s.label}
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {s.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm">
          {[
            ["registered", `Registered (${attendees.length})`],
            ["attended", `Attended (${attendedCount})`],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-md px-3 py-1 ${
                tab === key
                  ? "bg-white font-medium text-indigo-700 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
          <Search size={14} className="text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name, email or reg. no"
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 sm:w-48"
          />
        </div>
      </div>

      {/* Download buttons */}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={handleDownload}
          disabled={downloading || shown.length === 0}
          className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <Download size={14} />
          {downloading
            ? "Preparing..."
            : `Download ${tab === "attended" ? "attended" : "registered"} (Excel)`}
        </button>

        {ended && (
          <button
            onClick={downloadReport}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Download size={14} />
            Download Report (PDF)
          </button>
        )}
      </div>

      {loading && <p className="mt-4 text-sm text-slate-600">Loading...</p>}
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {!loading && !error && shown.length === 0 && (
        <p className="mt-4 text-sm text-slate-600">
          {query
            ? "No one matches your search."
            : tab === "attended"
            ? "No one has checked in yet."
            : "No registrations yet."}
        </p>
      )}

      <div className="mt-4 divide-y divide-slate-100">
        {shown.map((a) => (
          <div
            key={a.registration_id}
            className="flex flex-wrap items-center justify-between gap-2 py-3"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {a.name}
              </p>

              <p className="truncate text-xs text-slate-500">
                {a.department}
                {a.register_number ? ` · ${a.register_number}` : ""}
              </p>

              <p className="truncate text-xs text-slate-400">
                {a.email} · Registered {dateTime(a.registered_at)}
              </p>
            </div>

            <StatusChip attendee={a} ended={ended} />
          </div>
        ))}
      </div>
    </div>
  );
}

function EventDetails() {
  const { id } = useParams();
  const { user } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [registered, setRegistered] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [regError, setRegError] = useState("");

  const [attendees, setAttendees] = useState([]);
  const [attLoading, setAttLoading] = useState(false);
  const [attError, setAttError] = useState("");

  useEffect(() => {
    api
      .get(`/events/${id}`)
      .then((res) => setEvent(res.data))
      .catch((err) =>
        setError(
          err.response?.status === 404
            ? "Event not found."
            : "Could not load event."
        )
      )
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (user?.role !== "student") return;

    api
      .get("/registrations/mine")
      .then((res) =>
        setRegistered(res.data.some((t) => t.event.id === Number(id)))
      )
      .catch(() => {});
  }, [id, user?.role]);

  const closed = event && new Date(event.registration_deadline) < new Date();
  const ended = event && new Date(event.end_time) < new Date();
  const isOwner = !!(event && user && user.id === event.organizer_id);
  const full = event && event.seats_left === 0;

  // Owner-ku mattum attendee list fetch
  useEffect(() => {
    if (!isOwner) return;

    setAttLoading(true);

    api
      .get(`/registrations/events/${id}/attendees`)
      .then((res) => setAttendees(res.data))
      .catch(() => setAttError("Could not load attendees."))
      .finally(() => setAttLoading(false));
  }, [id, isOwner]);

  const handleRegister = async () => {
    setRegError("");
    setRegistering(true);

    try {
      await api.post(`/registrations/events/${id}`);

      setRegistered(true);

      setEvent((e) => ({
        ...e,
        registered_count: e.registered_count + 1,
        seats_left: Math.max(e.seats_left - 1, 0),
      }));
    } catch (err) {
      const msg = err.response?.data?.detail;

      if (msg === "Already registered") setRegistered(true);

      setRegError(
        typeof msg === "string" ? msg : "Could not register. Try again."
      );
    } finally {
      setRegistering(false);
    }
  };

  const backTo = user?.role === "organizer" ? "/organizer" : "/events";
  const backLabel =
    user?.role === "organizer" ? "Back to Dashboard" : "Back to Events";

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main
        className={`mx-auto px-4 py-8 ${
          isOwner ? "max-w-6xl" : "max-w-2xl"
        }`}
      >
        <Link
          to={backTo}
          className="flex items-center gap-1 text-sm text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft size={14} /> {backLabel}
        </Link>

        {loading && <p className="mt-6 text-slate-600">Loading...</p>}
        {error && <p className="mt-6 text-red-600">{error}</p>}

        {event && (
          <div
            className={`mt-4 ${
              isOwner ? "grid items-start gap-6 lg:grid-cols-5" : ""
            }`}
          >
            {/* LEFT: event card */}
            <div
              className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${
                isOwner ? "lg:col-span-2" : ""
              }`}
            >
              <div className="h-56 bg-gradient-to-br from-indigo-500 to-violet-600 sm:h-64">
                {event.poster_url && (
                  <img
                    src={event.poster_url}
                    alt={event.title}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>

              <div className="space-y-5 p-5 sm:p-6">
                <div>
                  <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase text-indigo-700">
                    {event.event_type}
                  </span>

                  <h1 className="mt-3 text-2xl font-bold text-slate-900">
                    {event.title}
                  </h1>
                </div>

                <div className="grid gap-4 rounded-xl bg-indigo-50/60 p-4 sm:grid-cols-2">
                  <InfoCell
                    icon={Calendar}
                    label="Date & Time"
                    value={dateOnly(event.start_time)}
                    sub={`${timeOnly(event.start_time)} – ${timeOnly(event.end_time)}`}
                  />

                  <InfoCell
                    icon={MapPin}
                    label="Venue"
                    value={event.venue}
                  />

                  <InfoCell
                    icon={Building2}
                    label="Department"
                    value={event.department}
                  />

                  <InfoCell
                    icon={Hourglass}
                    label="Registration closes"
                    value={dateTime(event.registration_deadline)}
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Users size={16} className="text-indigo-600" />
                    {event.seats_left} of {event.capacity} seats left
                  </p>

                  <p
                    className={`flex items-center gap-1 text-xs ${
                      closed ? "text-red-600" : "text-slate-500"
                    }`}
                  >
                    <Clock size={12} />{" "}
                    {closesIn(event.registration_deadline)}
                  </p>
                </div>

                <div>
                  <h2 className="font-semibold text-slate-900">
                    About this event
                  </h2>

                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                    {event.description}
                  </p>
                </div>

                {user?.role === "student" && (
                  <div className="space-y-2">
                    {registered ? (
                      <p className="flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm font-medium text-green-700">
                        <CheckCircle2 size={16} /> You're registered for this
                        event.
                      </p>
                    ) : (
                      <button
                        onClick={handleRegister}
                        disabled={closed || full || registering}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-3 font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <UserPlus size={16} />
                        {registering
                          ? "Registering..."
                          : closed
                          ? "Registration closed"
                          : full
                          ? "Event is full"
                          : "Register"}
                      </button>
                    )}

                    {regError && (
                      <p className="text-sm text-red-600">{regError}</p>
                    )}
                  </div>
                )}

                {isOwner && (
                  <div className="flex gap-2">
                    <Link
                      to={`/organizer/events/${event.id}/scan`}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
                    >
                      <ScanLine size={14} /> Scan
                    </Link>

                    <Link
                      to={`/organizer/events/${event.id}/edit`}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil size={14} /> Edit
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: attendees (owner only) */}
            {isOwner && (
              <div className="lg:col-span-3">
                <AttendeesPanel
                  eventId={event.id}
                  attendees={attendees}
                  loading={attLoading}
                  error={attError}
                  ended={ended}
                  event={event}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default EventDetails;
