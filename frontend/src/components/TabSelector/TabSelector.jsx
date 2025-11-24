import React from 'react';
import "./TabSelector.css";

const TabSelector = ({ activeTab, onTabChange}) => {
    return (
        <div className="tab-selector">
            <button className={`tab-button ${activeTab === "charts" ? "active" : ""}`} onClick={() => onTabChange("charts")}>
                Charts
            </button>
            <button className={`tab-button ${activeTab === 'worldmap' ? 'active' : ''}`} onClick={() => onTabChange('worldmap')}>
                World Map
            </button>
        </div>
    );
};

export default TabSelector;