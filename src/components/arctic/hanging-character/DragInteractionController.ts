import { useRef, useState, type PointerEvent } from "react";
import type { HangingCharacterConfig } from "./InteractionConfig";

export function useDragInteractionController(
  config: HangingCharacterConfig,
  onActivate?: () => void,
) {
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [pullDistance, setPullDistance] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startX = useRef<number | null>(null);
  const startY = useRef<number | null>(null);
  const pullRef = useRef(0);
  const activatedRef = useRef(false);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    startX.current = event.clientX;
    startY.current = event.clientY;
    pullRef.current = 0;
    activatedRef.current = false;
    setIsDragging(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (startX.current === null || startY.current === null) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    // Use the drag-target's own rect (not the parent companion, which is now full-viewport-wide)
    const characterCenterX = bounds.left + bounds.width / 2;
    const characterHalfWidth = 74 * config.characterScale;
    const minHorizontal = Math.max(-config.maxSwingDistance, characterHalfWidth - characterCenterX);
    const maxHorizontal = Math.min(
      config.maxSwingDistance,
      window.innerWidth - characterHalfWidth - characterCenterX,
    );
    // Keep the character's hit area inside the viewport while leaving room for the pull gesture.
    const maxDownward = Math.max(0, window.innerHeight - 16 - bounds.bottom);
    const horizontal = Math.max(
      minHorizontal,
      Math.min(maxHorizontal, event.clientX - startX.current),
    );
    const vertical = Math.max(
      -config.maxUpwardTravel,
      Math.min(Math.min(config.maxPullDistance, maxDownward), event.clientY - startY.current),
    );
    pullRef.current = Math.max(0, vertical);
    setDragOffset({ x: horizontal, y: vertical });
    setPullDistance(pullRef.current);
  };

  const onPointerEnd = (event: PointerEvent<HTMLDivElement>, allowActivation = true) => {
    if (startX.current === null || startY.current === null) return;
    const shouldActivate =
      allowActivation && pullRef.current >= config.activationThreshold && !activatedRef.current;
    activatedRef.current = shouldActivate;
    startX.current = null;
    startY.current = null;
    setIsDragging(false);
    setPullDistance(0);
    setDragOffset({ x: 0, y: 0 });
    if (shouldActivate) onActivate?.();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onLostPointerCapture = (event: PointerEvent<HTMLDivElement>) => {
    onPointerEnd(event, false);
  };

  return {
    dragOffset,
    pullDistance,
    isDragging,
    onPointerDown,
    onPointerMove,
    onPointerUp: (event: PointerEvent<HTMLDivElement>) => onPointerEnd(event),
    onPointerCancel: (event: PointerEvent<HTMLDivElement>) => onPointerEnd(event, false),
    onLostPointerCapture,
  };
}