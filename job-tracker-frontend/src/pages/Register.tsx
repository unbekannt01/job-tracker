"use client"

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react"
import { Container, TextField, Button, Typography, Box, Paper, Snackbar, Alert, Link } from "@mui/material"
import API from "../api/axios"
import { useNavigate } from "react-router-dom"

export default function Register() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async () => {
    setError(null)
    if (password.length < 6) {
      setError("Password must be at least 6 characters.")
      return
    }
    if (password !== confirm) {
      setError("Passwords do not match.")
      return
    }
    try {
      await API.post("/auth/register", { name, email, password })
      setOpen(true)
      setTimeout(() => navigate("/login"), 800)
    } catch (err: any) {
      setError(err.response?.data?.message || "Registration failed")
    }
  }

  return (
    <Container sx={{ py: { xs: 4, md: 8 } }}>
      <Box sx={{ maxWidth: 480, mx: "auto" }}>
        <Typography variant="h5" sx={{ fontWeight: 800, mb: 2, textAlign: "center" }}>
          Create your account
        </Typography>
        <Paper sx={{ p: 3 }}>
          <TextField fullWidth label="Name" margin="normal" value={name} onChange={(e) => setName(e.target.value)} />
          <TextField fullWidth label="Email" margin="normal" value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextField
            fullWidth
            label="Password"
            type="password"
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <TextField
            fullWidth
            label="Confirm Password"
            type="password"
            margin="normal"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          {error && (
            <Alert severity="error" sx={{ mt: 1 }}>
              {error}
            </Alert>
          )}
          <Button fullWidth sx={{ mt: 2 }} onClick={handleSubmit}>
            Register
          </Button>
          <Box sx={{ mt: 2, textAlign: "center" }}>
            <Typography variant="body2" color="text.secondary">
              Already have an account?{" "}
              <Link component="button" onClick={() => navigate("/login")}>
                Login
              </Link>
            </Typography>
          </Box>
        </Paper>
      </Box>
      <Snackbar open={open} autoHideDuration={1500} onClose={() => setOpen(false)}>
        <Alert severity="success" variant="filled">
          Registered successfully
        </Alert>
      </Snackbar>
    </Container>
  )
}
