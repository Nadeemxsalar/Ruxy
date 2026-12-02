import React from 'react';

const Svg = ({ size = 18, className = '', children, viewBox = '0 0 24 24' }) => (
  <svg
    width={size}
    height={size}
    viewBox={viewBox}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {children}
  </svg>
);

export function Icon({ name, size = 18, className = '' }) {
  switch (name) {
    case 'rupee':
      return (
        <Svg size={size} className={className}>
          <path d="M6 4h12" />
          <path d="M6 9h12" />
          <path d="M9 4c3.5 0 5.5 1.8 5.5 4.8S12.5 13.5 8 13.5h-2l8.5 7.5" />
        </Svg>
      );
    case 'bolt':
      return (
        <Svg size={size} className={className}>
          <path d="M13 2 4 14h7l-1 8 10-12h-7l0-8z" />
        </Svg>
      );
    case 'map':
      return (
        <Svg size={size} className={className}>
          <path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20V6.5z" />
          <path d="M9 4v13.5" />
          <path d="M15 6.5V20" />
        </Svg>
      );
    case 'arrive':
      return (
        <Svg size={size} className={className}>
          <path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21z" />
          <circle cx="12" cy="9.5" r="2.5" />
        </Svg>
      );
    case 'gps':
      return (
        <Svg size={size} className={className}>
          <polygon points="3 11 21 3 13 21 11 13 3 11" />
        </Svg>
      );
    case 'compass':
      return (
        <Svg size={size} className={className}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" />
        </Svg>
      );
    case 'home':
      return (
        <Svg size={size} className={className}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5.5 9.5V20h13V9.5" />
          <path d="M10 20v-5.5h4V20" />
        </Svg>
      );
    case 'briefcase':
      return (
        <Svg size={size} className={className}>
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M8.5 7V5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 5v2" />
          <path d="M3 12.5h18" />
          <path d="M10.5 12.5v2h3v-2" />
        </Svg>
      );
    case 'manager':
      return (
        <Svg size={size} className={className}>
          <circle cx="9.5" cy="7.5" r="3.5" />
          <path d="M3 20c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5" />
          <path d="M16.5 11.5 18.5 13.5 22 9.5" />
        </Svg>
      );
    case 'trophy':
      return (
        <Svg size={size} className={className}>
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" />
          <path d="M7 6H4v2a3 3 0 0 0 3 3" />
          <path d="M17 6h3v2a3 3 0 0 1-3 3" />
          <path d="M12 14v5" />
          <path d="M8.5 20h7" />
        </Svg>
      );
    case 'upgrade':
      return (
        <Svg size={size} className={className}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 16V8" />
          <path d="m8.5 11.5 3.5-3.5 3.5 3.5" />
        </Svg>
      );
    case 'volumeOn':
      return (
        <Svg size={size} className={className}>
          <polygon points="4 9 9 9 14 5 14 19 9 15 4 15 4 9" />
          <path d="M17.5 8.5a5 5 0 0 1 0 7" />
          <path d="M20 6a8.5 8.5 0 0 1 0 12" />
        </Svg>
      );
    case 'volumeOff':
      return (
        <Svg size={size} className={className}>
          <polygon points="4 9 9 9 14 5 14 19 9 15 4 15 4 9" />
          <path d="m17 9 5 6" />
          <path d="m22 9-5 6" />
        </Svg>
      );
    case 'sun':
      return (
        <Svg size={size} className={className}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2.5M12 19v2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2.5 12H5M19 12h2.5M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
        </Svg>
      );
    case 'moon':
      return (
        <Svg size={size} className={className}>
          <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z" />
        </Svg>
      );
    case 'settings':
      return (
        <Svg size={size} className={className}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.4 1z" />
        </Svg>
      );
    case 'reset':
      return (
        <Svg size={size} className={className}>
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </Svg>
      );
    case 'sprint':
      return (
        <Svg size={size} className={className}>
          <circle cx="15" cy="4.5" r="2" />
          <path d="m7 12 3.5-2.5 3.5 1 2.5-2" />
          <path d="m11.5 10.5-2 5.5 4.5 2.5" />
          <path d="m9.5 16-4 3.5" />
          <path d="m14 14.5 4.5 1.5" />
        </Svg>
      );
    case 'jump':
      return (
        <Svg size={size} className={className}>
          <path d="M12 19V5" />
          <path d="m6.5 10.5 5.5-5.5 5.5 5.5" />
          <path d="M5 20.5h14" />
        </Svg>
      );
    case 'close':
      return (
        <Svg size={size} className={className}>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </Svg>
      );
    case 'check':
      return (
        <Svg size={size} className={className}>
          <path d="M5 12.5 9.5 17 19 7.5" />
        </Svg>
      );
    case 'lock':
      return (
        <Svg size={size} className={className}>
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
        </Svg>
      );
    case 'target':
      return (
        <Svg size={size} className={className}>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="12" cy="12" r="1" fill="currentColor" />
        </Svg>
      );
    case 'camera':
      return (
        <Svg size={size} className={className}>
          <path d="M4 8h3l1.5-2h7L17 8h3a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18V9.5A1.5 1.5 0 0 1 4 8z" />
          <circle cx="12" cy="13.5" r="3" />
        </Svg>
      );
    default:
      return (
        <Svg size={size} className={className}>
          <circle cx="12" cy="12" r="8" />
        </Svg>
      );
  }
}

export function BizIcon({ id, size = 18, className = '' }) {
  switch (id) {
    case 'chai':
      return (
        <Svg size={size} className={className}>
          <path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z" />
          <path d="M16 10h2a2.5 2.5 0 0 1 0 5h-2" />
          <path d="M7.5 5.5c0-1 .8-1.5.8-2.5M11.5 5.5c0-1 .8-1.5.8-2.5" />
        </Svg>
      );
    case 'samosa':
      return (
        <Svg size={size} className={className}>
          <path d="M12 4 20 18.5H4L12 4z" />
          <path d="M8.5 14.5h7" />
        </Svg>
      );
    case 'kirana':
      return (
        <Svg size={size} className={className}>
          <path d="M3.5 9.5 5 4.5h14l1.5 5" />
          <path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" />
          <path d="M5.5 11.5V20h13v-8.5" />
          <path d="M10 20v-5h4v5" />
        </Svg>
      );
    case 'auto':
      return (
        <Svg size={size} className={className}>
          <path d="M4 15V9.5L7.5 6H16l3.5 4.5V15H4z" />
          <path d="M11 6v5h8" />
          <circle cx="7.5" cy="17.5" r="2" />
          <circle cx="16.5" cy="17.5" r="2" />
        </Svg>
      );
    case 'taxi':
      return (
        <Svg size={size} className={className}>
          <path d="M9 5h6v2H9z" />
          <path d="M4 15v-3.5L6.5 7h11l2.5 4.5V15H4z" />
          <path d="M6.5 11.5h11" />
          <circle cx="7.5" cy="17.5" r="2" />
          <circle cx="16.5" cy="17.5" r="2" />
        </Svg>
      );
    case 'restaurant':
      return (
        <Svg size={size} className={className}>
          <path d="M4 16h16" />
          <path d="M5 16a7 7 0 0 1 14 0" />
          <path d="M12 7v2" />
          <path d="M3 19.5h18" />
        </Svg>
      );
    case 'factory':
      return (
        <Svg size={size} className={className}>
          <path d="M3 20V9l5 3V9l5 3V4h4v16H3z" />
          <path d="M17 10h4v10h-4" />
          <path d="M7 16h2M11 16h2" />
        </Svg>
      );
    case 'mall':
      return (
        <Svg size={size} className={className}>
          <rect x="3.5" y="6" width="17" height="14" rx="1.5" />
          <path d="M3.5 11h17" />
          <path d="M9.5 20v-5h5v5" />
          <path d="M8 6V3.5h8V6" />
        </Svg>
      );
    case 'it':
      return (
        <Svg size={size} className={className}>
          <path d="M5 20V4h9v16" />
          <path d="M14 9h5v11" />
          <path d="M8 7.5h3M8 11h3M8 14.5h3M16.5 12.5h.5M16.5 16h.5" />
          <path d="M3 20h18" />
        </Svg>
      );
    case 'airline':
      return (
        <Svg size={size} className={className}>
          <path d="M3 13.5 21 6l-5 13-3.5-4.5-4 1.5 1-3.5L3 13.5z" />
        </Svg>
      );
    default:
      return <Icon name="arrive" size={size} className={className} />;
  }
}

export function StageIcon({ id, size = 18, className = '' }) {
  switch (id) {
    case 'beghar':
      return (
        <Svg size={size} className={className}>
          <circle cx="12" cy="7.5" r="3" />
          <path d="M6 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
        </Svg>
      );
    case 'mazdoor':
      return (
        <Svg size={size} className={className}>
          <path d="M4 13a8 8 0 0 1 16 0" />
          <path d="M3 13h18" />
          <path d="M12 5v4" />
          <path d="M7.5 16.5c1.2 1.8 2.8 2.5 4.5 2.5s3.3-.7 4.5-2.5" />
        </Svg>
      );
    case 'thelewala':
      return <BizIcon id="chai" size={size} className={className} />;
    case 'dukaandar':
      return <BizIcon id="kirana" size={size} className={className} />;
    case 'vyapari':
      return <Icon name="briefcase" size={size} className={className} />;
    case 'seth':
      return (
        <Svg size={size} className={className}>
          <path d="M12 3 4 9.5 12 21l8-11.5L12 3z" />
          <path d="M4 9.5h16" />
        </Svg>
      );
    case 'arabpati':
      return <Icon name="trophy" size={size} className={className} />;
    case 'tycoon':
      return (
        <Svg size={size} className={className}>
          <path d="M3.5 17.5 5.5 7l4.5 4.5L12 5l2 6.5L18.5 7l2 10.5H3.5z" />
          <path d="M5 20.5h14" />
        </Svg>
      );
    default:
      return <Icon name="trophy" size={size} className={className} />;
  }
}

export function UpgradeIcon({ id, size = 18, className = '' }) {
  switch (id) {
    case 'speed':
      return <Icon name="sprint" size={size} className={className} />;
    case 'magnet':
      return (
        <Svg size={size} className={className}>
          <path d="M6 5v7a6 6 0 0 0 12 0V5" />
          <path d="M4 5h4v3H4zM16 5h4v3h-4z" />
        </Svg>
      );
    case 'profit':
      return (
        <Svg size={size} className={className}>
          <path d="M4 18 10 12l4 3 6-8" />
          <path d="M15 7h5v5" />
        </Svg>
      );
    case 'stamina':
      return <Icon name="bolt" size={size} className={className} />;
    default:
      return <Icon name="upgrade" size={size} className={className} />;
  }
}