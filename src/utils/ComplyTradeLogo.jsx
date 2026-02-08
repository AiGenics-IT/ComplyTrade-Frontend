import React from "react";
import PropTypes from "prop-types";

const ComplyTradeLogo = ({
  width = 280,
  height = 76,
  primaryColor = "#009591",
  tertiaryColor = "#007C7B",
  secondaryColor = "#A6DAD8",
  textColor = "#FFFFFF",
  className = "",
  style = {},
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 280 76"
      width={width}
      height={height}
      className={className}
      style={style}
    >
      <defs>
        {/* primary bg gradient: slight depth using primary & tertiary */}
        <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={primaryColor} />
          <stop offset="100%" stopColor={tertiaryColor} />
        </linearGradient>

        {/* accent gradient: tertiary → secondary */}
        <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={tertiaryColor} />
          <stop offset="50%" stopColor={secondaryColor} />
          <stop offset="100%" stopColor={textColor} />
        </linearGradient>

        {/* lighter accent for highlights */}
        <linearGradient id="lightAccent" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={secondaryColor} />
          <stop offset="100%" stopColor={textColor} />
        </linearGradient>

        <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="1.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id="nodeGlow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="1" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <clipPath id="clip0">
          <rect width="280" height="76" rx="18" ry="18" />
        </clipPath>
      </defs>

      {/* ── BACKGROUND ── */}
      <rect width="280" height="76" rx="18" ry="18" fill="url(#bgGrad)" />

      {/* subtle grid */}
      <g opacity="0.08" clipPath="url(#clip0)">
        <line x1="38" y1="0" x2="38" y2="76" stroke={textColor} strokeWidth="0.5" />
        <line x1="76" y1="0" x2="76" y2="76" stroke={textColor} strokeWidth="0.5" />
        <line x1="114" y1="0" x2="114" y2="76" stroke={textColor} strokeWidth="0.5" />
        <line x1="152" y1="0" x2="152" y2="76" stroke={textColor} strokeWidth="0.5" />
        <line x1="190" y1="0" x2="190" y2="76" stroke={textColor} strokeWidth="0.5" />
        <line x1="228" y1="0" x2="228" y2="76" stroke={textColor} strokeWidth="0.5" />
        <line x1="0" y1="38" x2="280" y2="38" stroke={textColor} strokeWidth="0.5" />
      </g>

      {/* ── SHIELD OUTLINE ── */}
      <path
        d="M38 10 L62 19 L62 42 C62 56 52 64 38 70 C24 64 14 56 14 42 L14 19 Z"
        fill="none"
        stroke={secondaryColor}
        strokeWidth="1.6"
        strokeLinejoin="round"
        opacity="0.5"
      />

      {/* ── CHART ── */}
      <g filter="url(#glow)">
        <polyline
          points="19,52 25,47 31,49 37,40 43,43 50,33 55,36"
          fill="none"
          stroke="url(#lightAccent)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* area fill */}
        <polygon
          points="19,52 25,47 31,49 37,40 43,43 50,33 55,36 55,54 19,54"
          fill={textColor}
          opacity="0.1"
        />
      </g>

      {/* ── NODES ── */}
      {/* ring nodes */}
      <circle
        cx="19"
        cy="52"
        r="2.8"
        fill={tertiaryColor}
        stroke={secondaryColor}
        strokeWidth="1.5"
        filter="url(#nodeGlow)"
      />
      <circle
        cx="31"
        cy="49"
        r="2.2"
        fill={tertiaryColor}
        stroke={secondaryColor}
        strokeWidth="1.3"
        filter="url(#nodeGlow)"
      />
      <circle
        cx="43"
        cy="43"
        r="2.2"
        fill={tertiaryColor}
        stroke={secondaryColor}
        strokeWidth="1.3"
        filter="url(#nodeGlow)"
      />
      <circle
        cx="55"
        cy="36"
        r="2.5"
        fill={tertiaryColor}
        stroke={secondaryColor}
        strokeWidth="1.3"
        filter="url(#nodeGlow)"
      />
      {/* highlight nodes (peaks) */}
      <circle cx="37" cy="40" r="3" fill={textColor} filter="url(#nodeGlow)" />
      <circle cx="50" cy="33" r="3.6" fill={textColor} filter="url(#nodeGlow)" />

      {/* ── SATELLITE NODES ── */}
      <circle cx="16" cy="28" r="1.4" fill={secondaryColor} opacity="0.5" />
      <line
        x1="16"
        y1="28"
        x2="22"
        y2="36"
        stroke={secondaryColor}
        strokeWidth="0.5"
        opacity="0.35"
      />

      <circle cx="60" cy="24" r="1.5" fill={secondaryColor} opacity="0.5" />
      <line
        x1="60"
        y1="24"
        x2="55"
        y2="30"
        stroke={secondaryColor}
        strokeWidth="0.5"
        opacity="0.35"
      />

      {/* ── CHECKMARK BADGE ── */}
      <circle
        cx="58"
        cy="16"
        r="7.5"
        fill={tertiaryColor}
        stroke={secondaryColor}
        strokeWidth="1.4"
      />
      <polyline
        points="54,16 56.5,18.8 62,13"
        fill="none"
        stroke={textColor}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* ── DIVIDER ── */}
      <line
        x1="82"
        y1="18"
        x2="82"
        y2="58"
        stroke={secondaryColor}
        strokeWidth="0.8"
        opacity="0.35"
      />

      {/* ── TEXT ── */}
      {/* COMPLY TRADE */}
      <text
        x="96"
        y="42"
        fontFamily="'Trebuchet MS', 'Segoe UI', sans-serif"
        fontSize="20"
        fontWeight="700"
        letterSpacing="2"
        fill={textColor}
      >
        COMPLY TRADE
      </text>
      {/* AI GENICS */}
      <text
        x="97"
        y="56"
        fontFamily="'Trebuchet MS', 'Segoe UI', sans-serif"
        fontSize="8.5"
        fontWeight="400"
        letterSpacing="4"
        fill={textColor}
      >
        AI GENICS
      </text>
    </svg>
  );
};

ComplyTradeLogo.propTypes = {
  width: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  height: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  primaryColor: PropTypes.string,
  tertiaryColor: PropTypes.string,
  secondaryColor: PropTypes.string,
  textColor: PropTypes.string,
  className: PropTypes.string,
  style: PropTypes.object,
};

export default ComplyTradeLogo;