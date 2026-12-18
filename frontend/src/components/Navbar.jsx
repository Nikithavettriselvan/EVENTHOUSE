
import { useEffect, useRef, useState } from "react";
import { Ticket, Search, Menu, X } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const links = [
  { label: "Browse Events", to: "/events" },
  { label: "How it Works", href: "/#how-it-works" },
  { label: "For Organizers", href: "/#organizers" },
];

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");

  const menuRef = useRef(null);

  const close = () => setOpen(false);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    setOpen(false);
    navigate(q ? `/events?search=${encodeURIComponent(q)}` : "/events");
  };

  const handleLogout = () => {
    logout();
    setOpen(false);
    setMenuOpen(false);
    navigate("/login");
  };

  // Mobile drawer: prevent background scrolling and close with Escape.
  // Desktop dropdown: close when clicking outside.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";

    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        setMenuOpen(false);
      }
    };

    const onClickOutside = (e) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target)
      ) {
        setMenuOpen(false);
      }
    };

    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClickOutside);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [open]);

  // Fix: Scroll to homepage sections when navigating from any page.
  useEffect(() => {
    if (location.hash) {
      const sectionId = location.hash.substring(1);

      requestAnimationFrame(() => {
        document.getElementById(sectionId)?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    }
  }, [location.pathname, location.hash]);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/90 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Ticket size={20} />
            </span>

            <span className="text-lg font-bold text-slate-900">
              Event<span className="text-indigo-600">House</span>
            </span>
          </Link>

          {/* Desktop links */}
          <div className="hidden items-center gap-6 md:flex">
            {links.map((link) =>
              link.to ? (
                <Link
                  key={link.label}
                  to={link.to}
                  className="text-sm font-medium text-slate-600 hover:text-indigo-600"
                >
                  {link.label}
                </Link>
              ) : (
                <Link
                  key={link.label}
                  to={link.href}
                  className="text-sm font-medium text-slate-600 hover:text-indigo-600"
                >
                  {link.label}
                </Link>
              )
            )}
          </div>

          {/* Search box (desktop only) */}
          <form
            onSubmit={handleSearch}
            className="hidden w-64 items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 lg:flex"
          >
            <Search size={16} className="text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
            />
          </form>

          {/* Desktop buttons */}
          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                {/* Role-based navigation */}
                {user.role === "student" && (
                  <Link
                    to="/my-tickets"
                    className="text-sm font-semibold text-slate-700 hover:text-indigo-600"
                  >
                    My Tickets
                  </Link>
                )}

                {user.role === "organizer" && (
                  <Link
                    to="/organizer"
                    className="text-sm font-semibold text-slate-700 hover:text-indigo-600"
                  >
                    Dashboard
                  </Link>
                )}

                {/* Profile dropdown */}
                <div className="relative" ref={menuRef}>
                  <button
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-label="Account menu"
                    aria-expanded={menuOpen}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    {user.name?.trim().charAt(0).toUpperCase()}
                  </button>

                  {menuOpen && (
                    <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                      <div className="border-b border-slate-100 px-3 py-2">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {user.name}
                        </p>

                        <p className="text-xs capitalize text-slate-500">
                          {user.role}
                        </p>
                      </div>

                      {/* Profile Link */}
                      <Link
                        to="/profile"
                        onClick={() => setMenuOpen(false)}
                        className="mt-1 block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                      >
                        Profile
                      </Link>

                      <button
                        onClick={handleLogout}
                        className="mt-1 w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                      >
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-semibold text-slate-700 hover:text-indigo-600"
                >
                  Login
                </Link>

                <Link
                  to="/signup"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Hamburger button (mobile only) */}
          <button
            className="rounded-lg p-2 text-slate-700 md:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
          >
            <Menu size={24} />
          </button>
        </nav>
      </header>

      {/* Mobile drawer */}

      {/* Dark background */}
      <div
        onClick={close}
        className={`fixed inset-0 z-[60] bg-black/40 transition-opacity duration-300 md:hidden ${
          open
            ? "opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      {/* Mobile sliding drawer */}
      <aside
        aria-hidden={!open}
        className={`fixed right-0 top-0 z-[70] flex h-full w-72 max-w-[80%] flex-col bg-white p-6 shadow-xl transition-transform duration-300 md:hidden ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Drawer header */}
        <div className="flex items-center justify-between">
          <span className="text-lg font-bold text-slate-900">
            Event<span className="text-indigo-600">House</span>
          </span>

          <button
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100"
            onClick={close}
            aria-label="Close menu"
          >
            <X size={24} />
          </button>
        </div>

        {/* Mobile navigation links */}
        <div className="mt-8 flex flex-col gap-1">
          {links.map((link) =>
            link.to ? (
              <Link
                key={link.label}
                to={link.to}
                onClick={close}
                className="rounded-lg px-3 py-3 text-base font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
              >
                {link.label}
              </Link>
            ) : (
              <Link
                key={link.label}
                to={link.href}
                onClick={close}
                className="rounded-lg px-3 py-3 text-base font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
              >
                {link.label}
              </Link>
            )
          )}
        </div>

        {/* Mobile account actions */}
        <div className="mt-auto flex flex-col gap-3">
          {user ? (
            <>
              {/* Profile Link */}
              <Link
                to="/profile"
                onClick={close}
                className="rounded-lg border border-slate-200 px-4 py-3 text-center font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
              >
                Profile
              </Link>

              {user.role === "student" && (
                <Link
                  to="/my-tickets"
                  onClick={close}
                  className="rounded-lg border border-slate-200 px-4 py-3 text-center font-semibold text-slate-700"
                >
                  My Tickets
                </Link>
              )}

              {user.role === "organizer" && (
                <Link
                  to="/organizer"
                  onClick={close}
                  className="rounded-lg border border-slate-200 px-4 py-3 text-center font-semibold text-slate-700"
                >
                  Dashboard
                </Link>
              )}

              <button
                onClick={handleLogout}
                className="rounded-lg border border-slate-200 px-4 py-3 text-center font-semibold text-slate-700"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                onClick={close}
                className="rounded-lg border border-slate-200 px-4 py-3 text-center font-semibold text-slate-700"
              >
                Login
              </Link>

              <Link
                to="/signup"
                onClick={close}
                className="rounded-lg bg-indigo-600 px-4 py-3 text-center font-semibold text-white"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </aside>
    </>
  );
}

export default Navbar;
