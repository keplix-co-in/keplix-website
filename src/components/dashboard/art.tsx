// Pictures for the Dashboard, drawn here so the page needs no image files. All are decoration: hidden from screen readers.
import type { ReactNode } from "react";

const S = ({ children, className = "size-7", fill }: { children: ReactNode; className?: string; fill?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className} fill={fill ? "currentColor" : "none"} stroke={fill ? "none" : "currentColor"} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
type P = { className?: string };

/** A car seen from the front. */
export const CarIcon = ({ className }: P) => (
  <S className={className} fill><path fillRule="evenodd" d="M6.6 4.5h10.8c.9 0 1.6.5 1.9 1.3l1.5 4.1c.8.4 1.2 1.1 1.2 2v5.6c0 .6-.4 1-1 1h-.5v1c0 .8-.6 1.4-1.4 1.4s-1.4-.6-1.4-1.4v-1H6.3v1c0 .8-.6 1.4-1.4 1.4s-1.4-.6-1.4-1.4v-1H3c-.6 0-1-.4-1-1v-5.6c0-.9.5-1.6 1.2-2l1.5-4.1c.3-.8 1-1.3 1.9-1.3Zm.3 2L5.6 9.6h12.8l-1.3-3.1H6.9ZM6 15.6a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm12 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" /></S>
);
export const HourglassIcon = ({ className }: P) => <S className={className}><path d="M6 3h12M6 21h12M7.5 3v3.5c0 2.2 4.5 3.6 4.5 5.5s-4.5 3.3-4.5 5.5V21M16.5 3v3.5c0 2.2-4.5 3.6-4.5 5.5s4.5 3.3 4.5 5.5V21" /></S>;
export const TickIcon = ({ className }: P) => <S className={className} fill><path fillRule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.9 7.9-5.7 5.7a1 1 0 0 1-1.4 0l-2.7-2.7a1 1 0 1 1 1.4-1.4l2 2 5-5a1 1 0 0 1 1.4 1.4Z" /></S>;
export const RupeeIcon = ({ className }: P) => <S className={className}><path d="M7 4h10M7 8.5h10M7 4h3.5a4.5 4.5 0 0 1 0 9H7l7.5 7" /></S>;
export const BarsIcon = ({ className }: P) => <S className={className} fill><rect x="3" y="12" width="4.4" height="9" rx="1.2" /><rect x="9.8" y="7" width="4.4" height="14" rx="1.2" /><rect x="16.6" y="3" width="4.4" height="18" rx="1.2" /></S>;
export const ClockIcon = ({ className }: P) => <S className={className}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></S>;
export const SpannerIcon = ({ className }: P) => <S className={className}><path d="M14.7 6.3a4.2 4.2 0 0 0-5.6 5.3L3.5 17.2a2.1 2.1 0 0 0 3 3l5.6-5.6a4.2 4.2 0 0 0 5.3-5.6l-2.7 2.7-2.3-.4-.4-2.3 2.7-2.7Z" /></S>;
export const BoxIcon = ({ className }: P) => <S className={className}><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3ZM4 7.5l8 4.5 8-4.5M12 12v9" /></S>;
export const UpiIcon = ({ className }: P) => <S className={className} fill><path d="m9.5 3 7 9-7 9V3Z" opacity=".55" /><path d="m13 3 7 9-7 9 2.5-9L13 3Z" /></S>;
export const CashIcon = ({ className }: P) => <S className={className}><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="12" cy="12" r="2.6" /><path d="M6 12h.01M18 12h.01" /></S>;
export const MinusIcon = ({ className }: P) => <S className={className}><circle cx="12" cy="12" r="9" /><path d="M8 12h8" /></S>;
export const WalletIcon = ({ className }: P) => <S className={className}><path d="M4 7.5V18a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H5.5A1.5 1.5 0 0 1 4 6.5 2.5 2.5 0 0 1 6.5 4H17v4M16 14h.01" /></S>;
export const BillIcon = ({ className }: P) => <S className={className}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3ZM9 8h6M9 12h6" /></S>;
export const NextIcon = ({ className }: P) => <S className={className}><path d="m9 5 7 7-7 7" /></S>;
export const ArrowIcon = ({ className, down }: P & { down?: boolean }) => <S className={className}><path d={down ? "M12 5v14M6 13l6 6 6-6" : "M12 19V5M6 11l6-6 6 6"} /></S>;

