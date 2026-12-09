import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import { ArrowLeft, Camera, CameraOff, CheckCircle2, XCircle, Users } from "lucide-react";
import Navbar from "../components/Navbar";
import api from "../api/axios";

const READER_ID = "qr-reader";

function ScanTicket() {
  const { id } = useParams();
  const eventId = Number(id);

  const [event, setEvent] = useState(null);
  const [attended, setAttended] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);
  const [manual, setManual] = useState("");
  const [busy, setBusy] = useState(false);

  const scannerRef = useRef(null);
  const busyRef = useRef(false);

  useEffect(() => {
    api
      .get(`/events/${eventId}`)
      .then((res) => {
        setEvent(res.data);
        setAttended(res.data.checked_in_count);
      })
      .catch(() => setLoadError("Could not load event."));
  }, [eventId]);

  const checkIn = async (code) => {
    const ticket_code = code.trim();
    if (!ticket_code || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const res = await api.post("/registrations/check-in", {
        ticket_code,
        event_id: eventId,
      });
      setAttended(res.data.attended_count);
      setResult({ ok: true, message: `${res.data.student_name} checked in` });
    } catch (err) {
      const detail = err.response?.data?.detail;
      setResult({
        ok: false,
        message: typeof detail === "string" ? detail : "Could not check in. Try again.",
      });
    } finally {
      setBusy(false);
      setTimeout(() => {
        busyRef.current = false;
      }, 2500);
    }
  };

  const stopScanner = async () => {
    const s = scannerRef.current;
    scannerRef.current = null;
    if (s) {
      try {
        await s.stop();
        s.clear();
      } catch {
        /* already stopped */
      }
    }
    setScanning(false);
  };

  const startScanner = async () => {
    setResult(null);
    try {
      const scanner = new Html5Qrcode(READER_ID);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (text) => checkIn(text),
        () => {}
      );
      setScanning(true);
    } catch {
      scannerRef.current = null;
      setResult({
        ok: false,
        message: "Could not open camera. Allow camera permission, or use the manual box below.",
      });
    }
  };

  useEffect(() => {
    return () => {
      const s = scannerRef.current;
      if (s) s.stop().then(() => s.clear()).catch(() => {});
    };
  }, []);

  const handleManual = (e) => {
    e.preventDefault();
    checkIn(manual);
    setManual("");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-8">
        <Link to="/organizer" className="flex items-center gap-1 text-sm text-slate-600 hover:text-indigo-600">
          <ArrowLeft size={14} /> Dashboard
        </Link>

        {loadError && <p className="mt-4 text-red-600">{loadError}</p>}

        {event && (
          <>
            <h1 className="mt-4 text-2xl font-bold text-slate-900">{event.title}</h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
              <Users size={14} /> Attended {attended} of {event.registered_count} registered
            </p>
          </>
        )}

        {result && (
          <div
            className={`mt-5 flex items-start gap-2 rounded-xl p-4 text-sm font-medium ${
              result.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
            }`}
          >
            {result.ok ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            <span>{result.message}</span>
          </div>
        )}

        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div id={READER_ID} className="overflow-hidden rounded-xl" />
          {!scanning ? (
            <button
              onClick={startScanner}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Camera size={16} /> Start camera
            </button>
          ) : (
            <button
              onClick={stopScanner}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 py-3 text-sm font-semibold text-slate-700"
            >
              <CameraOff size={16} /> Stop camera
            </button>
          )}
        </div>

        <form onSubmit={handleManual} className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <label className="text-sm font-semibold text-slate-900">Enter ticket code manually</label>
          <div className="mt-2 flex gap-2">
            <input
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              placeholder="Paste ticket code"
              maxLength={64}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={busy || !manual.trim()}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Check in
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
export default ScanTicket;