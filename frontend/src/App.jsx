import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Events from "./pages/Events";
import OrganizerDashboard from "./pages/OrganizerDashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import CreateEvent from "./pages/CreateEvent";
import EventDetails from "./pages/EventDetails";
import MyTickets from "./pages/MyTickets";
import TicketDetail from "./pages/TicketDetail";
import ScanTicket from "./pages/ScanTicket";
import EditEvent from "./pages/EditEvent";
import VerifyCertificate from "./pages/VerifyCertificate";
import Profile from "./pages/Profile";
import VerifyLookup from "./pages/VerifyLookup";

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900">Page not found</h1>
      <Link to="/" className="font-semibold text-indigo-600 hover:underline">
        Go back home
      </Link>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/events" element={<ProtectedRoute><Events /></ProtectedRoute>} />
        <Route
          path="/organizer"
          element={
            <ProtectedRoute roles={["organizer"]}>
              <OrganizerDashboard />
            </ProtectedRoute>
          }
        />

        <Route path="/organizer/create" 
          element={ 
            <ProtectedRoute roles={["organizer"]}>
              <CreateEvent />
            </ProtectedRoute> 
          }             
        />  
        <Route path="/events/:id"
          element={
          <ProtectedRoute>
            <EventDetails />
          </ProtectedRoute>
          }
        />
        <Route path="/my-tickets"
          element={
          <ProtectedRoute roles={["student"]}>
            <MyTickets />
          </ProtectedRoute>
          }
        />
        <Route path="/my-tickets/:id"
          element={
          <ProtectedRoute roles={["student"]}>
            <TicketDetail />
          </ProtectedRoute>
          }
        />
        <Route path="/organizer/events/:id/scan"
          element={
          <ProtectedRoute roles={["organizer"]}>
            <ScanTicket />
          </ProtectedRoute>
          }
        />
        <Route path="/organizer/events/:id/edit"
          element={
          <ProtectedRoute roles={["organizer"]}>
            <EditEvent />
          </ProtectedRoute>
          }
        />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/verify/:code" element={<VerifyCertificate />} />
        <Route path="/verify" element={<VerifyLookup />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;