import type { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            {...props}
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <path
                d="M16 3C16 3 6 13.2 6 19.5a10 10 0 0 0 20 0C26 13.2 16 3 16 3Z"
                fill="currentColor"
            />
            <path
                d="M9.5 20.5c2.2-1.9 4.3-1.9 6.5 0s4.3 1.9 6.5 0"
                stroke="var(--background, white)"
                strokeWidth="2"
                strokeLinecap="round"
            />
        </svg>
    );
}
