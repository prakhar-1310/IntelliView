import React, { useRef, useEffect } from "react";

const WIDTH = 320;
const MARGIN = 12;

export default function Popover({ open, anchorRef, onClose, children }) {
  const popoverRef = useRef();

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target) &&
        (!anchorRef.current || !anchorRef.current.contains(event.target))
      ) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open, onClose, anchorRef]);

  if (!open) return null;

  // Position below anchor
  const anchorRect = anchorRef.current?.getBoundingClientRect();
  const style = anchorRect
    ? {
        position: "fixed",
        top: anchorRect.bottom + 8,
        // centred under the anchor, but kept inside the screen
        left: Math.max(
          MARGIN,
          Math.min(
            anchorRect.left + anchorRect.width / 2 - WIDTH / 2,
            document.documentElement.clientWidth - WIDTH - MARGIN
          )
        ),
        width: WIDTH,
        maxHeight: `calc(100vh - ${anchorRect.bottom + 8 + MARGIN}px)`,
        zIndex: 1000,
      }
    : { display: "none" };

  return (
    <div ref={popoverRef} style={style} className="bg-white rounded-lg shadow-lg p-4 overflow-y-auto border border-black/10">
      {children}
    </div>
  );
}
