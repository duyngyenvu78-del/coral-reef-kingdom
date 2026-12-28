/** Bàn tay hướng dẫn: không chữ, không lớp tối, không chặn thao tác. */
export interface Point {
  x: number;
  y: number;
}

const Hand = () => (
  <svg viewBox="0 0 64 72" width="62" height="70" aria-hidden="true">
    <defs>
      <linearGradient id="handFill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset=".6" stopColor="#ffe7cf" />
        <stop offset="1" stopColor="#e8a87c" />
      </linearGradient>
    </defs>
    <path
      d="M17 4c4 0 7 3 7 7v17c2-3 8-3 9 1 3-3 9-2 10 2 3-3 10-1 10 5v12c0 13-9 21-20 21-9 0-14-4-18-11L5 44c-2-4 3-9 7-6l5 5V11c0-4-1-7 0-7z"
      fill="url(#handFill)"
      stroke="#fff"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path d="M14 66h28" stroke="#1fc2b7" strokeWidth="7" strokeLinecap="round" />
  </svg>
);

/** Đầu ngón trỏ đặt đúng vào `at` (hoặc trượt từ `at` sang `to`). */
export function FtueHand({ at, to }: { at: Point; to?: Point }) {
  const vars = { '--x0': `${at.x}px`, '--y0': `${at.y}px`, '--x1': `${(to ?? at).x}px`, '--y1': `${(to ?? at).y}px` } as React.CSSProperties;
  return (
    <div className="ftue" style={vars} aria-hidden="true">
      {to && (
        <svg className="ftue-path">
          <line x1={at.x} y1={at.y} x2={to.x} y2={to.y} />
        </svg>
      )}
      <i className="ftue-ring" />
      {to && <i className="ftue-ring end" />}
      <span className={`ftue-hand ${to ? 'slide' : 'tap'}`}>
        <Hand />
      </span>
    </div>
  );
}
