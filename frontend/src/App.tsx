import { Routes, Route, useNavigate, useLocation } from "react-router-dom";
import React from "react";
import logo from "./assets/react.svg";
import "./App.css";

// Import your pages from ./pages
import Login from "./pages/Login/Login";
import Signup from "./pages/Signup/Signup";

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

function HomePage() {
  return (
    <div className="pt-28">
      <section id="home" className="min-h-[60vh] flex flex-col items-center justify-center">
        <h1 className="text-5xl font-bold mb-4 text-[#a78bfa]">Welcome Home</h1>
        <p className="text-lg text-gray-400 max-w-xl text-center">
          This is the Home section. Scroll down or use the navbar to see more.
        </p>
      </section>
      <section id="about" className="min-h-[60vh] flex flex-col items-center justify-center bg-[#1a1629] w-full">
        <h1 className="text-4xl font-bold mb-4 text-[#a78bfa]">About Us</h1>
        <p className="text-lg text-gray-400 max-w-xl text-center">
          We are a company dedicated to making awesome stuff!
        </p>
      </section>
      <section id="services" className="min-h-[60vh] flex flex-col items-center justify-center">
        <h1 className="text-4xl font-bold mb-4 text-[#a78bfa]">Our Services</h1>
        <ul className="text-lg text-gray-400 max-w-xl text-center list-disc list-inside">
          <li>Web Development</li>
          <li>UI/UX Design</li>
          <li>Consulting</li>
        </ul>
      </section>
      <section id="contact" className="min-h-[60vh] flex flex-col items-center justify-center bg-[#1a1629] w-full">
        <h1 className="text-4xl font-bold mb-4 text-[#a78bfa]">Contact</h1>
        <p className="text-lg text-gray-400 max-w-xl text-center">
          Email: info@company.com <br />
          Twitter:{" "}
          <a href="https://twitter.com/company" className="text-[#a78bfa] underline" target="_blank" rel="noopener noreferrer">
            company
          </a>{" "}
          <br />
          LinkedIn:{" "}
          <a href="https://linkedin.com/company/company" className="text-[#a78bfa] underline" target="_blank" rel="noopener noreferrer">
            company
          </a>
        </p>
      </section>
    </div>
  );
}

function App() {
  const location = useLocation();

  return (
    <div className="bg-[#18122b] text-gray-200 min-h-screen w-full">
      {location.pathname === "/" && <SimpleScrollNavbar />}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Routes>
    </div>
  );
}

export default App;