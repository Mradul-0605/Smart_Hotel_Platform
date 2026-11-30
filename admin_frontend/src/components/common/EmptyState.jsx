import React from 'react';
import { Inbox } from 'lucide-react';

const EmptyState = ({ title = 'No items', description = 'Nothing to show here', icon: Icon = Inbox }) => {
  return (
    <div className="text-center py-10">
      <Icon size={40} className="mx-auto text-gray-400 mb-2" />
      <h3 className="text-lg font-medium text-gray-700">{title}</h3>
      <p className="text-gray-500">{description}</p>
    </div>
  );
};

export default EmptyState;