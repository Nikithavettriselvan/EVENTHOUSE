import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import Navbar from "../components/Navbar";

export default function VerifyLookup() {
  const [code, setCode] = useState("");
  const navigate = useNavigate();

  const submit = (e) => {
    e.preventDefault();
    const clean = code.trim();
    if (clean) navigate(`/verify/${encodeURIComponent(clean)}`);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <ShieldCheck className="mx-auto text-indigo-600" size={48} />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Verify a Certificate</h1>
        <p className="mt-2 text-sm text-slate-600">
          Enter the Certificate ID printed on the certificate, or scan its QR code.
        </p>
        <form onSubmit={submit} className="mt-6 flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Certificate ID"
            className="flex-1 rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-indigo-500"
          />
          <button className="rounded-lg bg-indigo-600 px-5 py-2 font-semibold text-white hover:bg-indigo-700">
            Verify
          </button>
        </form>
      </div>
    </div>
  );
}