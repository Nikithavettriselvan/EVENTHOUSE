import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar, MapPin, ClipboardList, Trash2, Plus, LayoutDashboard, CalendarDays,
  ScanLine, Search, CalendarCheck, Users, UserCheck, Pencil
} from "lucide-react";
import Navbar from "../components/Navbar";
import api from "../api/axios";

const TABS = ["all", "active", "completed"];

function getStatus(e) {
  const now = new Date();
  if (now < new Date(e.start_time)) return "upcoming";
  if (now > new Date(e.end_time)) return "completed";
  return "live";
}

const BADGE = {
  upcoming: "bg-indigo-50 text-indigo-700",
  live: "bg-green-50 text-green-700",
  completed: "bg-slate-100 text-slate-600",
};

const pct = (num, den) => (den > 0 ? Math.min(Math.round((num / den) * 100), 100) : 0);

function StatCard({ icon: Icon, label, value, chip }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase text-slate-500">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <Icon size={16} />
        </span>
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <p className="text-3xl font-bold text-slate-900">{value}</p>
        {chip && (
          <span className="rounded-full bg-green-50 px-2 py-1 text-[11px] font-medium text-green-700">
            {chip}
          </span>
        )}
      </div>
    </div>
  );
}

function ProgressRow({ event }) {
  const done = event.status === "completed";
  if (done) {
    const p = pct(event.checked_in_count, event.registered_count);
    return (
      <div className="mt-2">
        <div className="flex justify-between text-[11px] text-slate-500">
          <span>Attendance</span>
          <span className="font-medium text-slate-700">
            {event.checked_in_count} of {event.registered_count} attended ({p}%)
          </span>
        </div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-green-500" style={{ width: `${p}%` }} />
        </div>
      </div>
    );
  }
  const p = pct(event.registered_count, event.capacity);
  return (
    <div className="mt-2">
      <div className="flex justify-between text-[11px] text-slate-500">
        <span>Registrations</span>
        <span className="font-medium text-slate-700">
          {event.registered_count}/{event.capacity} registered ({p}%)
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-indigo-600" style={{ width: `${p}%` }} />
      </div>
      <p className="mt-1 text-[11px] text-slate-500">
        Attended so far: <span className="font-medium text-slate-700">{event.checked_in_count}</span>
      </p>
    </div>
  );
}

function OrganizerDashboard() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    api
      .get("/events/mine")
      .then((res) => setEvents(res.data))
      .catch(() => setError("Could not load your events."))
      .finally(() => setLoading(false));
  }, []);

  const withStatus = useMemo(
    () => events.map((e) => ({ ...e, status: getStatus(e) })),
    [events]
  );

  const activeCount = withStatus.filter((e) => e.status !== "completed").length;
  const completedCount = withStatus.length - activeCount;
  const counts = { all: withStatus.length, active: activeCount, completed: completedCount };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return withStatus.filter((e) => {
      const tabOk =
        tab === "all" ||
        (tab === "active" && e.status !== "completed") ||
        (tab === "completed" && e.status === "completed");
      const searchOk =
        !q || e.title.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q);
      return tabOk && searchOk;
    });
  }, [withStatus, tab, query]);

  const totalReg = events.reduce((sum, e) => sum + (e.registered_count || 0), 0);
  const totalAtt = events.reduce((sum, e) => sum + (e.checked_in_count || 0), 0);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this event? This cannot be undone.")) return;
    try {
      await api.delete(`/events/${id}`);
      setEvents((prev) => prev.filter((e) => e.id !== id));
    } catch {
      setError("Could not delete the event.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-8">
        {/* Sidebar (desktop) */}
        <aside className="hidden w-56 shrink-0 md:block">
          <nav className="space-y-1 rounded-2xl border border-slate-200 bg-white p-3 text-sm">
            <Link to="/organizer" className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 font-medium text-indigo-700">
              <LayoutDashboard size={16} /> Dashboard
            </Link>
            <Link to="/events" className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-50">
              <CalendarDays size={16} /> Browse Events
            </Link>
            <Link to="/organizer/create" className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-50">
              <Plus size={16} /> Create Event
            </Link>
          </nav>
        </aside>

        <main className="min-w-0 flex-1">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Organizer Dashboard</h1>
              <p className="text-sm text-slate-600">Manage your campus events and check-ins.</p>
            </div>
            <Link
              to="/organizer/create"
              className="flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus size={16} /> Create Event
            </Link>
          </div>

          {/* Stats */}
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <StatCard icon={CalendarCheck} label="Total Events" value={events.length} />
            <StatCard icon={Users} label="Total Registrations" value={totalReg} />
            <StatCard
              icon={UserCheck}
              label="Students Attended"
              value={totalAtt}
              chip={totalReg > 0 ? `${pct(totalAtt, totalReg)}% attendance` : null}
            />
          </div>

          {/* My Events header: title + search + tabs */}
          <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="text-lg font-semibold text-slate-900">My Events</h2>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
                <Search size={14} className="text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by title or venue..."
                  className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 sm:w-56"
                />
              </div>
              <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm">
                {TABS.map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`rounded-md px-3 py-1 capitalize ${
                      tab === t ? "bg-white font-medium text-indigo-700 shadow-sm" : "text-slate-600"
                    }`}
                  >
                    {t} ({counts[t]})
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading && <p className="mt-4 text-slate-600">Loading...</p>}
          {error && <p className="mt-4 text-red-600">{error}</p>}
          {!loading && !error && visible.length === 0 && (
            <p className="mt-4 text-slate-600">
              {query ? "No events match your search." : "No events here."}
            </p>
          )}

          {/* Event cards */}
          <div className="mt-4 space-y-3">
            {visible.map((e) => (
              <div
                key={e.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
              >
                <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 sm:w-32">
                  {e.poster_url && <img src={e.poster_url} alt="" className="h-full w-full object-cover" />}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs capitalize text-slate-700">
                      {e.event_type}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${BADGE[e.status]}`}>
                      {e.status}
                    </span>
                  </div>
                  <h3 className="mt-1 truncate font-semibold text-slate-900">{e.title}</h3>
                  <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
                    <Calendar size={14} />
                    {new Date(e.start_time).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                  <p className="flex items-center gap-2 text-sm text-slate-600">
                    <MapPin size={14} /> {e.venue}
                  </p>
                  <ProgressRow event={e} />
                </div>

                <div className="flex gap-2 sm:flex-col">
                  <Link
                    to={`/organizer/events/${e.id}/scan`}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    <ScanLine size={14} /> Scan
                  </Link>
                  <Link
                    to={`/organizer/events/${e.id}/edit`}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil size={14} /> Edit
                  </Link>
                  <Link
                    to={`/events/${e.id}`}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <ClipboardList size={14} /> Manage
                  </Link>
                  <button
                    onClick={() => handleDelete(e.id)}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
export default OrganizerDashboard;