import { useId } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Globe02Icon } from '@hugeicons/core-free-icons';
import { getBankMeta, type SocialPlatform } from '@/lib/ethiopia';

export function BankLogo({
  provider,
  size = 24,
}: {
  provider: string;
  size?: number;
}) {
  const bank = getBankMeta(provider);

  if (bank.logo) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-black/[0.06] bg-white p-1"
        style={{ width: size, height: size }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={bank.logo}
          alt={bank.label}
          width={size - 8}
          height={size - 8}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#F2F2F4] text-[#111111] font-semibold leading-none"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(9, Math.round(size * 0.3)),
      }}
    >
      {bank.short}
    </span>
  );
}

export function SocialBrandIcon({
  platform,
  size = 18,
}: {
  platform: SocialPlatform;
  size?: number;
}) {
  const uid = useId().replace(/:/g, '');

  if (platform === 'facebook') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <g clipPath={`url(#fb_${uid})`}>
          <path
            d="M48 24C48 10.7453 37.2547 0 24 0C10.7453 0 0 10.7453 0 24C0 35.255 7.74912 44.6995 18.2026 47.2934V31.3344H13.2538V24H18.2026V20.8397C18.2026 12.671 21.8995 8.8848 29.9194 8.8848C31.44 8.8848 34.0637 9.18336 35.137 9.48096V16.129C34.5706 16.0694 33.5866 16.0397 32.3645 16.0397C28.4294 16.0397 26.9088 17.5306 26.9088 21.4061V24H34.7482L33.4013 31.3344H26.9088V47.8243C38.7926 46.3891 48.001 36.2707 48.001 24H48Z"
            fill="#0866FF"
          />
          <path
            d="M33.4003 31.3344L34.7472 24H26.9078V21.4061C26.9078 17.5306 28.4285 16.0397 32.3635 16.0397C33.5856 16.0397 34.5696 16.0694 35.136 16.129V9.48096C34.0627 9.1824 31.439 8.8848 29.9184 8.8848C21.8986 8.8848 18.2016 12.671 18.2016 20.8397V24H13.2528V31.3344H18.2016V47.2934C20.0582 47.7542 22.0003 48 23.999 48C24.983 48 25.9536 47.9395 26.9069 47.8243V31.3344H33.4003Z"
            fill="white"
          />
        </g>
        <defs>
          <clipPath id={`fb_${uid}`}>
            <rect width="48" height="48" fill="white" />
          </clipPath>
        </defs>
      </svg>
    );
  }

  if (platform === 'tiktok') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M34.353 17.327C37.4397 19.5413 41.2211 20.8442 45.3051 20.8442V12.9573C44.5322 12.9574 43.7613 12.8765 43.0051 12.7158V18.9239C38.9214 18.9239 35.1405 17.621 32.053 15.4068V31.5018C32.053 39.5533 25.5492 46.0799 17.5268 46.0799C14.5334 46.0799 11.7512 45.1717 9.44006 43.6141C12.0779 46.3209 15.7565 48 19.8263 48C27.8492 48 34.3534 41.4734 34.3534 33.4216V17.327H34.353V17.327ZM37.1904 9.37002C35.6129 7.64048 34.5772 5.40538 34.353 2.93438V1.91995H32.1735C32.7221 5.06059 34.5934 7.74377 37.1904 9.37002ZM14.5142 37.4356C13.6329 36.2759 13.1566 34.8572 13.1587 33.3985C13.1587 29.7161 16.1336 26.7303 19.8037 26.7303C20.4877 26.7301 21.1675 26.8352 21.8194 27.0428V18.9796C21.0576 18.8748 20.2888 18.8303 19.5203 18.8466V25.1226C18.868 24.9151 18.1878 24.8096 17.5037 24.8103C13.8335 24.8103 10.8589 27.7958 10.8589 31.4787C10.8589 34.0828 12.3458 36.3374 14.5142 37.4356Z"
          fill="#FF004F"
        />
        <path
          d="M32.0529 15.4067C35.1404 17.6209 38.9213 18.9237 43.005 18.9237V12.7156C40.7255 12.2283 38.7075 11.0328 37.1903 9.37002C34.5931 7.74361 32.722 5.06043 32.1733 1.91995H26.4482V33.4213C26.4352 37.0937 23.4655 40.0673 19.8032 40.0673C17.6451 40.0673 15.7279 39.0349 14.5136 37.4356C12.3454 36.3374 10.8585 34.0827 10.8585 31.4789C10.8585 27.7963 13.8331 24.8105 17.5032 24.8105C18.2064 24.8105 18.8842 24.9204 19.5199 25.1228V18.8468C11.6384 19.0102 5.2998 25.473 5.2998 33.4214C5.2998 37.3892 6.87827 40.9861 9.44013 43.6143C11.7513 45.1717 14.5335 46.08 17.5268 46.08C25.5494 46.08 32.0531 39.5531 32.0531 31.5018V15.4067H32.0529Z"
          fill="black"
        />
        <path
          d="M43.0051 12.7156V11.037C40.9495 11.0401 38.9343 10.4624 37.1903 9.36987C38.7342 11.0661 40.7671 12.2357 43.0051 12.7156ZM32.1734 1.91997C32.1211 1.61982 32.0809 1.3177 32.053 1.01443V0H24.148V31.5016C24.1354 35.1735 21.1658 38.1471 17.5033 38.1471C16.428 38.1471 15.4128 37.891 14.5137 37.4358C15.7279 39.0349 17.6452 40.0671 19.8033 40.0671C23.4652 40.0671 26.4354 37.0938 26.4482 33.4214V1.91997H32.1734ZM19.5203 18.8468V17.0598C18.8598 16.9692 18.1938 16.9237 17.5271 16.924C9.50383 16.9239 3 23.4508 3 31.5016C3 36.5491 5.55612 40.9974 9.44034 43.614C6.87848 40.986 5.30002 37.3889 5.30002 33.4213C5.30002 25.473 11.6385 19.0102 19.5203 18.8468Z"
          fill="#00F2EA"
        />
      </svg>
    );
  }

  if (platform === 'instagram') {
    // Official Instagram 2022 gradient emblem (Public domain, Wikimedia Commons)
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <radialGradient
            id={`ig1_${uid}`}
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(13 51) rotate(-90) scale(48)"
          >
            <stop offset="0" stopColor="#FFDD55" />
            <stop offset="0.1" stopColor="#FFDD55" />
            <stop offset="0.5" stopColor="#FF543E" />
            <stop offset="1" stopColor="#C837AB" />
          </radialGradient>
          <radialGradient
            id={`ig2_${uid}`}
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(1 4) rotate(78) scale(24 44)"
          >
            <stop offset="0" stopColor="#3771C8" />
            <stop offset="0.13" stopColor="#3771C8" />
            <stop offset="1" stopColor="#6600FF" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="48" height="48" rx="11" fill={`url(#ig1_${uid})`} />
        <rect width="48" height="48" rx="11" fill={`url(#ig2_${uid})`} />
        <path
          d="M24 10.6C19.6 10.6 19.1 10.62 17.4 10.7C15.7 10.78 14.5 11.05 13.5 11.44C12.45 11.84 11.56 12.39 10.68 13.27C9.8 14.15 9.25 15.04 8.85 16.09C8.46 17.1 8.19 18.29 8.11 19.99C8.03 21.7 8.01 22.24 8.01 26.6V24C8.01 28.36 8.03 28.9 8.11 30.61C8.19 32.31 8.46 33.5 8.85 34.51C9.25 35.56 9.8 36.45 10.68 37.33C11.56 38.21 12.45 38.76 13.5 39.16C14.5 39.55 15.7 39.82 17.4 39.9C19.1 39.98 19.6 40 24 40C28.4 40 28.9 39.98 30.6 39.9C32.3 39.82 33.5 39.55 34.5 39.16C35.55 38.76 36.44 38.21 37.32 37.33C38.2 36.45 38.75 35.56 39.15 34.51C39.54 33.5 39.81 32.31 39.89 30.61C39.97 28.9 39.99 28.36 39.99 24C39.99 19.64 39.97 19.1 39.89 17.39C39.81 15.69 39.54 14.5 39.15 13.49C38.75 12.44 38.2 11.55 37.32 10.67C36.44 9.79 35.55 9.24 34.5 8.84C33.5 8.45 32.3 8.18 30.6 8.1C28.9 8.02 28.4 8 24 8C19.6 8 19.1 8.02 17.4 8.1"
          fill="none"
        />
        <rect
          x="10.5"
          y="10.5"
          width="27"
          height="27"
          rx="7.5"
          stroke="white"
          strokeWidth="3"
        />
        <circle cx="24" cy="24" r="6.5" stroke="white" strokeWidth="3" />
        <circle cx="32" cy="16" r="1.8" fill="white" />
      </svg>
    );
  }

  return (
    <HugeiconsIcon
      icon={Globe02Icon}
      size={size}
      strokeWidth={1.9}
      className="shrink-0 text-[#111111]"
    />
  );
}
