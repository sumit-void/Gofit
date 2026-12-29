import React, { useMemo } from 'react';
import { View } from 'react-native';
import { fitCamera, MapCanvas, project } from './MapCanvas';
import { RoutePoint } from '../../lib/types';

export function RouteMap({ route, width, height, strokeWidth, padding = 24, follow = false, rounded = 12 }: {
  route: RoutePoint[]; width: number; height: number; strokeWidth?: number; padding?: number; rounded?: number;
  /** Keep the latest point centred instead of fitting the whole route. */
  follow?: boolean;
}) {
  const camera = useMemo(() => {
    if (!route.length || width <= 0 || height <= 0) return null;
    const last = route[route.length - 1];
    return follow ? { ...project(last.latitude, last.longitude), zoom: 16.2 } : fitCamera(route, width, height, padding);
  }, [route, width, height, padding, follow]);
  if (!camera) return null;
  return (
    <View style={{ borderRadius: rounded, overflow: 'hidden' }}>
      <MapCanvas route={route} camera={camera} width={width} height={height} strokeWidth={strokeWidth} live={follow} />
    </View>
  );
}
