import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Bug, CheckSquare, Calendar, BarChart3, Users, Settings, Briefcase, Play, FlaskConical } from 'lucide-react';

interface SidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

const navItems = [
  { to: '/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/projects', icon: Briefcase, label: 'Projects' },
  { to: '/test-runs', icon: Play, label: 'Test Runs' },
  { to: '/defects', icon: Bug, label: 'Defects' },
  { to: '/requirements', icon: CheckSquare, label: 'Requirements' },
  { to: '/test-plans', icon: Calendar, label: 'Test Plans' },
  { to: '/reports', icon: BarChart3, label: 'Reports' },
  { to: '/users', icon: Users, label: 'Users' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

const Sidebar: React.FC<SidebarProps> = ({ sidebarOpen, setSidebarOpen }) => {
  const linkClasses = "flex items-center px-4 py-2.5 text-primary-foreground/80 transition-colors duration-200 transform rounded-lg hover:bg-primary-light";
  const activeLinkClasses = "bg-white text-primary font-semibold shadow-inner";

  return (
    <>
      <div className={`fixed inset-y-0 left-0 z-30 w-64 overflow-y-auto transition duration-300 transform bg-primary lg:translate-x-0 lg:static lg:inset-0 ${sidebarOpen ? 'translate-x-0 ease-out' : '-translate-x-full ease-in'}`}>
        <div className="flex items-center justify-center mt-8">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-8 h-8 text-primary-foreground"/>
            <span className="text-2xl font-semibold text-primary-foreground">QA Matrix</span>
          </div>
        </div>
        <nav className="mt-10 px-4">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `${linkClasses} ${isActive ? activeLinkClasses : ''} mb-2`}
            >
              <item.icon className="w-5 h-5" />
              <span className="mx-4">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </>
  );
};

export default Sidebar;