import { useCallback, useEffect, useRef, useState } from 'react';
import { DragPayload } from '../types';

export interface ActiveTouchDrag {
  payload: DragPayload;
  label: string;
  imageUrl: string;
  x: number;
  y: number;
  hoverTargetId: string | null;
}

interface UseTouchDragOptions {
  longPressMs?: number;
  onDropTarget: (targetId: string, payload: DragPayload) => void;
}

export function useTouchDrag({
  longPressMs = 260,
  onDropTarget,
}: UseTouchDragOptions) {
  const [activeDrag, setActiveDrag] = useState<ActiveTouchDrag | null>(null);
  const timerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const pendingRef = useRef<{
    payload: DragPayload;
    label: string;
    imageUrl: string;
  } | null>(null);
  const activeDragRef = useRef<ActiveTouchDrag | null>(null);
  const justDraggedRef = useRef(false);

  useEffect(() => {
    activeDragRef.current = activeDrag;
  }, [activeDrag]);

  const cancelPending = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    pendingRef.current = null;
    startPosRef.current = null;
  }, []);

  const findDropTargetAt = useCallback((x: number, y: number): string | null => {
    const els = document.elementsFromPoint(x, y);
    for (const el of els) {
      if (el instanceof HTMLElement) {
        const dropId = el.getAttribute('data-drop-target');
        if (dropId) return dropId;
      }
    }
    return null;
  }, []);

  const startTouchCandidate = useCallback(
    (
      e: React.TouchEvent,
      payload: DragPayload,
      label: string,
      imageUrl: string
    ) => {
      if (e.touches.length !== 1) {
        cancelPending();
        return;
      }
      const touch = e.touches[0];
      cancelPending();
      startPosRef.current = { x: touch.clientX, y: touch.clientY };
      pendingRef.current = { payload, label, imageUrl };

      timerRef.current = window.setTimeout(() => {
        if (!pendingRef.current || !startPosRef.current) return;
        const { x, y } = startPosRef.current;
        if (navigator.vibrate) {
          try {
            navigator.vibrate(20);
          } catch {
            // ignore
          }
        }
        const hoverTargetId = findDropTargetAt(x, y);
        const dragState: ActiveTouchDrag = {
          payload: pendingRef.current.payload,
          label: pendingRef.current.label,
          imageUrl: pendingRef.current.imageUrl,
          x,
          y,
          hoverTargetId,
        };
        activeDragRef.current = dragState;
        setActiveDrag(dragState);
      }, longPressMs);
    },
    [cancelPending, findDropTargetAt, longPressMs]
  );

  useEffect(() => {
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        cancelPending();
        return;
      }
      const touch = e.touches[0];

      // If not yet dragging, cancel long-press if user is scrolling
      if (!activeDragRef.current) {
        if (startPosRef.current) {
          const dx = touch.clientX - startPosRef.current.x;
          const dy = touch.clientY - startPosRef.current.y;
          if (Math.hypot(dx, dy) > 10) {
            cancelPending();
          }
        }
        return;
      }

      // Actively dragging — prevent page scroll and track finger
      e.preventDefault();
      const hoverTargetId = findDropTargetAt(touch.clientX, touch.clientY);
      const next: ActiveTouchDrag = {
        ...activeDragRef.current,
        x: touch.clientX,
        y: touch.clientY,
        hoverTargetId,
      };
      activeDragRef.current = next;
      setActiveDrag(next);
    };

    const handleTouchEnd = () => {
      cancelPending();
      const current = activeDragRef.current;
      if (!current) return;

      justDraggedRef.current = true;
      window.setTimeout(() => {
        justDraggedRef.current = false;
      }, 280);

      if (current.hoverTargetId) {
        onDropTarget(current.hoverTargetId, current.payload);
      }
      activeDragRef.current = null;
      setActiveDrag(null);
    };

    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);
    window.addEventListener('touchcancel', handleTouchEnd);

    return () => {
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [cancelPending, findDropTargetAt, onDropTarget]);

  const wasJustDragged = useCallback(() => justDraggedRef.current, []);

  return {
    activeDrag,
    startTouchCandidate,
    wasJustDragged,
  };
}
