import React from 'react';
import { Status, Priority } from '../../types';

interface BadgeProps {
  type: 'status' | 'priority';
  value: Status | Priority;
}

const Badge: React.FC<BadgeProps> = ({ type, value }) => {
  const baseClasses = 'px-2 py-1 text-xs font-semibold leading-tight rounded-full';
  
  const statusColors: Record<Status, string> = {
    [Status.Pass]: 'bg-green-100 text-green-800',
    [Status.Fail]: 'bg-red-100 text-red-800',
    [Status.Blocked]: 'bg-yellow-100 text-yellow-800',
    [Status.NotRun]: 'bg-gray-100 text-gray-800',
    [Status.InProgress]: 'bg-blue-100 text-blue-800',
  };

  const priorityColors: Record<Priority, string> = {
    [Priority.Critical]: 'text-red-600 font-bold',
    [Priority.High]: 'text-orange-600',
    [Priority.Medium]: 'text-yellow-600',
    [Priority.Low]: 'text-green-600',
  };

  if (type === 'status') {
    return <span className={`${baseClasses} ${statusColors[value as Status]}`}>{value}</span>;
  }

  if (type === 'priority') {
    return <span className={`${priorityColors[value as Priority]}`}>{value}</span>
  }

  return null;
};

export default Badge;