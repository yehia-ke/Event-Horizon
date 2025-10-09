import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import logo from "./assets/react.svg";
import "./App.css";

// Import your pages from ./pages
// Keep page imports for navbar navigation buttons (routes handle rendering)
import AppRoutes from "./routes";

// Navbar component
const navLinks = [
  { label: "Home", to: "/" },
  { label: "About", to: "#about" },
  { label: "Services", to: "#services" },
  { label: "Contact", to: "#contact" },
];

const SimpleScrollNavbar: React.FC = () => {
  const navigate = useNavigate();

  // For anchor links, scroll to section if on /
  const handleNavClick = (to: string) => {
    if (to === "/") {
      navigate("/");
    } else {
      // Scroll only if already on the homepage
      if (window.location.pathname === "/") {
        const id = to.replace("#", "");
        const section = document.getElementById(id);
        if (section) {
          section.scrollIntoView({ behavior: "smooth" });
        }
      } else {
        navigate("/");
        // Wait for navigation, then scroll
        setTimeout(() => {
          const id = to.replace("#", "");
          const section = document.getElementById(id);
          if (section) {
            section.scrollIntoView({ behavior: "smooth" });
          }
        }, 50);
      }
    }
  };

  return (
    <nav className="
      fixed w-[90%] max-w-[900px] left-1/2 -translate-x-1/2 top-8 z-50 rounded-xl
      shadow-md flex items-center justify-between px-6 py-3
      bg-[#1a1629]/80 border border-[#271E37]/70 backdrop-blur-md
    ">
      <div className="flex items-center gap-3">
        <img src={logo} alt="Logo" className="h-8" />
      </div>
      <div className="flex-1 flex items-center justify-center gap-8">
        {navLinks.map((link) => (
          <button
            key={link.label}
            onClick={() => handleNavClick(link.to)}
            className="bg-transparent border-none font-semibold text-lg text-gray-200 cursor-pointer hover:text-[#a78bfa] transition-colors"
          >
            {link.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/login")}
          className="bg-[#271E37] text-white font-medium px-4 py-2 rounded-lg shadow hover:bg-[#3f2a5a] transition"
        >
          Login
        </button>
        <button
          onClick={() => navigate("/signup")}
          className="bg-[#a78bfa] text-[#271E37] font-medium px-4 py-2 rounded-lg shadow hover:bg-[#c4b5fd] transition"
        >
          Get Started
        </button>
      </div>
    </nav>
  );
};

function App() {
  const location = useLocation();

  return (
    <div className="bg-[#18122b] text-gray-200 min-h-screen w-full">
      {location.pathname === "/" && <SimpleScrollNavbar />}
      <AppRoutes />
    </div>
  );
}

export default App;