import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, MapPin, Eye, Trash2, Plus, LayoutDashboard, CalendarDays } from "lucide-react";
import Navbar from "../components/Navbar";
import api from "../api/axios";

const TABS = ["all", "upcoming", "live", "completed"];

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

function OrganizerDashboard() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");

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

  const count = (s) => withStatus.filter((e) => e.status === s).length;
  const visible = tab === "all" ? withStatus : withStatus.filter((e) => e.status === tab);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this event? This cannot be undone.")) return;
    try {
      await api.delete(`/events/${id}`);
      setEvents((prev) => prev.filter((e) => e.id !== id));
    } catch {
      setError("Could not delete the event.");
    }
  };

  const stats = [
    { label: "Total Events", value: events.length },
    { label: "Upcoming", value: count("upcoming") + count("live") },
    { label: "Completed", value: count("completed") },
  ];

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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Organizer Dashboard</h1>
              <p className="text-sm text-slate-600">Manage your campus events.</p>
            </div>
            <Link to="/organizer/create"
              className="flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white">
              <Plus size={16} /> Create Event
            </Link>
          </div>

          {/* Stats */}
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium uppercase text-slate-500">{s.label}</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{s.value}</p>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="mt-8 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">My Events</h2>
            <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm">
              {TABS.map((t) => (
                <button key={t} onClick={() => setTab(t)}
                  className={`rounded-md px-3 py-1 capitalize ${
                    tab === t ? "bg-white font-medium text-indigo-700 shadow-sm" : "text-slate-600"
                  }`}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          {loading && <p className="mt-4 text-slate-600">Loading...</p>}
          {error && <p className="mt-4 text-red-600">{error}</p>}
          {!loading && !error && visible.length === 0 && (
            <p className="mt-4 text-slate-600">No events here.</p>
          )}

          <div className="mt-4 space-y-3">
            {visible.map((e) => (
              <div key={e.id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
                <div className="h-20 w-full shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 sm:w-28">
                  {e.poster_url && <img src={e.poster_url} alt="" className="h-full w-full object-cover" />}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs capitalize text-slate-700">{e.event_type}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${BADGE[e.status]}`}>{e.status}</span>
                  </div>
                  <h3 className="mt-1 truncate font-semibold text-slate-900">{e.title}</h3>
                  <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
                    <Calendar size={14} />
                    {new Date(e.start_time).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                  <p className="flex items-center gap-2 text-sm text-slate-600">
                    <MapPin size={14} /> {e.venue} · Capacity {e.capacity}
                  </p>
                </div>

                <div className="flex gap-2">
                  <Link to={`/events/${e.id}`}
                    className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700">
                    <Eye size={14} /> View
                  </Link>
                  <button onClick={() => handleDelete(e.id)}
                    className="flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600">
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