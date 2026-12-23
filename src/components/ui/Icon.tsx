import type { SVGProps } from "react";

type IconName =
  | "sparkles"
  | "mail"
  | "lock"
  | "arrow"
  | "user"
  | "plus"
  | "studio"
  | "projects"
  | "library"
  | "settings"
  | "display"
  | "motion"
  | "pencil"
  | "sun"
  | "moon"
  | "image"
  | "upload"
  | "link"
  | "download"
  | "chat"
  | "grid"
  | "trash"
  | "logout"
  | "menu"
  | "back"
  | "check"
  | "eye"
  | "eyeOff"
  | "fullscreen";

const paths: Record<IconName, React.ReactNode> = {
  sparkles: (
    <>
      <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z" />
      <path d="M5 14l.8 2.2L8 17l-2.2.8L5 20l-.8-2.2L2 17l2.2-.8L5 14Z" />
      <path d="M19 13l.7 1.8 1.8.7-1.8.7L19 18l-.7-1.8-1.8-.7 1.8-.7L19 13Z" />
    </>
  ),
  arrow: <path d="M3 12h18m-8-8 8 8-8 8" />,
  mail: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="m3 6 9 7 9-7" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="7" r="4" />
      <path d="M3 21a9 7 0 0 1 18 0Z" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  studio: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M3 9h18M9 21V9" />
    </>
  ),
  projects: (
    <>
      <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5v-9Z" />
      <path d="M3 10h18" />
    </>
  ),
  library: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M8 4v16M16 4v16" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M10.4 2 H13.6 L14.1 4.3 Q15.2 4.6 16.1 5.1 L18.1 3.8 L20.2 5.9 L18.9 7.9 Q19.4 8.8 19.7 9.9 L22 10.4 V13.6 L19.7 14.1 Q19.4 15.2 18.9 16.1 L20.2 18.1 L18.1 20.2 L16.1 18.9 Q15.2 19.4 14.1 19.7 L13.6 22 H10.4 L9.9 19.7 Q8.8 19.4 7.9 18.9 L5.9 20.2 L3.8 18.1 L5.1 16.1 Q4.6 15.2 4.3 14.1 L2 13.6 V10.4 L4.3 9.9 Q4.6 8.8 5.1 7.9 L3.8 5.9 L5.9 3.8 L7.9 5.1 Q8.8 4.6 9.9 4.3 Z" />
    </>
  ),
  display: (
    <>
      <rect x="2.5" y="4" width="19" height="13" rx="2" />
      <path d="M12 17v3m-4 0h8" />
    </>
  ),
  motion: (
    <>
      <path d="M3 18a10 10 0 1 1 18 0H3ZM12 6v2M5 10l1.5 1.5M12 15l5-5" />
      <circle cx="12" cy="15" r="1" />
    </>
  ),
  pencil: (
    <path d="M15 5l4 4M4 20l4.4-1L20 7.4a2.8 2.8 0 0 0-4-4L4.5 15 4 20Z" />
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  moon: <path d="M20 15.5A8.5 8.5 0 0 1 8.5 4a8.5 8.5 0 1 0 11.5 11.5Z" />,
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <circle cx="9" cy="10" r="2" />
      <path d="m21 15-5-5L5 20" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V4M7 9l5-5 5 5" />
      <path d="M5 15v4h14v-4" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1" />
      <path d="M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20l1.1-1.1" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12M7 10l5 5 5-5" />
      <path d="M5 21h14" />
    </>
  ),
  chat: (
    <>
      <path d="M21 15a4 4 0 0 1-4 4H8l-5 3v-7a4 4 0 0 1-1-2.7V7a4 4 0 0 1 4-4h11a4 4 0 0 1 4 4v8Z" />
      <path d="M7 11h10M7 8h6" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15" />
      <path d="M10 10v7M14 10v7" />
    </>
  ),
  logout: (
    <>
      <path d="M10 17l5-5-5-5M15 12H3" />
      <path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  back: <path d="m15 18-6-6 6-6" />,
  check: <path d="m5 12 4 4L19 6" />,
  eye: (
    <>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M3 3l18 18" />
      <path d="M10.6 6.2A11 11 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-2.1 2.8M6.2 6.2C3.8 8 2.5 12 2.5 12s3.5 6 9.5 6a10 10 0 0 0 3.2-.5" />
    </>
  ),
  fullscreen: (
    <>
      <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />
      <path d="M3 8l5-5M21 8l-5-5M3 16l5 5M21 16l-5 5" />
    </>
  ),
};

export default function Icon({
  name,
  size = 20,
  ...props
}: SVGProps<SVGSVGElement> & {
  name: IconName;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
