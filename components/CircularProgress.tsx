import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

interface Props {
  value: number;      // Örn: 345
  maxValue?: number;  // Örn: 10000
  size?: number;
  duration?: number;
}

export default function AdvancedCircularProgress({
  value,
  maxValue = 10000,   // Varsayılan hedef 10.000 adım
  size = 180,
  duration = 1500,
}: Props) {
  const strokeWidth = 14;
  const center = size / 2;
  const radius = center - strokeWidth;

  const [animatedValue, setAnimatedValue] = useState(0);

  const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

  useEffect(() => {
    let frame = 0;
    const totalFrames = Math.max(1, duration / 16);

    const interval = setInterval(() => {
      frame++;

      const easedProgress = easeOutCubic(frame / totalFrames);
      const val = Math.min(value, easedProgress * value);

      setAnimatedValue(val);

      if (frame >= totalFrames) clearInterval(interval);
    }, 16);

    return () => clearInterval(interval);
  }, [value]);

  const circumference = 2 * Math.PI * radius;

  // 🔥 VALUE değil PROGRESS hesaplıyoruz
  const progress = animatedValue / maxValue;      // 0 → 1
  const bounded = Math.min(1, progress);          // Safety
  const strokeOffset = circumference * (1 - bounded);

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="red" />
            <Stop offset="50%" stopColor="orange" />
            <Stop offset="100%" stopColor="yellowgreen" />
          </LinearGradient>
        </Defs>

        {/* Background Circle */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke="#e9e9e9"
          strokeWidth={strokeWidth}
          fill="none"
          transform={`rotate(-90 ${center} ${center})`}
        />

        {/* Progress Circle */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke="url(#grad)"
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeOffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
        />
      </Svg>

      <View style={{ position: 'absolute', alignItems: 'center' }}>
        <Text style={{ fontSize: 22, fontWeight: '600' }}>Sahip Olduğun</Text>
        <Text style={{ fontSize: 28, fontWeight: '600' }}>
          {Math.round(animatedValue)}
        </Text>
        <Text style={{ fontSize: 22, fontWeight: '600' }}>
          {animatedValue > 1 ? 'adımlar' : 'adım'}
        </Text>
      </View>
    </View>
  );
}
