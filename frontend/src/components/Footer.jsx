import { Link } from "react-router-dom";
import { Ticket } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function Footer() {
  const { user } = useAuth();

  const links = [
    { label: "Events", to: "/events" },
    { label: "Verify Certificate", to: "/verify" },
    ...(user
      ? [
          ...(user.role === "student" ? [{ label: "My Tickets", to: "/my-tickets" }] : []),
          ...(user.role === "organizer" ? [{ label: "Dashboard", to: "/organizer" }] : []),
          { label: "Profile", to: "/profile" },
        ]
      : [
          { label: "Login", to: "/login" },
          { label: "Sign up", to: "/signup" },
        ]),
  ];

  return (
    <footer className="bg-indigo-50/60">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Ticket size={18} />
            </span>
            <span className="font-bold text-slate-900">EventHouse</span>
          </div>
          <p className="mt-2 text-sm text-slate-500">
            Event registration and QR check-in for colleges.
          </p>
        </div>

        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {links.map((link) => (
            <li key={link.label}>
              <Link to={link.to} className="text-sm text-slate-600 hover:text-indigo-600">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <p className="text-xs text-slate-500">© 2026 EventHouse</p>
      </div>
    </footer>
  );
}

export default Footer;