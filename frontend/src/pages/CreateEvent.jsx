import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import api from "../api/axios";

// TODO: backend schema/event.py-la irukkura same values podu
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

function CreateEvent() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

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
        poster_url: null,
      });
      navigate("/organizer");
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        setError(detail.map((d) => d.msg).join(" | "));
      } else {
        setError(detail || "Could not craete event. please try again");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2";

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="text-2xl font-bold text-slate-900">Create Event</h1>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded-lg border bg-white p-6">
          <label className="block text-sm">Title
            <input name="title" value={form.title} onChange={handleChange}
              minLength={3} maxLength={150} required className={input} />
          </label>

          <label className="block text-sm">Description
            <textarea name="description" value={form.description} onChange={handleChange}
              minLength={10} rows={4} required className={input} />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">Type
              <select name="event_type" value={form.event_type} onChange={handleChange} className={input}>
                {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label className="block text-sm">Department
              <select name="department" value={form.department} onChange={handleChange} className={input}>
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
          </div>

          <label className="block text-sm">Venue
            <input name="venue" value={form.venue} onChange={handleChange} required className={input} />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">Start time
                <input type="datetime-local" name="start_time" value={form.start_time}
                    onChange={handleChange} required className={input} />
                </label>

            <label className="block text-sm">End time
                <input type="datetime-local" name="end_time" value={form.end_time}
                    onChange={handleChange} min={form.start_time}
                    disabled={!form.start_time} required className={input} />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">Registration deadline
              <input type="datetime-local" name="registration_deadline" value={form.registration_deadline}
                onChange={handleChange} required className={input} />
            </label>
            <label className="block text-sm">Capacity
              <input type="number" name="capacity" value={form.capacity}
                onChange={handleChange} min={1} max={10000} required className={input} />
            </label>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button type="submit" disabled={submitting}
            className="w-full rounded-lg bg-indigo-600 py-2 font-medium text-white disabled:opacity-50">
            {submitting ? "Creating..." : "Create Event"}
          </button>
        </form>
      </main>
    </div>
  );
}
export default CreateEvent;