import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Heart, LogOut, Menu, MessageSquare, ShieldCheck, User, Home, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function Navbar() {
  const { user, userProfile, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navLinks = [
    { label: 'Homestays', to: '/homestays' },
    { label: 'Destinations', to: '/destinations' },
    { label: 'Experiences', to: '/experiences' },
    { label: 'Cuisine', to: '/cuisine' },
    { label: 'Host a Home', to: '/become-a-host' },
  ];

  const handleSignOut = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2DDD3] bg-[#F9F8F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8 h-16">
        {/* Zone 1: Single-element Brand Wordmark */}
        <Link
          to="/"
          className="font-display text-2xl font-semibold tracking-tight text-[#1B4332] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] rounded"
        >
          Uchaai
        </Link>

        {/* Zone 2: 5 concise single-line text links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4A524D]" aria-label="Primary">
          {navLinks.map((item) => {
            const active = location.pathname === item.to || (item.to !== '/' && location.pathname.startsWith(item.to));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  active
                    ? 'border-[#1B4332] text-[#1E2420]'
                    : 'border-transparent hover:text-[#1E2420] hover:border-[#E2DDD3]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {!user ? (
            <Link
              to="/auth"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
          ) : (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#1E2420] bg-white border border-[#E2DDD3] rounded-lg hover:border-[#1B4332]/40 transition-colors whitespace-nowrap shrink-0"
                aria-expanded={menuOpen}
              >
                <User className="h-4 w-4 text-[#1B4332]" />
                <span className="max-w-[120px] truncate">
                  {userProfile?.displayName || user.displayName || 'Account'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#6B736E]" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[#E2DDD3] bg-white py-2 shadow-lg z-50">
                  <div className="px-4 py-2 border-b border-[#E2DDD3]">
                    <p className="text-xs font-medium text-[#6B736E]">
                      {isAdmin ? 'Administrator' : userProfile?.role === 'host' ? 'Homestay Host' : 'Traveller'}
                    </p>
                    <p className="text-xs text-[#4A524D] truncate">{user.email}</p>
                  </div>
                  <Link
                    to="/dashboard"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#1E2420] hover:bg-[#F9F8F5]"
                  >
                    <User className="h-4 w-4 text-[#4A524D]" />
                    Traveller Dashboard
                  </Link>
                  <Link
                    to="/host"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#1E2420] hover:bg-[#F9F8F5]"
                  >
                    <Home className="h-4 w-4 text-[#4A524D]" />
                    Host Dashboard
                  </Link>
                  <Link
                    to="/wishlist"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#1E2420] hover:bg-[#F9F8F5]"
                  >
                    <Heart className="h-4 w-4 text-[#4A524D]" />
                    Saved Wishlist
                  </Link>
                  <Link
                    to="/dashboard?tab=messages"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#1E2420] hover:bg-[#F9F8F5]"
                  >
                    <MessageSquare className="h-4 w-4 text-[#4A524D]" />
                    Messages
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#1B4332] hover:bg-[#F9F8F5]"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Admin Console
                    </Link>
                  )}
                  <div className="my-1 border-t border-[#E2DDD3]" />
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-[#B85A3A] hover:bg-[#F9F8F5] text-left"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg border border-[#E2DDD3] bg-white text-[#1E2420]"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E2DDD3] bg-white px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="block py-2 text-sm font-medium text-[#1E2420] hover:text-[#1B4332]"
            >
              {item.label}
            </Link>
          ))}
          <Link
            to="/our-story"
            className="block py-2 text-sm font-medium text-[#4A524D] hover:text-[#1B4332]"
          >
            Our Story
          </Link>
        </div>
      )}
    </header>
  );
}
