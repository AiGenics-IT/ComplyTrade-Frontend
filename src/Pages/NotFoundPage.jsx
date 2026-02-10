import React, { useEffect, useState } from 'react';
import { Button, Typography } from 'antd';
import { ArrowLeftOutlined, HomeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import MyButton from '../Components/Button/MyButton';

const { Title, Text } = Typography;

const NotFoundPage = () => {
    const navigate = useNavigate();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        // Trigger entrance animations
        const t = setTimeout(() => setMounted(true), 50);
        return () => clearTimeout(t);
    }, []);

    return (
        <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden bg-gray-50">
            {/* Background decorative elements using primary color */}
            <div
                className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full opacity-[0.06] blur-3xl pointer-events-none"
                style={{ background: 'rgb(var(--primary-color))' }}
            />
            <div
                className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full opacity-[0.04] blur-3xl pointer-events-none"
                style={{ background: 'rgb(var(--primary-color))' }}
            />

            {/* Floating dots */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {[...Array(6)].map((_, i) => (
                    <div
                        key={i}
                        className="absolute rounded-full opacity-10"
                        style={{
                            background: 'rgb(var(--primary-color))',
                            width: `${8 + i * 4}px`,
                            height: `${8 + i * 4}px`,
                            left: `${15 + i * 14}%`,
                            top: `${20 + (i % 3) * 25}%`,
                            animation: `notfound-float ${3 + i * 0.5}s ease-in-out infinite alternate`,
                            animationDelay: `${i * 0.3}s`,
                        }}
                    />
                ))}
            </div>

            <div
                className={`relative z-10 text-center max-w-lg transition-all duration-700 ease-out ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                    }`}
            >
                {/* SVG Illustration */}
                <div
                    className={`mb-8 transition-all duration-700 delay-150 ${mounted ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
                        }`}
                >
                    <svg
                        width="280"
                        height="200"
                        viewBox="0 0 280 200"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="mx-auto"
                        aria-hidden="true"
                    >
                        {/* Ground shadow */}
                        <ellipse cx="140" cy="185" rx="100" ry="8" fill="rgb(var(--primary-color))" opacity="0.08" />

                        {/* Document stack - back */}
                        <rect x="80" y="50" width="100" height="120" rx="8" fill="#E5E7EB" stroke="#D1D5DB" strokeWidth="1.5">
                            <animateTransform
                                attributeName="transform"
                                type="rotate"
                                values="-6 130 110;-4 130 110;-6 130 110"
                                dur="4s"
                                repeatCount="indefinite"
                            />
                        </rect>

                        {/* Document stack - middle */}
                        <rect x="90" y="45" width="100" height="120" rx="8" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1.5">
                            <animateTransform
                                attributeName="transform"
                                type="rotate"
                                values="3 140 105;5 140 105;3 140 105"
                                dur="3.5s"
                                repeatCount="indefinite"
                            />
                        </rect>

                        {/* Document stack - front */}
                        <rect x="95" y="40" width="100" height="120" rx="8" fill="white" stroke="rgb(var(--primary-color))" strokeWidth="2" strokeOpacity="0.4">
                            <animateTransform
                                attributeName="transform"
                                type="translate"
                                values="0 0;0 -3;0 0"
                                dur="3s"
                                repeatCount="indefinite"
                            />
                        </rect>

                        {/* Lines on front document */}
                        <g opacity="0.3">
                            <animateTransform
                                attributeName="transform"
                                type="translate"
                                values="0 0;0 -3;0 0"
                                dur="3s"
                                repeatCount="indefinite"
                            />
                            <rect x="110" y="60" width="55" height="4" rx="2" fill="rgb(var(--primary-color))" opacity="0.5" />
                            <rect x="110" y="72" width="70" height="3" rx="1.5" fill="#9CA3AF" />
                            <rect x="110" y="82" width="60" height="3" rx="1.5" fill="#9CA3AF" />
                            <rect x="110" y="92" width="65" height="3" rx="1.5" fill="#9CA3AF" />
                            <rect x="110" y="106" width="50" height="3" rx="1.5" fill="#9CA3AF" />
                            <rect x="110" y="116" width="58" height="3" rx="1.5" fill="#9CA3AF" />
                            <rect x="110" y="130" width="40" height="3" rx="1.5" fill="#D1D5DB" />
                        </g>

                        {/* Magnifying glass */}
                        <g>
                            <animateTransform
                                attributeName="transform"
                                type="translate"
                                values="0 0;4 -2;0 0"
                                dur="2.5s"
                                repeatCount="indefinite"
                            />
                            <circle cx="190" cy="75" r="22" fill="none" stroke="rgb(var(--primary-color))" strokeWidth="3.5" opacity="0.7" />
                            <circle cx="190" cy="75" r="18" fill="rgb(var(--primary-color))" opacity="0.06" />
                            <line x1="206" y1="91" x2="222" y2="107" stroke="rgb(var(--primary-color))" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
                            {/* Question mark inside magnifying glass */}
                            <text
                                x="190"
                                y="82"
                                textAnchor="middle"
                                fill="rgb(var(--primary-color))"
                                fontSize="22"
                                fontWeight="bold"
                                opacity="0.5"
                                fontFamily="inherit"
                            >
                                ?
                            </text>
                        </g>

                        {/* Small X marks scattered */}
                        <g opacity="0.25" stroke="rgb(var(--primary-color))" strokeWidth="2" strokeLinecap="round">
                            <line x1="55" y1="35" x2="63" y2="43">
                                <animate attributeName="opacity" values="0.25;0.5;0.25" dur="2s" repeatCount="indefinite" />
                            </line>
                            <line x1="63" y1="35" x2="55" y2="43">
                                <animate attributeName="opacity" values="0.25;0.5;0.25" dur="2s" repeatCount="indefinite" />
                            </line>

                            <line x1="225" y1="140" x2="233" y2="148">
                                <animate attributeName="opacity" values="0.2;0.45;0.2" dur="2.5s" repeatCount="indefinite" />
                            </line>
                            <line x1="233" y1="140" x2="225" y2="148">
                                <animate attributeName="opacity" values="0.2;0.45;0.2" dur="2.5s" repeatCount="indefinite" />
                            </line>

                            <line x1="40" y1="130" x2="46" y2="136">
                                <animate attributeName="opacity" values="0.15;0.4;0.15" dur="3s" repeatCount="indefinite" />
                            </line>
                            <line x1="46" y1="130" x2="40" y2="136">
                                <animate attributeName="opacity" values="0.15;0.4;0.15" dur="3s" repeatCount="indefinite" />
                            </line>
                        </g>

                        {/* Small dots */}
                        <circle cx="250" cy="50" r="3" fill="rgb(var(--primary-color))" opacity="0.15">
                            <animate attributeName="opacity" values="0.15;0.35;0.15" dur="2s" repeatCount="indefinite" />
                        </circle>
                        <circle cx="30" cy="80" r="2.5" fill="rgb(var(--primary-color))" opacity="0.12">
                            <animate attributeName="opacity" values="0.12;0.3;0.12" dur="2.8s" repeatCount="indefinite" />
                        </circle>
                    </svg>
                </div>

                {/* 404 Number */}
                <div
                    className={`transition-all duration-700 delay-200 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
                        }`}
                >
                    <h1
                        className="text-8xl font-black tracking-tight leading-none mb-2"
                        style={{
                            background: 'linear-gradient(135deg, rgb(var(--primary-color)), rgba(var(--primary-color), 0.5))',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                        }}
                    >
                        404
                    </h1>
                </div>

                {/* Text */}
                <div
                    className={`transition-all duration-700 delay-300 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
                        }`}
                >
                    <Title level={3} className="!mb-2 text-gray-800">
                        Page Not Found
                    </Title>
                    <Text className="text-gray-500 text-base block mb-8 max-w-sm mx-auto leading-relaxed">
                        The page you're looking for doesn't exist or has been moved. Let's get you back on track.
                    </Text>
                </div>

                {/* Buttons */}
                <div
                    className={`flex items-center justify-center gap-3 flex-wrap transition-all duration-700 delay-[400ms] ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
                        }`}
                >
                    <MyButton
                        onClick={() => navigate(-1)}>
                        <ArrowLeftOutlined />
                        <span>
                            Go Back
                        </span>
                    </MyButton>
                </div>
            </div>

            {/* Keyframe animation for floating dots */}
            <style>{`
                @keyframes notfound-float {
                    0% { transform: translateY(0px); }
                    100% { transform: translateY(-12px); }
                }
            `}</style>
        </div>
    );
};

export default NotFoundPage;