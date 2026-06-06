import React, { useState, useEffect } from 'react';
import '../styles/Navbar.css';

const Navbar = ({ toggleSidebar }) => {
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  const handleScroll = () => {
    if (typeof window !== 'undefined') {
      if (window.scrollY > lastScrollY && window.scrollY > 100) { // Scrolling down and past a threshold
        setIsVisible(false);
      } else if (window.scrollY < lastScrollY) { // Scrolling up
        setIsVisible(true);
      }
      setLastScrollY(window.scrollY);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', handleScroll);

      return () => {
        window.removeEventListener('scroll', handleScroll);
      };
    }
  }, [lastScrollY]);

  return (
    <nav className={`navbar ${isVisible ? 'navbar-visible' : 'navbar-hidden'}`}>
      <div className="navbar-content">
        {/* Sidebar toggle button moved to Dashboard page */}
        <h1 className="navbar-title">Kimou Arena</h1>
        {/* You can add more navbar items here */}
      </div>
    </nav>
  );
};

export default Navbar;