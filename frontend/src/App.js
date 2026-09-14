import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ClinicProvider } from "./context/ClinicContext";
import { Navbar } from "./components/layout/Navbar";
import { Footer } from "./components/layout/Footer";
import { StickyMobileBar } from "./components/layout/StickyMobileBar";
import { Home } from "./pages/Home";
import { About } from "./pages/About";
import { Treatments } from "./pages/Treatments";
import { TreatmentDetail } from "./pages/TreatmentDetail";
import { DoctorProfile } from "./pages/DoctorProfile";
import { Gallery } from "./pages/Gallery";
import { Testimonials } from "./pages/Testimonials";
import { BookAppointment } from "./pages/BookAppointment";
import { Contact } from "./pages/Contact";
import { AdminLogin } from "./pages/admin/AdminLogin";
import { AdminDashboard } from "./pages/admin/AdminDashboard";

// Helper component to scroll to top on route navigation
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

// Layout wrapper for public pages with Navbar, Footer & Sticky Mobile Bar
const PublicLayout = ({ children }) => {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <StickyMobileBar />
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <ClinicProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* Public Website Routes */}
            <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
            <Route path="/about" element={<PublicLayout><About /></PublicLayout>} />
            <Route path="/treatments" element={<PublicLayout><Treatments /></PublicLayout>} />
            <Route path="/treatments/:slug" element={<PublicLayout><TreatmentDetail /></PublicLayout>} />
            <Route path="/dentist-profile" element={<PublicLayout><DoctorProfile /></PublicLayout>} />
            <Route path="/gallery" element={<PublicLayout><Gallery /></PublicLayout>} />
            <Route path="/testimonials" element={<PublicLayout><Testimonials /></PublicLayout>} />
            <Route path="/book-appointment" element={<PublicLayout><BookAppointment /></PublicLayout>} />
            <Route path="/contact" element={<PublicLayout><Contact /></PublicLayout>} />

            {/* Admin Portal Routes (Clean Separate View) */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />

            {/* Fallback to Home */}
            <Route path="*" element={<PublicLayout><Home /></PublicLayout>} />
          </Routes>
        </BrowserRouter>
      </ClinicProvider>
    </AuthProvider>
  );
}

export default App;
