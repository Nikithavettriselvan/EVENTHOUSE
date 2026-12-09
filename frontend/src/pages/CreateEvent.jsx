
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarDays,
  Plus,
  FileText,
  MapPin,
  Users,
  Minus,
  Rocket,
  ImagePlus,
  X,
} from "lucide-react";
import Navbar from "../components/Navbar";
import api from "../api/axios";

// backend schema/event.py-la irukkura same values
const EVENT_TYPES = ["workshop", "seminar", "hackathon", "cultural", "sports", "other"];
const DEPARTMENTS = ["CSE", "IT", "ECE", "EEE", "MECH", "CIVIL", "All"];

const initial = {
  title: "",
  description: "",
  event_type: "workshop",
  department: "CSE",
  venue: "",
  start_time: "",
  end_time: "",
  registration_deadline: "",
  capacity: 50,
};

const input =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50 disabled:text-slate-400";

function Section({ icon: Icon, title, subtitle, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <Icon size={18} />
        </span>
        <div>
          <h2 className="font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Field({ label, hint, children }) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      {children}
      {hint && <span className="mt-1 block text-xs font-normal text-slate-500">{hint}</span>}
    </label>
  );
}

function CreateEvent() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [posterUrl, setPosterUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [posterError, setPosterError] = useState("");

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const changeCapacity = (delta) => {
    const next = Math.min(10000, Math.max(1, Number(form.capacity || 0) + delta));
    setForm({ ...form, capacity: next });
  };

  const handlePoster = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // same file thirumba select panna mudiyum
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setPosterError("Image must be 2 MB or smaller");

    setPosterError("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post("/uploads/poster", fd);
      setPosterUrl(res.data.url);
    } catch (err) {
      const d = err.response?.data?.detail;
      setPosterError(typeof d === "string" ? d : "Could not upload image.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // quick frontend check (real check backend-la irukku)
    if (new Date(form.end_time) <= new Date(form.start_time)) {
      return setError("End time must be after start time");
    }
    if (new Date(form.registration_deadline) > new Date(form.start_time)) {
      return setError("Registration deadline must be before start time");
    }

    setSubmitting(true);
    try {
      await api.post("/events/", {
        ...form,
        capacity: Number(form.capacity),
        start_time: new Date(form.start_time).toISOString(),
        end_time: new Date(form.end_time).toISOString(),
        registration_deadline: new Date(form.registration_deadline).toISOString(),
        poster_url: posterUrl || null,
      });
      navigate("/organizer");
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        setError(detail.map((d) => d.msg).join(" | "));
      } else {
        setError(detail || "Could not create event. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-8">
        {/* Sidebar (desktop) */}
        <aside className="hidden w-56 shrink-0 md:block">
          <nav className="space-y-1 rounded-2xl border border-slate-200 bg-white p-3 text-sm">
            <Link to="/organizer" className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-50">
              <LayoutDashboard size={16} /> Dashboard
            </Link>
            <Link to="/events" className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-50">
              <CalendarDays size={16} /> Browse Events
            </Link>
            <Link to="/organizer/create" className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 font-medium text-indigo-700">
              <Plus size={16} /> Create Event
            </Link>
          </nav>
        </aside>

        <main className="min-w-0 max-w-3xl flex-1">
          <h1 className="text-2xl font-bold text-slate-900">Create New Event</h1>
          <p className="mt-1 text-sm text-slate-600">
            Publish a campus event. Students can register and get a QR ticket right away.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {/* 1. Basic info */}
            <Section icon={FileText} title="Basic Information" subtitle="Shown to students when they browse events">
              <Field label="Event title *">
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  minLength={3}
                  maxLength={150}
                  required
                  placeholder="e.g., AI in Design & Product Sprint 2027"
                  className={input}
                />
                <span className="mt-1 block text-right text-xs font-normal text-slate-400">
                  {form.title.length}/150
                </span>
              </Field>

              <Field label="Description *" hint="Agenda, prerequisites, what students will learn (min 10 characters).">
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  minLength={10}
                  rows={5}
                  required
                  placeholder="Brief description of the event..."
                  className={input}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Event type *">
                  <select name="event_type" value={form.event_type} onChange={handleChange} className={`${input} capitalize`}>
                    {EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Department *">
                  <select name="department" value={form.department} onChange={handleChange} className={input}>
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </Field>
              </div>
            </Section>

            {/* 2. Event Poster */}
            <Section icon={ImagePlus} title="Event Poster" subtitle="Optional. JPG, PNG or WEBP, up to 2 MB">
              {posterUrl ? (
                <div className="relative overflow-hidden rounded-xl border border-slate-200">
                  <img src={posterUrl} alt="Poster preview" className="h-48 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPosterUrl("")}
                    className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-slate-700 shadow hover:bg-white"
                    aria-label="Remove poster"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center hover:border-indigo-400">
                  <ImagePlus className="text-indigo-600" />
                  <span className="text-sm font-semibold text-slate-700">
                    {uploading ? "Uploading..." : "Click to upload event poster"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePoster}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              )}
              {posterError && <p className="text-sm text-red-600">{posterError}</p>}
            </Section>

            {/* 3. Date, time, venue */}
            <Section icon={MapPin} title="Date, Time & Venue" subtitle="When and where it happens">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Start *">
                  <input
                    type="datetime-local"
                    name="start_time"
                    value={form.start_time}
                    onChange={handleChange}
                    required
                    className={input}
                  />
                </Field>
                <Field label="End *">
                  <input
                    type="datetime-local"
                    name="end_time"
                    value={form.end_time}
                    onChange={handleChange}
                    min={form.start_time}
                    disabled={!form.start_time}
                    required
                    className={input}
                  />
                </Field>
              </div>

              <Field label="Venue / Campus location *">
                <input
                  name="venue"
                  value={form.venue}
                  onChange={handleChange}
                  required
                  placeholder="e.g., Auditorium Hall B, CS Block"
                  className={input}
                />
              </Field>
            </Section>

            {/* 4. Capacity */}
            <Section icon={Users} title="Capacity & Registration" subtitle="Seat limit and last date to register">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Total seats *" hint="Registration closes automatically when seats are full.">
                  <div className="mt-1 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => changeCapacity(-1)}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                      aria-label="Decrease seats"
                    >
                      <Minus size={16} />
                    </button>
                    <input
                      type="number"
                      name="capacity"
                      value={form.capacity}
                      onChange={handleChange}
                      min={1}
                      max={10000}
                      required
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-center text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => changeCapacity(1)}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                      aria-label="Increase seats"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </Field>

                <Field label="Registration deadline *" hint="Must be before the start time.">
                  <input
                    type="datetime-local"
                    name="registration_deadline"
                    value={form.registration_deadline}
                    onChange={handleChange}
                    max={form.start_time || undefined}
                    required
                    className={input}
                  />
                </Field>
              </div>
            </Section>

            {error && (
              <p className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">{error}</p>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <Link
                to="/organizer"
                className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Rocket size={16} />
                {submitting ? "Publishing..." : "Publish Event"}
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}

export default CreateEvent;
