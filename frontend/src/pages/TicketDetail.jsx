import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

const dateOnly = (d) => new Date(d).toLocaleDateString("en-IN", { dateStyle: "medium" });
const timeOnly = (d) => new Date(d).toLocaleTimeString("en-IN", { timeStyle: "short" });

function Row({ label, value }) {
  return (
    <div className="border-t border-slate-100 py-3">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function TicketDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/registrations/mine")
      .then((res) => {
        const found = res.data.find((t) => t.id === Number(id));
        if (found) setTicket(found);
        else setError("Ticket not found.");
      })
      .catch(() => setError("Could not load ticket."))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-8">
        <Link to="/my-tickets" className="flex items-center gap-1 text-sm text-slate-600 hover:text-indigo-600">
          <ArrowLeft size={14} /> My Tickets
        </Link>

        {loading && <p className="mt-6 text-slate-600">Loading...</p>}
        {error && <p className="mt-6 text-red-600">{error}</p>}

        {ticket && (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h1 className="text-center text-lg font-bold text-slate-900">{ticket.event.title}</h1>

            <div className="mt-4 rounded-xl bg-indigo-50 p-5 text-center">
              {ticket.checked_in_at ? (
                <p className="flex items-center justify-center gap-2 py-10 font-semibold text-green-700">
                  <CheckCircle2 size={20} /> Checked in
                </p>
              ) : (
                <>
                  <div className="mx-auto inline-block rounded-lg bg-white p-3">
                    <QRCodeSVG value={ticket.ticket_code} size={200} />
                  </div>
                  <p className="mt-3 break-all font-mono text-[11px] text-slate-600">
                    {ticket.ticket_code}
                  </p>
                </>
              )}
            </div>

            <div className="mt-4">
              <Row
                label="Date & Time"
                value={`${dateOnly(ticket.event.start_time)} • ${timeOnly(ticket.event.start_time)} – ${timeOnly(ticket.event.end_time)}`}
              />
              <Row label="Venue" value={ticket.event.venue} />
              <Row label="Student name" value={user?.name} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
export default TicketDetail;