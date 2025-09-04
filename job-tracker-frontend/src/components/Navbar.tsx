"use client"

import { AppBar, Toolbar, Typography, Button, IconButton, Stack } from "@mui/material"
import { LightMode, DarkMode } from "@mui/icons-material"
import { useAuth } from "../context/AuthContext"
import { useNavigate } from "react-router-dom"
import { useThemeMode } from "../context/ThemeContext"

export default function Navbar() {
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  const { mode, toggle } = useThemeMode()

  return (
    <AppBar position="sticky" color="transparent" sx={{ backdropFilter: "blur(8px)" }}>
      <Toolbar sx={{ gap: 1 }}>
        <Typography
          variant="h6"
          sx={{ flexGrow: 1, cursor: "pointer", fontWeight: 800, letterSpacing: -0.3 }}
          onClick={() => navigate("/")}
        >
          Job Tracker
        </Typography>

        <IconButton color="inherit" onClick={toggle} aria-label="Toggle theme mode">
          {mode === "light" ? <DarkMode /> : <LightMode />}
        </IconButton>

        {!token ? (
          <Stack direction="row" spacing={1}>
            <Button color="inherit" variant="outlined" onClick={() => navigate("/login")}>
              Login
            </Button>
            <Button onClick={() => navigate("/register")}>Register</Button>
          </Stack>
        ) : (
          <Stack direction="row" spacing={1}>
            <Button color="inherit" variant="outlined" onClick={() => navigate("/dashboard")}>
              Dashboard
            </Button>
            <Button color="error" variant="outlined" onClick={logout}>
              Logout
            </Button>
          </Stack>
        )}
      </Toolbar>
    </AppBar>
  )
}
