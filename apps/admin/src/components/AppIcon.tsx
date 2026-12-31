import type { SVGProps } from 'react';

type IconName = 'dashboard' | 'campaign' | 'active' | 'star' | 'menu' | 'close' | 'plus' | 'chart' | 'arrow' | 'eye' | 'users' | 'inbox' | 'user' | 'lock';

export function AppIcon({ name, filled = false, ...props }: SVGProps<SVGSVGElement> & { name: IconName; filled?: boolean }) {
  const paths: Record<IconName, React.ReactNode> = {
    dashboard: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
    campaign: <><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M8 3.5v3M16 3.5v3M3.5 9.5h17M8 13.5h3M8 16.5h6" /></>,
    active: <><circle cx="12" cy="12" r="8.5" /><path d="m10 8.5 5 3.5-5 3.5z" /></>,
    star: <path d="m12 3 2.75 5.57 6.15.89-4.45 4.34 1.05 6.13L12 17.04l-5.5 2.89 1.05-6.13L3.1 9.46l6.15-.89L12 3Z" fill={filled ? 'currentColor' : 'none'} />,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    plus: <path d="M12 5v14M5 12h14" />,
    eye: <><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
    user: <><circle cx="12" cy="8" r="3.2" /><path d="M5.5 20v-1a6.5 6.5 0 0 1 13 0v1" /></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3" /></>,
    users: <><circle cx="9" cy="8" r="3" /><path d="M3.5 19v-1a5.5 5.5 0 0 1 11 0v1M16 5.3a3 3 0 0 1 0 5.4M17 13a4.5 4.5 0 0 1 3.5 4.4V19" /></>,
    inbox: <><rect x="3.5" y="4" width="17" height="16" rx="2" /><path d="M3.5 14h4.7l1.4 2h4.8l1.4-2h4.7M12 7v5m-2-2 2 2 2-2" /></>,
    chart: <><path d="M4 4v16h16" /><path d="m7.5 15 4-4 3 2.5 4-5" /></>,
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
  };
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}
