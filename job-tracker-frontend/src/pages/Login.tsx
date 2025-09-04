"use client"

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react"
import { Container, TextField, Button, Typography, Box, Paper, Snackbar, Alert, Link } from "@mui/material"
import API from "../api/axios"
import { useAuth } from "../context/AuthContext"
import { useNavigate } from "react-router-dom"

export default function Login() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async () => {
    setError(null)
    try {
      const res = await API.post("/auth/login", { email, password })
      login(res.data.access_token)
      setOpen(true)
      setTimeout(() => navigate("/dashboard"), 400)
    } catch (err: any) {
      setError(err.response?.data?.message || "Login failed")
    }
  }

  return (
    <Container sx={{ py: { xs: 4, md: 8 } }}>
      <Box sx={{ maxWidth: 440, mx: "auto" }}>
        <Typography variant="h5" sx={{ fontWeight: 800, mb: 2, textAlign: "center" }}>
          Welcome back
        </Typography>
        <Paper sx={{ p: 3 }}>
          <TextField
            fullWidth
            label="Email"
            margin="normal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <TextField
            fullWidth
            label="Password"
            type="password"
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          {error && (
            <Alert severity="error" sx={{ mt: 1 }}>
              {error}
            </Alert>
          )}
          <Button fullWidth sx={{ mt: 2 }} onClick={handleSubmit}>
            Login
          </Button>
          <Box sx={{ mt: 2, textAlign: "center" }}>
            <Typography variant="body2" color="text.secondary">
              Don't have an account?{" "}
              <Link component="button" onClick={() => navigate("/register")}>
                Register
              </Link>
            </Typography>
          </Box>
        </Paper>
      </Box>
      <Snackbar open={open} autoHideDuration={1500} onClose={() => setOpen(false)}>
        <Alert severity="success" variant="filled">
          Logged in successfully
        </Alert>
      </Snackbar>
    </Container>
  )
}
