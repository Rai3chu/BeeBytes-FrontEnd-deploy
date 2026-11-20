import { useCallback, useEffect, useRef, useState } from "react";
import Bee from "./Bee";
import { BEES } from "./beeData";

const CENTER = BEES.findIndex((bee) => bee.name === "Deploy");
const STEPS = [
    [1, 2400],
    [2, 3500],
    [3, 4400],
    [4, 5700],
];

export default function BeeScene({ emailFocus, passwordFocus, successPulse }) {
    const [phase, setPhase] = useState(0);
    const [cursor, setCursor] = useState({ x: 0, y: 0 });
    const panelRef = useRef(null);
    const timersRef = useRef([]);
    const cleanupRef = useRef(() => {});

    const stop = useCallback(() => {
        timersRef.current.forEach(clearTimeout);
        timersRef.current = [];
        cleanupRef.current();
        cleanupRef.current = () => {};
    }, []);

    const start = useCallback(() => {
        stop();
        const run = () => {
            STEPS.forEach(([value, delay]) => {
                timersRef.current.push(window.setTimeout(() => setPhase(value), delay));
            });
        };

        if (document.visibilityState === "visible") {
            run();
            return;
        }

        const onVisible = () => {
            if (document.visibilityState === "visible") {
                document.removeEventListener("visibilitychange", onVisible);
                cleanupRef.current = () => {};
                run();
            }
        };
        document.addEventListener("visibilitychange", onVisible);
        cleanupRef.current = () => document.removeEventListener("visibilitychange", onVisible);
    }, [stop]);

    useEffect(() => {
        start();
        return stop;
    }, [start, stop]);

    useEffect(() => {
        let frame = 0;
        let lastPointer = null;

        function updateCursor() {
            frame = 0;
            const rect = panelRef.current?.getBoundingClientRect();
            if (!rect || !lastPointer) return;
            const clamp = (value) => Math.max(-1, Math.min(1, value));
            setCursor({
                x: clamp(((lastPointer.x - rect.left) / rect.width - 0.5) * 2),
                y: clamp(((lastPointer.y - rect.top) / rect.height - 0.5) * 2),
            });
        }

        function onPointerMove(event) {
            lastPointer = { x: event.clientX, y: event.clientY };
            if (!frame) frame = window.requestAnimationFrame(updateCursor);
        }

        window.addEventListener("pointermove", onPointerMove, { passive: true });
        return () => {
            window.removeEventListener("pointermove", onPointerMove);
            if (frame) window.cancelAnimationFrame(frame);
        };
    }, []);

    return (
        <aside className="bee-panel" ref={panelRef} aria-label="Abelhas do BeeBytes">
            <button
                type="button"
                className="replay-button"
                onClick={() => {
                    setPhase(0);
                    start();
                }}
            >
                Rever animação
            </button>
            <div className="bee-stage">
                <div className="bee-row">
                    {BEES.map((bee, index) => (
                        <Bee
                            key={bee.name}
                            bee={bee}
                            index={index}
                            fromBlue={index - CENTER}
                            phase={phase}
                            lookLeft={emailFocus}
                            closed={passwordFocus}
                            cursor={cursor}
                            successPulse={successPulse}
                        />
                    ))}
                </div>
            </div>
        </aside>
    );
}
