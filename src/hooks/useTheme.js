import { useEffect, useMemo, useState } from "react";

const THEME_KEY = "beebytes-theme";
const DEFAULT_THEME = "dark";
const validThemes = ["dark", "light", "aurora"];

export function useTheme() {
    const [theme, setTheme] = useState(() => {
        const stored = localStorage.getItem(THEME_KEY);
        return validThemes.includes(stored) ? stored : DEFAULT_THEME;
    });

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem(THEME_KEY, theme);
    }, [theme]);

    const themeLabel = useMemo(() => {
        const labels = {
            dark: "Escuro",
            light: "Claro",
            aurora: "Aurora",
        };

        return labels[theme] ?? "Escuro";
    }, [theme]);

    return {
        theme,
        setTheme,
        themeLabel,
        themes: validThemes,
    };
}
