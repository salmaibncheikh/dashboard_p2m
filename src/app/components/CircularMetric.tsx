import { motion } from 'motion/react';
import { useEffect, useState } from 'react';

interface CircularMetricProps {
  label: string;
  value: number;
  max: number;
  unit?: string;
  color: string;
  description: string;
  index: number;
}

export function CircularMetric({
  label,
  value,
  max,
  unit,
  color,
  description,
  index,
}: CircularMetricProps) {
  const [animatedValue, setAnimatedValue] = useState(0);
  const percentage = Math.min((value / max) * 100, 100);
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedValue(value);
    }, index * 150);
    return () => clearTimeout(timer);
  }, [value, index]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.1, type: 'spring', stiffness: 200 }}
      className="glass-panel rounded-xl p-6 hover:bg-opacity-80 transition-all duration-300 glow-border group"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm text-cyan-400/70 mb-1">{label}</p>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: index * 0.1 + 0.3 }}
            className="text-2xl neon-text"
            style={{ color }}
          >
            {animatedValue.toFixed(label === 'SSIM' || label === 'LPIPS' ? 4 : 2)}
            {unit && <span className="text-sm ml-1 opacity-70">{unit}</span>}
          </motion.p>
        </div>

        <div className="relative w-24 h-24">
          <svg className="transform -rotate-90 w-24 h-24">
            <circle
              cx="48"
              cy="48"
              r="45"
              stroke="rgba(34, 211, 238, 0.1)"
              strokeWidth="6"
              fill="none"
            />
            <motion.circle
              cx="48"
              cy="48"
              r="45"
              stroke={color}
              strokeWidth="6"
              fill="none"
              strokeLinecap="round"
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ delay: index * 0.1 + 0.2, duration: 1, ease: 'easeOut' }}
              style={{
                strokeDasharray: circumference,
                filter: `drop-shadow(0 0 8px ${color})`,
              }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: index * 0.1 + 0.5 }}
              className="text-lg font-bold"
              style={{ color }}
            >
              {Math.round(percentage)}%
            </motion.span>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-400">{description}</p>
    </motion.div>
  );
}
