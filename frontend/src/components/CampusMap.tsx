import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Listing } from "../../../shared/types/Listing";
import { findSpot } from "../utils/campusSpots";
import { timeAgo } from "../utils/timeAgo";

// how far you can move the map (the drawing is 150% of the window so 33% is the edge)
const LIMIT = 100 / 3;
const clamp = (value: number) => Math.min(0, Math.max(-LIMIT, value));

// hand drawn map of college hill with a pin for each open item
// drag it or use arrow keys to look around, red border means you hit the edge
export function CampusMap({ listings, onDetails }: { listings: Listing[]; onDetails?: (id: string) => void }) {
  const [offset, setOffset] = useState({ x: -LIMIT / 2, y: -LIMIT / 2 });
  const [atEdge, setAtEdge] = useState(false);
  const world = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const edgeTimer = useRef<number>();

  // moves the map by a bit and flashes the red border if we went too far
  function move(dxPercent: number, dyPercent: number) {
    const wanted = { x: offset.x + dxPercent, y: offset.y + dyPercent };
    const next = { x: clamp(wanted.x), y: clamp(wanted.y) };
    setOffset(next);
    if (next.x !== wanted.x || next.y !== wanted.y) {
      setAtEdge(true);
      window.clearTimeout(edgeTimer.current);
      edgeTimer.current = window.setTimeout(() => setAtEdge(false), 500);
    }
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    drag.current = { x: event.clientX, y: event.clientY, moved: false };
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || !world.current) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    // small wiggles still count as a click on a pin
    if (!drag.current.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    if (!drag.current.moved) event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, moved: true };
    const box = world.current.getBoundingClientRect();
    move((dx / box.width) * 100, (dy / box.height) * 100);
  }
  function onPointerUp() {
    // keep "moved" for one tick so the click after a drag doesn't open a pin
    window.setTimeout(() => { drag.current = null; }, 0);
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = 4;
    const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    const delta = moves[event.key];
    if (!delta || event.target !== event.currentTarget) return;
    event.preventDefault();
    move(delta[0], delta[1]);
  }

  const seen = new Map<string, number>();
  const pins = listings.filter((listing) => !listing.isResolved).flatMap((listing) => {
    const spot = findSpot(listing.location);
    if (!spot) return [];
    // spread out pins that land on the same spot
    const count = seen.get(spot.name) ?? 0;
    seen.set(spot.name, count + 1);
    return [{ listing, x: spot.x + count * 2.4, y: spot.y - (count % 2) * 2.4 }];
  });

  return (
    <figure className="campus-map">
      <figcaption className="campus-map__title">Where stuff went missing</figcaption>
      <div
        className={atEdge ? "campus-map__paper campus-map__paper--edge" : "campus-map__paper"}
        tabIndex={0}
        role="group"
        aria-label="Campus map. Drag or use the arrow keys to look around."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <div className="campus-map__world" ref={world} style={{ transform: `translate(${offset.x}%, ${offset.y}%)` }}>
          <svg className="campus-map__sketch" viewBox="0 0 900 600" aria-hidden="true">
            <defs>
              {/* makes the lines a little wobbly like they were drawn by hand */}
              <filter id="wobble"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="3" /><feDisplacementMap in="SourceGraphic" scale="4" /></filter>
            </defs>
            <g filter="url(#wobble)" fill="none" stroke="#1f1a17" strokeWidth="2">
              <path d="M0 40 H900 M0 152 H900 M0 218 H900 M0 392 H900 M0 520 H900 M60 0 V600 M268 0 V600 M502 0 V600 M628 0 V600 M790 0 V600" stroke="#c9b89a" strokeWidth="14" />
              <rect x="310" y="240" width="165" height="130" fill="#dcebd5" />
              <rect x="440" y="310" width="40" height="36" fill="#e9dcc4" />
              <rect x="450" y="232" width="40" height="30" fill="#e9dcc4" />
              <rect x="270" y="405" width="60" height="45" fill="#e9dcc4" />
              <rect x="200" y="405" width="55" height="45" fill="#e9dcc4" />
              <rect x="535" y="370" width="36" height="60" fill="#e9dcc4" />
              <rect x="595" y="400" width="70" height="40" fill="#e9dcc4" />
              <rect x="550" y="180" width="60" height="40" fill="#e9dcc4" />
              <rect x="510" y="455" width="70" height="35" fill="#e9dcc4" />
              <rect x="390" y="450" width="90" height="42" fill="#dcebd5" />
              <rect x="655" y="130" width="70" height="40" fill="#e9dcc4" />
              <rect x="350" y="110" width="80" height="30" fill="#e9dcc4" />
              <rect x="300" y="55" width="170" height="70" fill="#dcebd5" />
              <rect x="520" y="60" width="70" height="60" fill="#e9dcc4" />
              <rect x="80" y="170" width="70" height="40" fill="#e9dcc4" />
              <rect x="80" y="250" width="90" height="60" fill="#e9dcc4" />
              <rect x="90" y="420" width="80" height="80" fill="#dcebd5" />
              <rect x="660" y="240" width="90" height="70" fill="#e9dcc4" />
              <rect x="810" y="170" width="70" height="90" fill="#e9dcc4" />
              <rect x="680" y="430" width="80" height="70" fill="#e9dcc4" />
              <rect x="300" y="540" width="180" height="50" fill="#dcebd5" />
              <rect x="640" y="540" width="120" height="45" fill="#e9dcc4" />
              <rect x="810" y="420" width="70" height="80" fill="#dcebd5" />
              <rect x="80" y="60" width="150" height="70" fill="#e9dcc4" />
            </g>
            <g className="campus-map__labels">
              <text x="392" y="305" textAnchor="middle">Main Green</text>
              <text x="300" y="468" textAnchor="middle">the Rock</text>
              <text x="552" y="445" textAnchor="middle">SciLi</text>
              <text x="630" y="455" textAnchor="middle">B&amp;H</text>
              <text x="580" y="198" textAnchor="middle">CIT</text>
              <text x="545" y="484" textAnchor="middle">Ratty</text>
              <text x="690" y="155" textAnchor="middle">Nelson</text>
              <text x="385" y="95" textAnchor="middle">Pembroke</text>
              <text x="130" y="465" textAnchor="middle">Prospect Park</text>
              <text x="705" y="275" textAnchor="middle">Thayer shops</text>
              <text x="390" y="570" textAnchor="middle">Erickson fields</text>
              <text x="512" y="30" className="campus-map__street">Thayer St</text>
              <text x="70" y="30" className="campus-map__street">Benefit St</text>
              <text x="636" y="30" className="campus-map__street">Brook St</text>
              <text x="798" y="30" className="campus-map__street">Hope St</text>
              <text x="8" y="146" className="campus-map__street">Angell St</text>
              <text x="8" y="212" className="campus-map__street">Waterman St</text>
              <text x="8" y="386" className="campus-map__street">George St</text>
              <text x="8" y="514" className="campus-map__street">Power St</text>
            </g>
          </svg>
          {pins.map(({ listing, x, y }) => (
            <button
              key={listing.id}
              type="button"
              className={`map-pin map-pin--${listing.status}`}
              style={{ left: `${x}%`, top: `${y}%` }}
              aria-label={`${listing.title}, ${listing.status} at ${listing.location}. View details`}
              onClick={() => { if (!drag.current?.moved) onDetails?.(listing.id); }}
            >
              <span className="map-pin__info" aria-hidden="true">
                <strong>{listing.title}</strong>
                {listing.status === "lost" ? "Reported lost" : "Found"} · {timeAgo(listing.createdAt)}
              </span>
            </button>
          ))}
        </div>
      </div>
      <p className="campus-map__key"><span className="map-key map-key--lost" /> lost <span className="map-key map-key--found" /> found · drag to look around</p>
    </figure>
  );
}
