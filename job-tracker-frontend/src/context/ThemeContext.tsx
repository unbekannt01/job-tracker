/* eslint-disable react-refresh/only-export-components */
"use client"

import type React from "react"
import { createContext, useContext, useEffect, useMemo, useState } from "react"
import { createTheme, CssBaseline, ThemeProvider } from "@mui/material"

// Design palette: Primary brand (blue), neutrals (white/gray/black), accent (amber)
type Mode = "light" | "dark"

interface ThemeCtx {
  mode: Mode
  toggle: () => void
}

const ThemeContext = createContext<ThemeCtx | undefined>(undefined)

function getTheme(mode: Mode) {
  return createTheme({
    palette: {
      mode,
      primary: { main: "#2563eb" }, // blue-600
      secondary: { main: "#059669" }, // optional subtle teal (kept neutral use)
      warning: { main: "#f59e0b" }, // amber-500 as accent
      background: {
        default: mode === "light" ? "#f8fafc" : "#0b0f1a",
        paper: mode === "light" ? "#ffffff" : "#0f172a",
      },
      text: {
        primary: mode === "light" ? "#0f172a" : "#e5e7eb",
        secondary: mode === "light" ? "#334155" : "#cbd5e1",
      },
      divider: mode === "light" ? "rgba(2,6,23,0.12)" : "rgba(226,232,240,0.12)",
    },
    shape: { borderRadius: 12 },
    typography: {
      fontFamily:
        'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", "Apple Color Emoji","Segoe UI Emoji", "Segoe UI Symbol"',
      h5: { fontWeight: 700, letterSpacing: -0.2 },
      h6: { fontWeight: 700 },
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            borderBottom: "1px solid rgba(148,163,184,0.15)",
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
          },
        },
        defaultProps: { elevation: 0, variant: "outlined" },
      },
      MuiButton: {
        defaultProps: { variant: "contained" },
        styleOverrides: {
          root: {
            borderRadius: 10,
          },
        },
      },
      MuiTextField: {
        defaultProps: { size: "small" },
      },
      MuiContainer: {
        defaultProps: { maxWidth: "lg" },
      },
    },
  })
}

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<Mode>(() => (localStorage.getItem("mode") as Mode) || "light")
  const toggle = () => setMode((m) => (m === "light" ? "dark" : "light"))

  useEffect(() => {
    localStorage.setItem("mode", mode)
  }, [mode])

  const theme = useMemo(() => getTheme(mode), [mode])

  return (
    <ThemeContext.Provider value={{ mode, toggle }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeContext.Provider>
  )
}

export function useThemeMode() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error("useThemeMode must be used within AppThemeProvider")
  return ctx
}
