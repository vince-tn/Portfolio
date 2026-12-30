import { useEffect, useRef } from 'react';
import { sand } from './sand';

export default function useSand(active, target, scene, onFormed) {
  const latest = useRef(null);
  latest.current = { ...scene, target, onFormed };
  const { type, value } = scene;
  useEffect(() => {
    if (!active) return;
    const { target: place, ...rest } = latest.current;
    sand().show({ ...rest, element: place?.current });
  }, [active, type, value]);
}
