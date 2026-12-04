import React from 'react';

export function BloodCareLogo({ size = 40, className = "" }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
        >
            <defs>
                <linearGradient id="logoGrad" x1="15" y1="15" x2="85" y2="85" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#EF4444" />
                    <stop offset="100%" stopColor="#B91C1C" />
                </linearGradient>
            </defs>
            <path
                d="M50 8C50 8 18 42 18 64C18 80.57 32.33 94 50 94C67.67 94 82 80.57 82 64C82 42 50 8 50 8Z"
                fill="url(#logoGrad)"
            />
            <path
                d="M50 42C48 39.5 44 38 41 38C35.5 38 32 41.5 32 47C32 54 44 62 50 66C56 62 68 54 68 47C68 41.5 64.5 38 59 38C56 38 52 39.5 50 42Z"
                fill="white"
                opacity="0.9"
            />
            <path
                d="M40 50H45L48 44L52 54L55 48L57 50H60"
                stroke="#EF4444"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export function KikoMascot({ size = 200, className = "" }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 200 200"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={`drop-shadow-lg transition-transform hover:scale-105 duration-300 ${className}`}
        >
            <defs>
                <linearGradient id="kikoGrad" x1="40" y1="40" x2="160" y2="160" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FF6B6B" />
                    <stop offset="70%" stopColor="#EF4444" />
                    <stop offset="100%" stopColor="#C53030" />
                </linearGradient>
                <filter id="kikoShadow" x="0" y="0" width="200" height="200" filterUnits="userSpaceOnUse">
                    <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#991B1B" floodOpacity="0.2" />
                </filter>
            </defs>
            <ellipse cx="100" cy="180" rx="60" ry="10" fill="#E2E8F0" opacity="0.8" />
            <path d="M75 160C75 160 70 178 60 178C55 178 55 172 60 166C65 160 75 160 75 160Z" fill="#C53030" stroke="#742A2A" strokeWidth="2.5" />
            <path d="M125 160C125 160 130 178 140 178C145 178 145 172 140 166C135 160 125 160 125 160Z" fill="#C53030" stroke="#742A2A" strokeWidth="2.5" />
            <path
                d="M100 20C100 20 40 85 40 125C40 158.14 66.86 185 100 185C133.14 185 160 158.14 160 125C160 85 100 20 100 20Z"
                fill="url(#kikoGrad)"
                stroke="#9B2C2C"
                strokeWidth="3.5"
                filter="url(#kikoShadow)"
            />
            <path d="M43 118C30 114 18 102 14 98C10 94 15 90 20 94C25 98 38 108 43 112" stroke="#9B2C2C" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M157 118C172 110 184 94 188 88C192 82 197 86 193 92C189 98 172 118 157 122" stroke="#9B2C2C" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M100 35C90 45 60 75 55 105C54 110 56 112 59 110C64 105 92 50 102 38C104 36 102 34 100 35Z" fill="white" opacity="0.45" />
            <circle cx="75" cy="120" r="12" fill="#2D3748" />
            <circle cx="71" cy="116" r="4.5" fill="white" />
            <circle cx="77" cy="122" r="1.5" fill="white" />
            <circle cx="125" cy="120" r="12" fill="#2D3748" />
            <circle cx="121" cy="116" r="4.5" fill="white" />
            <circle cx="127" cy="122" r="1.5" fill="white" />
            <ellipse cx="61" cy="128" rx="8" ry="4" fill="#FEB2B2" opacity="0.8" />
            <ellipse cx="139" cy="128" rx="8" ry="4" fill="#FEB2B2" opacity="0.8" />
            <g transform="translate(48, 130) rotate(-15)">
                <rect x="0" y="0" width="16" height="7" rx="1.5" fill="#FBD38D" stroke="#DD6B20" strokeWidth="1" />
                <rect x="5" y="0" width="6" height="7" fill="#F6AD55" />
                <circle cx="8" cy="3.5" r="0.7" fill="#C05621" />
            </g>
            <path d="M90 134C90 134 94 148 100 148C106 148 110 134 110 134" fill="#742A2A" stroke="#2D3748" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M96 143C96 143 98 147 100 147C102 147 104 143 104 143C104 143 100 144 96 143Z" fill="#F687B3" />
            <path
                d="M100 15C98 11 94 9 91 9C85 9 82 13 82 19C82 26 95 34 100 37C105 34 118 26 118 19C118 13 115 9 109 9C106 9 102 11 100 15Z"
                fill="#F56565"
                stroke="#C53030"
                strokeWidth="1.5"
                opacity="0.95"
            />
        </svg>
    );
}

export function DonorIllustration({ size = 250, className = "" }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 200 200"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
        >
            <circle cx="100" cy="100" r="85" fill="#FEF2F2" stroke="#FEE2E2" strokeWidth="3" />
            <rect x="75" y="30" width="50" height="75" rx="8" fill="white" stroke="#EF4444" strokeWidth="3" />
            <rect x="83" y="38" width="34" height="40" rx="3" fill="#EF4444" opacity="0.8" />
            <path d="M83 55C83 55 90 60 100 60C110 60 117 55 117 55V74C117 76.2 115.2 78 113 78H87C84.8 78 83 76.2 83 74V55Z" fill="#B91C1C" />
            <path d="M89 48H94L97 43L101 53L104 47H110" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="94" y="20" width="12" height="10" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1.5" />
            <circle cx="100" cy="15" r="4" fill="#94A3B8" />
            <path d="M100 105V150C100 155 115 155 115 160" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M145 120C142 116 137 114 133 114C126 114 122 119 122 126C122 135 137 145 145 149C153 145 168 135 168 126C168 119 164 114 157 114C153 114 148 116 145 120Z" fill="#FCA5A5" opacity="0.9" />
            <path d="M55 135C53 132 49 130 46 130C41 130 38 134 38 139C38 146 49 154 55 157C61 154 72 146 72 139C72 134 69 130 64 130C61 130 57 132 55 135Z" fill="#FECACA" opacity="0.8" />
        </svg>
    );
}
