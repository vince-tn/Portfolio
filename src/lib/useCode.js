import { useEffect, useLayoutEffect, useRef } from 'react';
import { code } from './code';

export default function useCode(id, stage, scene) {
  const latest = useRef(null);
  latest.current = { ...scene, stage };
  const { type, value } = scene;
  useLayoutEffect(() => code().join(id, () => latest.current), [id]);
  useEffect(() => code().alter(id), [id, type, value]);
}
