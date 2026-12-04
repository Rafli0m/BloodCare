import React, { useId } from 'react';

export function BloodCareLogo({ size = 40, className = '' }) {
    const uid = useId();
    const gradId = `logoGrad-${uid}`;

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
            aria-hidden="true"
        >
            <defs>
                <linearGradient id={gradId} x1="18" y1="10" x2="84" y2="92" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#F43F5E" />
                    <stop offset="55%" stopColor="#DC2626" />
                    <stop offset="100%" stopColor="#991B1B" />
                </linearGradient>
            </defs>
            <path
                d="M50 7C50 7 18 42 18 64C18 81.12 32.33 95 50 95C67.67 95 82 81.12 82 64C82 42 50 7 50 7Z"
                fill={`url(#${gradId})`}
            />
            <path
                d="M50 16C44 26 28 45 27 61C27 64 29 65 31 63C34 50 45 31 51 20C52 18 51 15 50 16Z"
                fill="white"
                opacity="0.28"
            />
            <path
                d="M50 44C48 41.5 44 40 41 40C35.5 40 32 43.5 32 49C32 56 44 64 50 68C56 64 68 56 68 49C68 43.5 64.5 40 59 40C56 40 52 41.5 50 44Z"
                fill="white"
                opacity="0.94"
            />
            <path
                d="M39 52H44.5L47.5 45.5L51.5 56L54.5 49.5L56.5 52H61"
                stroke="#DC2626"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export function HeartbeatPattern({ className = '' }) {
    return (
        <svg
            viewBox="0 0 600 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
            preserveAspectRatio="none"
            aria-hidden="true"
        >
            <path
                d="M0 68H130L152 68L168 38L186 98L206 18L226 84L242 68H380L396 48L410 88L426 28L442 78L456 68H600"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export function KikoMascot({ size = 200, className = '' }) {
    const uid = useId();
    const gradId = `kikoGrad-${uid}`;
    const shadowId = `kikoShadow-${uid}`;

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 200 200"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={`drop-shadow-xl animate-float ${className}`}
            aria-hidden="true"
        >
            <defs>
                <linearGradient id={gradId} x1="40" y1="30" x2="165" y2="175" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FB7185" />
                    <stop offset="55%" stopColor="#EF4444" />
                    <stop offset="100%" stopColor="#B91C1C" />
                </linearGradient>
                <filter id={shadowId} x="0" y="0" width="200" height="200" filterUnits="userSpaceOnUse">
                    <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#7F1D1D" floodOpacity="0.24" />
                </filter>
            </defs>
            <ellipse cx="100" cy="184" rx="54" ry="8" fill="#0F172A" opacity="0.14" />
            <path d="M75 160C75 160 70 178 60 178C55 178 55 172 60 166C65 160 75 160 75 160Z" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="2.5" />
            <path d="M125 160C125 160 130 178 140 178C145 178 145 172 140 166C135 160 125 160 125 160Z" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="2.5" />
            <path
                d="M100 20C100 20 40 85 40 125C40 158.14 66.86 185 100 185C133.14 185 160 158.14 160 125C160 85 100 20 100 20Z"
                fill={`url(#${gradId})`}
                stroke="#991B1B"
                strokeWidth="3.5"
                filter={`url(#${shadowId})`}
            />
            <path d="M43 118C30 114 18 102 14 98C10 94 15 90 20 94C25 98 38 108 43 112" stroke="#991B1B" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M157 118C172 110 184 94 188 88C192 82 197 86 193 92C189 98 172 118 157 122" stroke="#991B1B" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M100 35C90 45 60 75 55 105C54 110 56 112 59 110C64 105 92 50 102 38C104 36 102 34 100 35Z" fill="white" opacity="0.42" />
            <circle cx="75" cy="120" r="12" fill="#1E293B" />
            <circle cx="71" cy="116" r="4.5" fill="white" />
            <circle cx="77" cy="122" r="1.5" fill="white" />
            <circle cx="125" cy="120" r="12" fill="#1E293B" />
            <circle cx="121" cy="116" r="4.5" fill="white" />
            <circle cx="127" cy="122" r="1.5" fill="white" />
            <ellipse cx="61" cy="129" rx="8" ry="4" fill="#FECDD3" opacity="0.85" />
            <ellipse cx="139" cy="129" rx="8" ry="4" fill="#FECDD3" opacity="0.85" />
            <g transform="translate(48, 130) rotate(-15)">
                <rect x="0" y="0" width="16" height="7" rx="2" fill="#FDE68A" stroke="#D97706" strokeWidth="1" />
                <rect x="5" y="0" width="6" height="7" fill="#F59E0B" />
                <circle cx="8" cy="3.5" r="0.8" fill="#92400E" />
            </g>
            <path d="M90 134C90 134 94 148 100 148C106 148 110 134 110 134" fill="#7F1D1D" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M96 143C96 143 98 147 100 147C102 147 104 143 104 143C104 143 100 144 96 143Z" fill="#FDA4AF" />
            <path
                d="M100 15C98 11 94 9 91 9C85 9 82 13 82 19C82 26 95 34 100 37C105 34 118 26 118 19C118 13 115 9 109 9C106 9 102 11 100 15Z"
                fill="#FB7185"
                stroke="#BE123C"
                strokeWidth="1.5"
                opacity="0.96"
            />
        </svg>
    );
}

export function DonorIllustration({ size = 220, className = '' }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 200 200"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
            aria-hidden="true"
        >
            <circle cx="100" cy="100" r="88" fill="#FFF1F2" stroke="#FFE4E6" strokeWidth="3" />
            <circle cx="100" cy="100" r="68" fill="#FFFFFF" opacity="0.7" />
            <rect x="74" y="30" width="52" height="78" rx="10" fill="white" stroke="#DC2626" strokeWidth="3" />
            <rect x="82" y="39" width="36" height="42" rx="4" fill="#EF4444" opacity="0.85" />
            <path d="M82 58C82 58 90 63 100 63C110 63 118 58 118 58V77C118 79.2 116.2 81 114 81H86C83.8 81 82 79.2 82 77V58Z" fill="#B91C1C" />
            <path d="M88 50H94L97 44L101 55L104 49H112" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="94" y="20" width="12" height="10" rx="2" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1.5" />
            <circle cx="100" cy="14" r="4.5" fill="#94A3B8" />
            <path d="M100 108V150C100 156 115 156 115 162" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M145 118C142 114 137 112 133 112C126 112 122 117 122 124C122 133 137 143 145 147C153 143 168 133 168 124C168 117 164 112 157 112C153 112 148 114 145 118Z" fill="#FB7185" opacity="0.92" />
            <path d="M55 133C53 130 49 128 46 128C41 128 38 132 38 137C38 144 49 152 55 155C61 152 72 144 72 137C72 132 69 128 64 128C61 128 57 130 55 133Z" fill="#FDA4AF" opacity="0.88" />
        </svg>
    );
}
