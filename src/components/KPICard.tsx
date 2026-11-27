import React from 'react';

interface KPICardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: string;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  glowColor?: string;
}

const KPICard: React.FC<KPICardProps> = ({
  title, value, subtitle, icon, trend, trendValue, glowColor = '#6c63ff'
}) => {
  const trendColor = trend === 'up' ? '#00d4aa' : trend === 'down' ? '#ff4757' : '#a0a0b0';
  const trendIcon  = trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→';

  return (
    <div className="glass-card p-5 flex flex-col gap-3 transition-all duration-300 hover:scale-105 cursor-default"
      style={{ boxShadow: `0 0 20px ${glowColor}22` }}>

      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium" style={{ color: '#a0a0b0' }}>{title}</span>
        <span className="text-2xl">{icon}</span>
      </div>

      {/* Value */}
      <div className="text-3xl font-bold text-white tracking-tight">{value}</div>

      {/* Footer */}
      <div className="flex items-center justify-between">
        <span className="text-xs" style={{ color: '#a0a0b0' }}>{subtitle}</span>
        {trendValue && (
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
            style={{ color: trendColor, background: `${trendColor}22` }}>
            {trendIcon} {trendValue}
          </span>
        )}
      </div>

      {/* Bottom bar */}
      <div className="h-1 rounded-full w-full" style={{ background: '#2d2d4e' }}>
        <div className="h-1 rounded-full transition-all duration-700"
          style={{ width: '65%', background: `linear-gradient(90deg, ${glowColor}, ${glowColor}88)` }} />
      </div>
    </div>
  );
};

export default KPICard;