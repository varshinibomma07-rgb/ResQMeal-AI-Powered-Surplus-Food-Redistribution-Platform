import React from 'react';

export default function GlassCard({ children, className = '', onClick }) {
  return (
    <div 
      onClick={onClick}
      className={`glass-panel glass-panel-hover rounded-xl p-5 md:p-6 transition-all duration-300 ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
