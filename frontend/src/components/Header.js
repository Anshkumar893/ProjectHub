import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Code, Bell, User, SignOut, Plus } from '@phosphor-icons/react';
import { useAuth } from '../contexts/AuthContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';

const Header = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 bg-black/60 backdrop-blur-xl border-b border-white/10 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/dashboard" className="flex items-center gap-2" data-testid="header-logo">
            <Code size={32} weight="bold" className="text-[#00E5FF]" />
            <span
              className="text-2xl font-black tracking-tighter"
              style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}
            >
              ProjectHub
            </span>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            <Link
              to="/dashboard"
              data-testid="nav-dashboard"
              className="text-white/70 hover:text-white transition-colors font-medium"
            >
              Dashboard
            </Link>
            <Link
              to="/explore"
              data-testid="nav-explore"
              className="text-white/70 hover:text-white transition-colors font-medium"
            >
              Explore
            </Link>
            <Link
              to="/bookmarks"
              data-testid="nav-bookmarks"
              className="text-white/70 hover:text-white transition-colors font-medium"
            >
              Bookmarks
            </Link>
          </nav>

          {/* Right Side */}
          <div className="flex items-center gap-4">
            <Link
              to="/projects/new"
              data-testid="header-create-project"
              className="hidden sm:flex items-center gap-2 px-4 py-2 bg-[#00E5FF] text-black font-bold rounded-sm hover:bg-[#00D4EE] transition-colors"
            >
              <Plus size={20} weight="bold" />
              New Project
            </Link>

            {/* Notifications */}
            <Link
              to="/notifications"
              data-testid="notifications-btn"
              className="relative p-2 hover:bg-white/10 rounded-sm transition-colors"
            >
              <Bell size={24} weight="bold" className="text-white/70" />
              {/* Notification badge - add count later */}
            </Link>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button data-testid="user-menu-btn" className="focus:outline-none">
                  <Avatar className="w-10 h-10 border-2 border-white/20">
                    <AvatarImage src={user?.picture} alt={user?.name} />
                    <AvatarFallback className="bg-[#00E5FF] text-black font-bold">
                      {user?.name?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 bg-[#0A0A0A] border border-white/20 text-white"
              >
                <div className="px-3 py-2">
                  <p className="font-bold">{user?.name}</p>
                  <p className="text-sm text-white/60">{user?.email}</p>
                </div>
                <DropdownMenuSeparator className="bg-white/10" />
                <DropdownMenuItem
                  onClick={() => navigate(`/profile/${user?.user_id}`)}
                  data-testid="menu-profile"
                  className="cursor-pointer focus:bg-white/10"
                >
                  <User size={16} className="mr-2" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-white/10" />
                <DropdownMenuItem
                  onClick={handleLogout}
                  data-testid="menu-logout"
                  className="cursor-pointer focus:bg-white/10 text-red-400"
                >
                  <SignOut size={16} className="mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
