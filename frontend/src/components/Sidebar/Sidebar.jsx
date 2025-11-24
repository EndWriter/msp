import React, { useState } from 'react';
import './Sidebar.css';

const Sidebar = ({ activeView, onViewChange }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const menuItems = [
    {
      id: 'data-visualization',
      icon: '📈', // TODO: Remplacer par une vraie icône (ex: ChartBarIcon de lucide-react)
      label: 'Data Visualization'
    },
    {
      id: 'predictions',
      icon: '🤖', // TODO: Remplacer par une vraie icône (ex: TrendingUpIcon de lucide-react)
      label: 'Predictions'
    }
  ];

  return (
    <aside 
      className={`sidebar ${isExpanded ? 'expanded' : 'collapsed'}`}
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
    >
      <nav className="sidebar-nav">
        {menuItems.map(item => (
          <button
            key={item.id}
            className={`sidebar-item ${activeView === item.id ? 'active' : ''}`}
            onClick={() => onViewChange(item.id)}
            title={!isExpanded ? item.label : ''}
          >
            <span className="sidebar-icon">{item.icon}</span>
            {isExpanded && <span className="sidebar-label">{item.label}</span>}
          </button>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;