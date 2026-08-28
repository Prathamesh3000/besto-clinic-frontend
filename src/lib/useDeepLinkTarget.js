import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Read a deep-link target id from the URL (e.g. `?appointment=<id>`), scroll it
 * into view once the list has rendered, and flash a highlight ring on it.
 *
 * The caller marks the row with `id={elementId(targetId)}` — by default
 * `${param}-${id}` — and applies `highlightCls` when `targetId` matches.
 *
 * The param is stripped from the URL after the highlight fades so a refresh or
 * a back-navigation doesn't re-trigger it.
 *
 * @param {string} param      query-string key, e.g. 'appointment'
 * @param {boolean} ready     true once the list data has rendered
 * @returns {string|null}     the id to highlight, or null
 */
export function useDeepLinkTarget(param, ready = true) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [targetId, setTargetId] = useState(null);

  const fromUrl = searchParams.get(param);

  useEffect(() => {
    if (fromUrl) setTargetId(fromUrl);
  }, [fromUrl]);

  useEffect(() => {
    if (!targetId || !ready) return undefined;

    const el = document.getElementById(`${param}-${targetId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });

    const timer = setTimeout(() => {
      setTargetId(null);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete(param);
          return next;
        },
        { replace: true },
      );
    }, 2600);

    return () => clearTimeout(timer);
  }, [targetId, ready, param, setSearchParams]);

  return targetId;
}

/** Ring applied to the row a notification pointed at. */
export const DEEP_LINK_HIGHLIGHT = 'ring-2 ring-primary-400 ring-offset-2 transition-shadow duration-500';

export default useDeepLinkTarget;
