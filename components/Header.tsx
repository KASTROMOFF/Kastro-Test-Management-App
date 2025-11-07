import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, User, Menu, LogOut } from 'lucide-react';
import { useData } from '../context/DataContext';

interface HeaderProps {
    sidebarOpen: boolean;
    setSidebarOpen: (open: boolean) => void;
}

const Header: React.FC<HeaderProps> = ({ setSidebarOpen }) => {
  const { state, dispatch } = useData();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  
  const handleLogout = () => {
      dispatch({ type: 'LOGOUT' });
      navigate('/login');
  };

  return (
    <header className="flex items-center justify-between px-6 py-3 bg-surface border-b border-gray-200">
      <div className="flex items-center">
        <button onClick={() => setSidebarOpen(true)} className="text-gray-500 focus:outline-none lg:hidden">
          <Menu className="w-6 h-6" />
        </button>
        <h1 className="text-xl font-semibold text-gray-700 ml-2 hidden sm:block">{state.settings.appName}</h1>
      </div>

      <div className="flex items-center">
        <div className="relative mx-4">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="w-5 h-5 text-gray-500" />
          </span>
          <input className="w-32 pl-10 pr-4 text-primary bg-white border border-gray-200 rounded-md sm:w-64 focus:border-primary focus:ring focus:ring-opacity-40 focus:ring-primary/20" type="text" placeholder="Search" />
        </div>
        <button className="flex mx-4 text-gray-600 focus:outline-none">
          <Bell className="w-6 h-6" />
        </button>
        <div className="relative">
          <button onClick={() => setDropdownOpen(!dropdownOpen)} className="flex items-center gap-2 relative z-10 block rounded-md p-2 focus:outline-none">
            <User className="w-6 h-6 object-cover text-gray-600" />
            <div className="hidden md:block text-left">
              <p className="text-sm font-medium text-text-primary">{state.currentUser?.name}</p>
              <p className="text-xs text-text-secondary">{state.currentUser?.role}</p>
            </div>
          </button>
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-surface rounded-md shadow-lg z-20 border border-gray-200">
                <button onClick={handleLogout} className="w-full text-left flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-gray-100">
                    <LogOut size={14} /> Logout
                </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;