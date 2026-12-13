import { createContext, useContext, useState, type ReactNode } from "react";
import { AppTheme } from "@yolo/ui";
import { color, colorDark } from "@yolo/tokens";

type Mode = "light" | "dark";
type ThemeValue = {
  mode: Mode;
  palette: typeof color | typeof colorDark;
  setMode: (mode: Mode) => void;
};

const ThemeContext = createContext<ThemeValue | null>(null);

export function SmartTheme({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>("dark");
  const palette = mode === "dark" ? colorDark : color;
  return (
    <ThemeContext.Provider value={{ mode, palette, setMode }}>
      <AppTheme app="smart" mode={mode}>
        {children}
      </AppTheme>
    </ThemeContext.Provider>
  );
}

export function useSmartTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("El tema de Smart está fuera del layout");
  return value;
}
