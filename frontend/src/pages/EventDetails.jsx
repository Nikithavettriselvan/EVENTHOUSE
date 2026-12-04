import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft, Calendar, MapPin, Building2, Hourglass, Users, Clock, UserPlus, CheckCircle2,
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

function EventDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [registered, setRegistered] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [regError, setRegError] = useState("");

  useEffect(() => {
    api
      .get(`/events/${id}`)
      .then((res) => setEvent(res.data))
      .catch((err) =>
        setError(err.response?.status === 404 ? "Event not found." : "Could not load event.")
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
  const isOwner = event && user && user.id === event.organizer_id;
  const full = event && event.seats_left === 0;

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
      setRegError(typeof msg === "string" ? msg : "Could not register. Try again.");
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <Link to="/events" className="flex items-center gap-1 text-sm text-slate-600 hover:text-indigo-600">
          <ArrowLeft size={14} /> Back to Events
        </Link>

        {loading && <p className="mt-6 text-slate-600">Loading...</p>}
        {error && <p className="mt-6 text-red-600">{error}</p>}

        {event && (
          <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {/* Poster */}
            <div className="h-56 bg-gradient-to-br from-indigo-500 to-violet-600 sm:h-64">
              {event.poster_url && (
                <img src={event.poster_url} alt={event.title} className="h-full w-full object-cover" />
              )}
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div>
                <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase text-indigo-700">
                  {event.event_type}
                </span>
                <h1 className="mt-3 text-2xl font-bold text-slate-900">{event.title}</h1>
              </div>

              {/* Info box */}
              <div className="grid gap-4 rounded-xl bg-indigo-50/60 p-4 sm:grid-cols-2">
                <InfoCell
                  icon={Calendar}
                  label="Date & Time"
                  value={dateOnly(event.start_time)}
                  sub={`${timeOnly(event.start_time)} – ${timeOnly(event.end_time)}`}
                />
                <InfoCell icon={MapPin} label="Venue" value={event.venue} />
                <InfoCell icon={Building2} label="Department" value={event.department} />
                <InfoCell
                  icon={Hourglass}
                  label="Registration closes"
                  value={dateTime(event.registration_deadline)}
                />
              </div>

              {/* Seats box */}
              <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Users size={16} className="text-indigo-600" />
                  {event.seats_left} of {event.capacity} seats left
                </p>
                <p className={`flex items-center gap-1 text-xs ${closed ? "text-red-600" : "text-slate-500"}`}>
                  <Clock size={12} /> {closesIn(event.registration_deadline)}
                </p>
              </div>

              {/* About */}
              <div>
                <h2 className="font-semibold text-slate-900">About this event</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {event.description}
                </p>
              </div>

              {/* Action */}
              {user?.role === "student" && (
                <div className="space-y-2">
                  {registered ? (
                    <p className="flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm font-medium text-green-700">
                      <CheckCircle2 size={16} /> You're registered for this event.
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
                  {regError && <p className="text-sm text-red-600">{regError}</p>}
                </div>
              )}

              {isOwner && (
                <p className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-700">
                  You are the organizer of this event.
                </p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
export default EventDetails;