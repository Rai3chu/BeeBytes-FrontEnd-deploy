import { useCallback, useEffect, useRef, useState } from "react";

const BODY = "74,52 126,52 150,98 134,146 66,146 50,98";

export default function Bee({
    bee,
    index,
    fromBlue = 0,
    phase,
    lookLeft,
    closed,
    cursor,
    successPulse,
}) {
    const rootRef = useRef(null);
    const [blinking, setBlinking] = useState(false);
    const isBlue = bee.name === "Deploy";
    const eyesClosed = closed || blinking;
    const smile = phase >= 4 && !closed && !lookLeft;
    const eyeX = lookLeft ? -4.5 : cursor.x * 4;
    const eyeY = lookLeft ? 1.5 : cursor.y * 3;

    const squash = useCallback(() => {
        const element = rootRef.current;
        if (!element) return;
        element.classList.remove("squash");
        void element.offsetWidth;
        element.classList.add("squash");
    }, []);

    useEffect(() => {
        if (successPulse) squash();
    }, [successPulse, squash]);

    useEffect(() => {
        let blinkTimer;
        let openTimer;

        function scheduleBlink() {
            blinkTimer = window.setTimeout(() => {
                setBlinking(true);
                openTimer = window.setTimeout(() => setBlinking(false), 140);
                scheduleBlink();
            }, 1300 + Math.random() * 2200);
        }

        scheduleBlink();
        return () => {
            window.clearTimeout(blinkTimer);
            window.clearTimeout(openTimer);
        };
    }, []);

    function activate(event) {
        if (event.type === "keydown" && event.key !== "Enter" && event.key !== " ") return;
        if (event.type === "keydown") event.preventDefault();
        squash();
    }

    return (
        <div
            ref={rootRef}
            className={`bee-wrap ${isBlue ? "blue-bee" : ""} ${phase >= 1 || isBlue ? "bee-revealed" : ""} ${phase >= 2 ? "wings-open" : ""}`}
            style={{
                "--bee-color": bee.color,
                "--bee-delay": `${index * 80}ms`,
                "--bee-phase": `${index * -0.9}s`,
            }}
            data-offset={fromBlue}
            onClick={activate}
            onKeyDown={activate}
            onAnimationEnd={(event) => {
                if (event.animationName === "bee-squash") rootRef.current?.classList.remove("squash");
            }}
            role="button"
            tabIndex={phase >= 1 || isBlue ? 0 : -1}
            aria-hidden={phase < 1 && !isBlue}
            aria-label={`${bee.name}: ${bee.code}`}
        >
            <div className="bee-rise">
                <div className="bee-float">
                    <svg className="bee-svg" viewBox="0 0 200 200" aria-hidden="true">
                        <defs>
                            <clipPath id={`bodyClip-${index}`}>
                                <polygon points={BODY} />
                            </clipPath>
                        </defs>
                        <g className="bee-wings">
                            <polygon className="bee-wing left-wing" points="75,102 60,76 30,76 15,102 30,128 60,128" />
                            <polygon className="bee-wing right-wing" points="125,102 140,76 170,76 185,102 170,128 140,128" />
                        </g>
                        <g fill="none" stroke={bee.color} strokeWidth="5" strokeLinecap="round">
                            <path d="M84 52 72 29M116 52 128 29" />
                            <circle cx="70" cy="24" r="5.5" fill={bee.color} stroke="none" />
                            <circle cx="130" cy="24" r="5.5" fill={bee.color} stroke="none" />
                        </g>
                        <polygon points="90,150 110,150 100,173" fill="#171826" stroke={bee.color} strokeWidth="5" strokeLinejoin="round" />
                        <polygon points={BODY} fill="#171826" />
                        <g clipPath={`url(#bodyClip-${index})`} fill={bee.color}>
                            <rect x="40" y="82" width="120" height="13" />
                            <rect x="40" y="110" width="120" height="13" />
                        </g>
                        <polygon points={BODY} fill="none" stroke={bee.color} strokeWidth="5" strokeLinejoin="round" />
                        <text x="100" y="139" textAnchor="middle" fill={bee.color} className="bee-glyph">
                            {bee.glyph}
                        </text>
                        <g
                            className="bee-eyes"
                            transform={`translate(${eyeX} ${eyeY})`}
                            opacity={smile ? 0 : 1}
                        >
                            <g className={eyesClosed ? "eyes-closed" : ""}>
                                <rect className="bee-eye" x="78" y="58" width="7" height="18" rx="3.5" fill="#fdfdfb" />
                                <rect className="bee-eye" x="115" y="58" width="7" height="18" rx="3.5" fill="#fdfdfb" />
                            </g>
                        </g>
                        <g
                            className="bee-smile"
                            opacity={smile ? 1 : 0}
                            fill="none"
                            stroke="#fdfdfb"
                            strokeWidth="5"
                            strokeLinecap="round"
                        >
                            <path d="M78 72q7.5 -10 15 0M107 72q7.5 -10 15 0" />
                        </g>
                    </svg>
                    <div
                        className={`bee-caption ${phase >= 3 ? "labels-visible" : ""}`}
                        style={{ transitionDelay: phase >= 3 ? `${index * 260}ms` : "0ms" }}
                    >
                        <strong>{bee.name}</strong>
                        <code>{bee.code}</code>
                    </div>
                </div>
            </div>
        </div>
    );
}
