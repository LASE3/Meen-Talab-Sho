import { useEffect, useRef, useState } from "react";

// Track the deadline and request one refresh when time runs out.
export default function useOrderDeadline(order, onExpire) {
    const [secondLeft, setSecondLeft] = useState(null);
    const notifiedRef = useRef(null);

    const deadline =
        order?.status === "Open" ? Date.parse(order.closesAt) : null;

    const key =
        order?.status === "Open"
            ? JSON.stringify([order.id, order.closesAt]) : null;

    // Update the remaining time and clean up the timer.
    useEffect(() => {
        if (deadline === null || !Number.isFinite(deadline)) {
            setSecondLeft(null);
            return;
        }

        let timer;

        // Read the current clock instead of subtraction sesonds.
        function updateClock() {
            const reamining = Math.max(
                0,
                Math.ceil((deadline - Date.now()) / 1000),
            );

            setSecondLeft(reamining);

            if (reamining > 0) return true;

            clearInterval(timer);

            if (notifiedRef.current !== key) {
                notifiedRef.current = key;
                onExpire();
            }

            return false;
        }

        if (updateClock()) {
            timer = setInterval(updateClock, 1000);
        }

        return () => clearInterval(timer);
    }, [deadline, key, onExpire]);

    return secondLeft;
}