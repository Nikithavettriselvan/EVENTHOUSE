import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import api from "../api/axios"; // un path-ku maathunga

export default function VerifyCertificate() {
  const { code } = useParams();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | valid | invalid | error

  useEffect(() => {
    api
      .get(`/verify/${code}`)
      .then((res) => {
        setData(res.data);
        setStatus("valid");
      })
      .catch((err) => {
        setStatus(err.response?.status === 404 ? "invalid" : "error");
      });
  }, [code]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-indigo-600" size={36} />
      </div>
    );
  }

  if (status !== "valid") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-50 px-4">
        <div className="bg-white rounded-2xl shadow p-8 max-w-md w-full text-center">
          <XCircle className="mx-auto text-red-500" size={56} />
          <h1 className="mt-4 text-2xl font-bold text-red-600">
            {status === "invalid" ? "Unverified Certificate" : "Something went wrong"}
          </h1>
          <p className="mt-2 text-gray-600">
            {status === "invalid"
              ? "We could not find a certificate with this ID."
              : "Please try again later."}
          </p>
          <Link to="/" className="mt-6 inline-block text-indigo-600 font-medium">
            Go to EventHouse
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-green-50 px-4 py-10">
      <div className="max-w-2xl mx-auto">
        <div className="text-center">
          <CheckCircle2 className="mx-auto text-green-600" size={56} />
          <h1 className="mt-3 text-2xl font-bold text-green-700">Verified Certificate</h1>
          <p className="text-gray-600 text-sm">
            This certificate was earned by attending the session.
          </p>
        </div>

        {/* Certificate preview card (HTML, no image stored) */}
        <div className="mt-8 bg-[#f8f7ff] border-4 border-[#1e1b4b] rounded-xl overflow-hidden shadow">
          <div className="bg-[#1e1b4b] text-center py-5">
            <p className="text-white text-2xl font-bold tracking-widest">CERTIFICATE</p>
            <p className="text-[#c9a227] text-xs tracking-[0.3em] mt-1">OF PARTICIPATION</p>
          </div>
          <div className="px-6 py-8 text-center">
            <p className="text-gray-500 text-sm">This certificate is proudly presented to</p>
            <p className="mt-2 text-3xl font-serif italic font-bold text-[#1e1b4b]">
              {data.student_name}
            </p>
            <div className="mx-auto mt-2 w-48 h-px bg-[#c9a227]" />
            <p className="mt-4 text-gray-500 text-sm">for successfully attending</p>
            <p className="mt-1 text-xl font-bold text-indigo-600">{data.event_title}</p>
            <p className="mt-1 text-gray-500 text-sm">held on {data.event_date}</p>
            <p className="mt-5 text-xs text-gray-400">ORGANIZED BY</p>
            <p className="font-semibold text-[#1e1b4b]">{data.organizer_name}</p>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-gray-400">Certificate ID: {code}</p>
      </div>
    </div>
  );
}