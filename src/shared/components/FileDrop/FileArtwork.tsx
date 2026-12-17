import type {
  JSX
} from "react";

export default function FileArtwork({
  kind
}: { kind: "image" | "pdf" | "scroll" }): JSX.Element {
  return (
    <svg
      width="164"
      height="130"
      viewBox="0 0 164 130"
      fill="none"
      aria-hidden>
      <ellipse
        cx="82"
        cy="116"
        rx="52"
        ry="4"
        fill="currentColor"
        opacity=".1" />

      <circle
        cx="82"
        cy="65"
        r="55"
        fill="currentColor"
        opacity=".075" />

      <g
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity=".6">
        <path d="M25 29v10m-5-5h10m102-16v8m-4-4h8M18 84h5m-2.5-2.5v5" />

        <circle
          cx="142"
          cy="53"
          r="2.5" />
      </g>

      {kind === "image" ? (
        <>
          <g transform="rotate(-11 82 65)">
            <rect
              x="35"
              y="26"
              width="87"
              height="72"
              rx="10"
              fill="var(--accent-soft)" />

            <rect
              x="35"
              y="26"
              width="87"
              height="72"
              rx="10"
              fill="currentColor"
              opacity=".3" />
          </g>

          <g transform="rotate(7 82 65)">
            <rect
              x="39"
              y="30"
              width="88"
              height="74"
              rx="10"
              fill="var(--surface)"
              stroke="currentColor"
              strokeWidth="2"
              strokeOpacity=".55" />

            <rect
              x="47"
              y="38"
              width="72"
              height="54"
              rx="5"
              fill="var(--accent-soft)" />

            <circle
              cx="65"
              cy="55"
              r="8"
              fill="currentColor"
              opacity=".65" />

            <path
              d="M56 92 91 55q4-4 8 0l20 22v10q0 5-5 5Z"
              fill="currentColor"
              opacity=".44" />

            <path
              d="M47 82 62 68q4-4 8 0l27 24H52q-5 0-5-5Z"
              fill="currentColor"
              opacity=".76" />
          </g>
        </>
      ) : (
        <>
          <rect
            x="46"
            y="21"
            width="66"
            height="86"
            rx="9"
            transform="rotate(-10 79 64)"
            fill="currentColor"
            opacity=".3" />

          <g
            transform="rotate(6 82 65)"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round">
            <path
              d="M58 22h42l18 18v59a8 8 0 0 1-8 8H58a8 8 0 0 1-8-8V30a8 8 0 0 1 8-8Z"
              fill="var(--surface)"
              strokeOpacity=".55" />

            <path
              d="M100 22v12q0 6 6 6h12Z"
              fill="var(--accent-soft)"
              strokeOpacity=".55" />

            <path
              d="M65 54h38M65 66h38M65 78h22"
              strokeWidth="5"
              strokeLinecap="round"
              opacity=".4" />
          </g>
        </>
      )}

      <circle
        cx="117"
        cy="95"
        r="18"
        fill="var(--accent)"
        stroke="var(--surface)"
        strokeWidth="3" />

      <path
        d={kind === "scroll" ? "M117 87v16m-7-7 7 7 7-7" : "M117 103V87m-7 7 7-7 7 7"}
        stroke="var(--on-accent)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round" />
    </svg>
  );
}
