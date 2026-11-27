import React from 'react';

const Navbar: React.FC = () => {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4"
      style={{ background: 'rgba(10,10,10,0.95)', borderBottom: '1px solid #2d2d4e', backdropFilter: 'blur(10px)' }}>

      {/* Logo */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg font-bold"
          style={{ background: 'linear-gradient(135deg, #6c63ff, #00d4aa)' }}>
          💰
        </div>
        <span className="text-xl font-bold text-white tracking-tight">
          Fin<span style={{ color: '#6c63ff' }}>Bot</span>
        </span>
        <span className="text-xs px-2 py-0.5 rounded-full font-medium"
          style={{ background: 'rgba(108,99,255,0.2)', color: '#6c63ff', border: '1px solid #6c63ff' }}>
          Beta
        </span>
      </div>

      {/* Info */}
      <div className="flex items-center gap-4 text-sm" style={{ color: '#a0a0b0' }}>
        <span>📅 {new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</span>
        <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: '#00d4aa' }} />
        <span style={{ color: '#00d4aa' }}>Live</span>
      </div>
    </nav>
  );
};

export default Navbar;