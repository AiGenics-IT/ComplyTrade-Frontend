const ComplyTradeLogo = ({
  borderOpacity = 0,
  primaryColor = "rgb(var(--primary-color))",
  polygonFill = "rgb(var(--primary-color))",
  polygonOpacity = 0.08,
  tertiaryColor = "rgb(var(--tertiary-color))",
  tertiaryTextColor = "rgb(var(--tertiary-text-color))",
  checkBg = "rgb(var(--tertiary-color))",
  checkStroke = "#fff",
  width = 320,
  height = 82,
}) => {
  return (
    <svg width={width} height={height} viewBox="-10 -5 320 82">
      <rect x="-8" y="-3" width="316" height="78" rx="14" fill="none" stroke={tertiaryColor} strokeWidth="1.4" opacity={borderOpacity} />
      <g transform="translate(4,2)">
        <polygon points="32,2 58,14 58,42 32,56 6,42 6,14" fill={polygonFill} opacity={polygonOpacity} stroke={primaryColor} strokeWidth="2" strokeLinejoin="round" />
        <polygon points="32,10 50,19 50,37 32,47 14,37 14,19" fill="none" stroke={tertiaryColor} strokeWidth="1" strokeLinejoin="round" opacity="0.25" />
        <text x="19" y="37" fontFamily="'Trebuchet MS','Segoe UI',sans-serif" fontSize="20" fontWeight="800" fill={primaryColor} letterSpacing="-1">CT</text>
        <line x1="44" y1="18" x2="54" y2="8" stroke={primaryColor} strokeWidth="2" strokeLinecap="round" />
        <polyline points="50,7.5 54.5,7.5 54.5,12" fill="none" stroke={primaryColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="54" cy="48" r="6" fill={checkBg} />
        <polyline points="50.5,48 53,50.5 57.5,46" fill="none" stroke={checkStroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <line x1="76" y1="14" x2="76" y2="58" stroke={tertiaryColor} strokeWidth="1" opacity="0.15" />
      <text x="90" y="38" fontFamily="'Trebuchet MS','Segoe UI',sans-serif" fontSize="22" fontWeight="700" letterSpacing="1.5" fill={tertiaryTextColor}>COMPLY</text>
      <text x="200" y="38" fontFamily="'Trebuchet MS','Segoe UI',sans-serif" fontSize="22" fontWeight="700" letterSpacing="1.5" fill={primaryColor}>TRADE</text>
      <text x="90" y="54" fontFamily="'Trebuchet MS','Segoe UI',sans-serif" fontSize="7.5" fontWeight="600" letterSpacing="5" fill={tertiaryColor} opacity="0.55">AI GENICS</text>
    </svg>
  );
};

export default ComplyTradeLogo;