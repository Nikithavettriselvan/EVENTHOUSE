import { Calendar, MapPin, Users } from "lucide-react";
import { Link } from "react-router-dom";

function EventCard({ event }) {
  const when = new Date(event.start_time).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const closed = new Date(event.registration_deadline) < new Date();

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="relative h-36 bg-gradient-to-br from-indigo-500 to-violet-600">
        {event.poster_url && (
          <img src={event.poster_url} alt={event.title}
            className="h-full w-full object-cover" />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold capitalize text-indigo-700">
          {event.event_type}
        </span>
      </div>

      <div className="space-y-2 p-4">
        <p className="text-xs font-medium text-indigo-600">{event.department}</p>
        <h3 className="line-clamp-1 font-semibold text-slate-900">{event.title}</h3>
        <p className="flex items-center gap-2 text-sm text-slate-600">
          <Calendar size={14} /> {when}
        </p>
        <p className="flex items-center gap-2 text-sm text-slate-600">
          <MapPin size={14} /> {event.venue}
        </p>

        <div className="flex items-center justify-between pt-2">
          <span className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs ${
            closed ? "bg-red-50 text-red-600" : "bg-slate-100 text-slate-600"
          }`}>
            <Users size={12} />
            {closed ? "Registration closed" : `Capacity: ${event.capacity}`}
          </span>
          <Link to={`/events/${event.id}`}
            className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white">
            View
          </Link>
        </div>
      </div>
    </div>
  );
}
export default EventCard;