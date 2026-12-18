
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import Navbar from "../components/Navbar";
import EventCard from "../components/EventCard";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

const LIMIT = 12;
const TYPES = ["all", "workshop", "seminar", "hackathon", "cultural", "sports", "other"];
const DEPARTMENTS = ["All", "CSE", "IT", "ECE", "EEE", "MECH", "CIVIL"];

function Events() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") || "");

  const [type, setType] = useState("all");
  const [dept, setDept] = useState("All");
  const [when, setWhen] = useState("upcoming"); // upcoming | past

  const fetchEvents = async (skip) => {
    const res = await api.get("/events/", {
      params: { skip, limit: LIMIT }
    });
    setHasMore(res.data.length === LIMIT);
    return res.data;
  };

  useEffect(() => {
    fetchEvents(0)
      .then(setEvents)
      .catch(() => setError("Could not load events."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setSearch(searchParams.get("search") || "");
  }, [searchParams]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const more = await fetchEvents(events.length);
      setEvents((prev) => [...prev, ...more]);
    } catch {
      setError("Could not load more events.");
    } finally {
      setLoadingMore(false);
    }
  };

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();

    return events
      .filter((e) =>
        when === "upcoming"
          ? new Date(e.end_time) > now
          : new Date(e.end_time) <= now
      )
      .filter((e) => type === "all" || e.event_type === type)
      .filter((e) => dept === "All" || e.department === dept)
      .filter(
        (e) =>
          !q ||
          e.title.toLowerCase().includes(q) ||
          e.venue.toLowerCase().includes(q)
      )
      .sort((a, b) =>
        when === "upcoming"
          ? new Date(a.start_time) - new Date(b.start_time) // nearest first
          : new Date(b.start_time) - new Date(a.start_time) // latest past first
      );
  }, [events, search, type, dept, when]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-10">
        <h1 className="text-3xl font-bold text-slate-900">
          Welcome back, {user.name} 👋
        </h1>

        <p className="mt-2 text-slate-600">
          Find and register for upcoming campus events.
        </p>

        {/* Upcoming / Past Tabs */}
        <div className="mt-6 inline-flex rounded-lg bg-slate-200 p-1">
          {["upcoming", "past"].map((w) => (
            <button
              key={w}
              onClick={() => setWhen(w)}
              className={`rounded-md px-5 py-1.5 text-sm font-medium capitalize ${
                when === w
                  ? "bg-white text-indigo-600 shadow"
                  : "text-slate-600"
              }`}
            >
              {w}
            </button>
          ))}
        </div>

        {/* Search + filters */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or venue..."
              className="w-full rounded-lg bg-slate-100 py-2 pl-9 pr-3 text-sm outline-none"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {TYPES.map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={`rounded-full px-4 py-1.5 text-sm capitalize ${
                  type === t
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {t}
              </button>
            ))}

            <select
              value={dept}
              onChange={(e) => setDept(e.target.value)}
              className="ml-auto rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  Department: {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading && (
          <p className="mt-6 text-slate-600">Loading...</p>
        )}

        {error && (
          <p className="mt-6 text-red-600">{error}</p>
        )}

        {!loading && !error && (
          <p className="mt-6 text-sm text-slate-500">
            Showing {visible.length} events
          </p>
        )}

        {/* Empty message */}
        {!loading && !error && visible.length === 0 && (
          <p className="mt-4 text-slate-600">
            {when === "upcoming"
              ? "No upcoming events found."
              : "No past events found."}
          </p>
        )}

        {/* Event cards */}
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>

        {/* Load more */}
        {hasMore && (
          <div className="mt-8 text-center">
            <button
              onClick={loadMore}
              disabled={loadingMore}
              className="rounded-lg border border-slate-300 bg-white px-6 py-2 text-sm disabled:opacity-50"
            >
              {loadingMore ? "Loading..." : "Load more events"}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default Events;
