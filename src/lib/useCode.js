import { useEffect, useRef } from 'react';
import { code } from './code';

export default function useCode(active, target, scene, onFormed) {
  const latest = useRef(null);
  latest.current = { ...scene, target, onFormed };
  const { type, value } = scene;
  useEffect(() => {
    if (!active) return;
    const { target: place, ...rest } = latest.current;
    code().show({ ...rest, element: place?.current });
  }, [active, type, value]);
}
