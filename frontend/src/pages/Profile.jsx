
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Building2, Hash, User as UserIcon, LogOut, Pencil, Camera } from "lucide-react";
import api from "../api/axios"; // un path
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";

function Row({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-indigo-50/60 px-4 py-3">
      <Icon size={18} className="text-indigo-600 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] uppercase tracking-wide text-gray-500">{label}</p>
        {children}
      </div>
    </div>
  );
}

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: user.name || "",
    department: user.department || "",
    register_number: user.register_number || "",
  });
  const [attended, setAttended] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const onPickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // same file thirumba select panna mudiyum
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setError("Image must be 2 MB or smaller");
      return;
    }

    const fd = new FormData();
    fd.append("file", file);
    setUploading(true);
    setError("");

    try {
      const res = await api.post("/uploads/avatar", fd);
      setUser(res.data);
    } catch (err) {
      setError(err.response?.data?.detail?.toString() || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = async () => {
    try {
      const res = await api.delete("/uploads/avatar");
      setUser(res.data);
    } catch {
      setError("Could not remove photo");
    }
  };

  const isStudent = user.role === "student";

  useEffect(() => {
    if (!isStudent) return;
    api.get("/registrations/mine").then((res) => {
      setAttended(res.data.filter((t) => t.checked_in_at).length);
    });
  }, [isStudent]);

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await api.patch("/users/me", form);
      setUser(res.data);
      setEditing(false);
    } catch (err) {
      setError(err.response?.data?.detail?.toString() || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const input = "w-full bg-transparent font-semibold text-gray-900 border-b border-indigo-300 outline-none";

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isStudent ? "Student Profile" : "Organizer Profile"}
          </h1>
          <p className="text-sm text-gray-500">Manage your account details.</p>
        </div>
        <div className="flex gap-2">
          {!editing && (
            <button onClick={() => setEditing(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700">
              <Pencil size={14} /> Edit Profile
            </button>
          )}
          <button onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-50 text-red-600 text-sm font-medium hover:bg-red-50">
            <LogOut size={14} /> Log Out
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[280px_1fr]">
        {/* Left card */}
        <div className="bg-white rounded-2xl shadow p-6 text-center h-fit">
          <div className="relative mx-auto h-24 w-24">
            <Avatar user={user} size={96} />
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              aria-label="Change photo"
              className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-white shadow hover:bg-indigo-700 disabled:opacity-50"
            >
              <Camera size={14} />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={onPickPhoto}
            />
          </div>

          {uploading && <p className="mt-2 text-xs text-slate-500">Uploading...</p>}

          {user.avatar_url && (
            <button onClick={removePhoto} className="mt-2 text-xs text-red-600 hover:underline">
              Remove photo
            </button>
          )}

          <p className="mt-4 text-lg font-bold text-gray-900">{user.name}</p>
          <p className="text-sm text-gray-500 capitalize">{user.role}</p>
          {isStudent && (
            <div className="mt-5 rounded-xl border p-3">
              <p className="text-[11px] uppercase text-gray-500">Events Attended</p>
              <p className="text-2xl font-bold text-indigo-600">{attended ?? "-"}</p>
            </div>
          )}
        </div>

        {/* Right card */}
        <div className="bg-white rounded-2xl shadow p-6 space-y-3">
          <p className="text-xs font-bold tracking-wide text-gray-700">ACCOUNT DETAILS</p>

          <Row icon={UserIcon} label="Full Name">
            {editing ? (
              <input className={input} value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} />
            ) : <p className="font-semibold text-gray-900">{user.name}</p>}
          </Row>

          <Row icon={Mail} label="Email">
            <p className="font-semibold text-gray-900 truncate">{user.email}</p>
          </Row>

          <Row icon={Building2} label="Department">
            {editing ? (
              <input className={input} value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })} />
            ) : <p className="font-semibold text-gray-900">{user.department || "-"}</p>}
          </Row>

          {isStudent && (
            <Row icon={Hash} label="Register No.">
              {editing ? (
                <input className={input} value={form.register_number}
                  onChange={(e) => setForm({ ...form, register_number: e.target.value })} />
              ) : <p className="font-semibold text-gray-900">{user.register_number || "-"}</p>}
            </Row>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          {editing && (
            <div className="flex gap-2 pt-2">
              <button onClick={save} disabled={saving}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium disabled:opacity-50">
                {saving ? "Saving..." : "Save"}
              </button>
              <button onClick={() => { setEditing(false); setError(""); }}
                className="px-4 py-2 rounded-lg border text-sm">
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
