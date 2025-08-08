/**
 * 云朵背景动效组件
 */
import React from 'react';
import { Cloud } from 'lucide-react';

interface CloudBackgroundProps {
  className?: string;
  density?: 'light' | 'medium' | 'heavy';
}

const CloudBackground: React.FC<CloudBackgroundProps> = ({ 
  className = '', 
  density = 'light' 
}) => {
  const cloudCount = {
    light: 3,
    medium: 5,
    heavy: 8
  }[density];

  const clouds = Array.from({ length: cloudCount }, (_, i) => ({
    id: i,
    size: Math.random() * 40 + 20, // 20-60px
    opacity: Math.random() * 0.3 + 0.1, // 0.1-0.4
    top: Math.random() * 80 + 10, // 10-90%
    delay: Math.random() * 20, // 0-20s delay
    duration: Math.random() * 10 + 15, // 15-25s duration
    floatDelay: Math.random() * 6, // 0-6s float delay
  }));

  return (
    <div className={`fixed inset-0 pointer-events-none overflow-hidden ${className}`}>
      {clouds.map((cloud) => (
        <div
          key={cloud.id}
          className="absolute"
          style={{
            top: `${cloud.top}%`,
            left: '-100px',
            animationDelay: `${cloud.delay}s`,
            animationDuration: `${cloud.duration}s`,
          }}
        >
          <Cloud
            className="cloud-drift cloud-float text-blue-200"
            size={cloud.size}
            style={{
              opacity: cloud.opacity,
              animationDelay: `${cloud.floatDelay}s`,
            }}
          />
        </div>
      ))}
      
      {/* 静态装饰云朵 */}
      <div className="absolute top-10 right-10 opacity-20">
        <Cloud className="cloud-float text-blue-300" size={60} />
      </div>
      <div className="absolute bottom-20 left-10 opacity-15">
        <Cloud className="cloud-float text-cyan-300" size={40} style={{ animationDelay: '2s' }} />
      </div>
      <div className="absolute top-1/3 right-1/4 opacity-10">
        <Cloud className="cloud-float text-blue-400" size={80} style={{ animationDelay: '4s' }} />
      </div>
    </div>
  );
};

export default CloudBackground;