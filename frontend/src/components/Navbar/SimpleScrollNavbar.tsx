import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import logo from "../../assets/react.svg"; // Adjust path as needed
import { logout } from '../../api/auth'

const navLinks = [
  { label: "Home", to: "home" },
  { label: "About", to: "about" },
  { label: "Services", to: "services" },
  { label: "Contact", to: "contact" },
];

const scrollToSection = (id: string) => {
  const section = document.getElementById(id);
  if (section) {
    section.scrollIntoView({ behavior: "smooth" });
  }
};

const SimpleScrollNavbar: React.FC = () => {
  const navigate = useNavigate();
  const [loggedIn, setLoggedIn] = useState(false)

  useEffect(() => {
    setLoggedIn(Boolean(localStorage.getItem('token')))
    const onStorage = () => setLoggedIn(Boolean(localStorage.getItem('token')))
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  return (
    <nav
      className="fixed w-[90%] max-w-[900px] left-1/2 -translate-x-1/2 top-8 z-50 rounded-xl shadow-md bg-white flex items-center justify-between px-6 py-3"
      style={{ backgroundColor: "#fff" }}
    >
      <div className="flex items-center gap-3">
        <img src={logo} alt="Logo" className="h-[32px]" />
      </div>
      <div className="flex-1 flex items-center justify-center gap-8">
        {navLinks.map((link) => (
          <button
            key={link.label}
            onClick={() => scrollToSection(link.to)}
            className="bg-transparent border-none font-semibold text-lg text-[#271E37] cursor-pointer hover:opacity-70 transition-opacity"
            style={{ outline: "none" }}
          >
            {link.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3">
        {!loggedIn ? (
          <>
            <button
              onClick={() => navigate("/login")}
              className="bg-[#271E37] text-white font-medium px-4 py-2 rounded-lg shadow hover:opacity-90 transition-opacity"
            >
              Login
            </button>
            <button
              onClick={() => navigate("/signup")}
              className="bg-[#111] text-white font-medium px-4 py-2 rounded-lg shadow hover:opacity-90 transition-opacity"
            >
              Get Started
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => { logout(); setLoggedIn(false); navigate('/') }}
              className="bg-red-600 text-white font-medium px-4 py-2 rounded-lg shadow hover:opacity-90 transition-opacity"
            >
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
};

export default SimpleScrollNavbar;