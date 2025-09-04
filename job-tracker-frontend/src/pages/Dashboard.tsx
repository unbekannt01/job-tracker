/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import type React from "react";
import { useEffect, useState, useCallback } from "react";
import {
  Box,
  Typography,
  Paper,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Container,
  Chip,
  Skeleton,
} from "@mui/material";
import JobForm from "./JobForm";
import API from "../api/axios";
import { useAuth } from "../context/AuthContext";
import type { Job, JobStatus } from "../types/job";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from "recharts";

const Dashboard: React.FC = () => {
  const { token } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState("latest");
  const [loading, setLoading] = useState(true);

  const fetchJobs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get("/jobs", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setJobs(res.data);
    } catch (err) {
      console.error("Error fetching jobs:", err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleDelete = async (id: string) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this job?"
    );
    if (!confirmDelete) return;
    const previous = jobs;
    // optimistic update
    setJobs((prev) => prev.filter((j) => j.id !== id));
    try {
      await API.delete(`/jobs/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (err) {
      console.error("Error deleting job:", err);
      // revert on error
      setJobs(previous);
    }
  };

  const filteredJobs = jobs.filter((j) => {
    const matchesSearch =
      j.company.toLowerCase().includes(search.toLowerCase()) ||
      j.position.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "All" ||
      j.status === (statusFilter.toLowerCase() as JobStatus);
    return matchesSearch && matchesStatus;
  });

  const sortedJobs = [...filteredJobs].sort((a, b) => {
    if (sortBy === "latest")
      return (
        new Date(b.appliedDate ?? 0).getTime() -
        new Date(a.appliedDate ?? 0).getTime()
      );
    if (sortBy === "oldest")
      return (
        new Date(a.appliedDate ?? 0).getTime() -
        new Date(b.appliedDate ?? 0).getTime()
      );
    if (sortBy === "reminder") {
      if (!a.reminderDate) return 1;
      if (!b.reminderDate) return -1;
      return (
        new Date(a.reminderDate).getTime() - new Date(b.reminderDate).getTime()
      );
    }
    return 0;
  });

  const upcomingReminders = jobs.filter(
    (j) =>
      j.reminderDate &&
      new Date(j.reminderDate).getTime() - Date.now() <
        3 * 24 * 60 * 60 * 1000 &&
      new Date(j.reminderDate) > new Date()
  );

  const statusLabelMap: Record<JobStatus, string> = {
    applied: "Applied",
    interview: "Interview",
    offer: "Offer",
    rejected: "Rejected",
  };

  const statusCounts = (Object.keys(statusLabelMap) as JobStatus[]).map(
    (status) => ({
      name: statusLabelMap[status],
      value: jobs.filter((j) => j.status === status).length,
    })
  );

  const COLORS = ["#42a5f5", "#66bb6a", "#ffb300", "#ef5350"];

  const statusColor = (
    status: Job["status"]
  ):
    | "default"
    | "primary"
    | "secondary"
    | "error"
    | "info"
    | "success"
    | "warning" => {
    switch (status) {
      case "interview":
        return "info";
      case "offer":
        return "success";
      case "rejected":
        return "error";
      default:
        return "default";
    }
  };

  const apiBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";
  const toAbsoluteUrl = (u?: string) => {
    if (!u) return "";
    if (u.startsWith("http://") || u.startsWith("https://")) return u;
    const base = apiBase.replace(/\/$/, "");
    const path = u.replace(/^\//, "");
    return `${base}/${path}`;
  };

  return (
    <Container sx={{ py: 3 }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 800 }}>
        Dashboard
      </Typography>

      {upcomingReminders.length > 0 && (
        <Box sx={{ mb: 2 }}>
          {upcomingReminders.map((job) => (
            <Alert key={job.id} severity="warning" sx={{ mb: 1 }}>
              Reminder: <strong>{job.position}</strong> at {job.company} on{" "}
              {new Date(job.reminderDate!).toLocaleDateString()}
            </Alert>
          ))}
        </Box>
      )}

      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            md: "repeat(4, 1fr)",
          },
          mb: 3,
        }}
      >
        {statusCounts.map((item) => (
          <Paper key={item.name} sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">
              {item.name}
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              {item.value}
            </Typography>
          </Paper>
        ))}
      </Box>

      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          mb: 3,
        }}
      >
        <Paper sx={{ p: 2, height: 320 }}>
          <Typography variant="subtitle1" gutterBottom>
            Job Status Distribution
          </Typography>
          <Box sx={{ height: 260 }}>
            {loading ? (
              <Skeleton variant="rounded" height={240} />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusCounts}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={90}
                    dataKey="value"
                    label
                  >
                    {statusCounts.map((_entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </Box>
        </Paper>

        <Paper sx={{ p: 2, height: 320 }}>
          <Typography variant="subtitle1" gutterBottom>
            Job Status Comparison
          </Typography>
          <Box sx={{ height: 260 }}>
            {loading ? (
              <Skeleton variant="rounded" height={240} />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusCounts}>
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Box>
        </Paper>
      </Box>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
          <TextField
            label="Search jobs"
            variant="outlined"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <FormControl sx={{ minWidth: 160 }}>
            <InputLabel>Status</InputLabel>
            <Select
              value={statusFilter}
              label="Status"
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="All">All</MenuItem>
              <MenuItem value="Applied">Applied</MenuItem>
              <MenuItem value="Interview">Interview</MenuItem>
              <MenuItem value="Offer">Offer</MenuItem>
              <MenuItem value="Rejected">Rejected</MenuItem>
            </Select>
          </FormControl>
          <FormControl sx={{ minWidth: 180 }}>
            <InputLabel>Sort By</InputLabel>
            <Select
              value={sortBy}
              label="Sort By"
              onChange={(e) => setSortBy(e.target.value)}
            >
              <MenuItem value="latest">Latest Applied</MenuItem>
              <MenuItem value="oldest">Oldest Applied</MenuItem>
              <MenuItem value="reminder">Upcoming Reminder</MenuItem>
            </Select>
          </FormControl>
          {!showForm && <Box sx={{ flexGrow: 1 }} />}
          {!showForm && (
            <Button onClick={() => setShowForm(true)} variant="contained">
              + Add Job
            </Button>
          )}
        </Box>
      </Paper>

      {showForm ? (
        <JobForm
          onSuccess={() => {
            setShowForm(false);
            setEditingJob(null);
            fetchJobs();
          }}
          editingJob={editingJob ?? undefined}
          onClose={() => {
            setShowForm(false);
            setEditingJob(null);
          }}
        />
      ) : null}

      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            md: "repeat(3, 1fr)",
          },
          mt: 0,
        }}
      >
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={160} />
          ))
        ) : sortedJobs.length === 0 ? (
          <Box sx={{ gridColumn: "1 / -1" }}>
            <Paper sx={{ p: 3, textAlign: "center" }}>
              <Typography variant="body1">
                No jobs match your filters.
              </Typography>
            </Paper>
          </Box>
        ) : (
          sortedJobs.map((job) => (
            <Paper
              key={job.id}
              sx={{
                p: 2,
                borderWidth: 2,
                borderStyle: "solid",
                borderColor:
                  job.reminderDate && new Date(job.reminderDate) > new Date()
                    ? "primary.main"
                    : "divider",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  mb: 0.5,
                }}
              >
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  {job.position}
                </Typography>
                <Chip
                  size="small"
                  label={statusLabelMap[job.status]}
                  color={statusColor(job.status)}
                />
              </Box>
              <Typography variant="body2" color="text.secondary">
                {job.company}
              </Typography>
              {job.appliedDate && (
                <Typography variant="body2" sx={{ mt: 0.5 }}>
                  Applied: {new Date(job.appliedDate).toLocaleDateString()}
                </Typography>
              )}
              {job.reminderDate && (
                <Typography variant="body2">
                  Reminder: {new Date(job.reminderDate).toLocaleDateString()}
                </Typography>
              )}
              {job.notes && (
                <Typography variant="body2" sx={{ mt: 0.5 }}>
                  Notes: {job.notes}
                </Typography>
              )}

              {Array.isArray((job as any).attachments) &&
                (job as any).attachments.length > 0 && (
                  <Box sx={{ mt: 1.5 }}>
                    <Typography variant="body2" sx={{ mb: 0.5 }}>
                      Attachments:
                    </Typography>
                    <Box
                      sx={{
                        display: "flex",
                        gap: 1,
                        alignItems: "center",
                        flexWrap: "wrap",
                      }}
                    >
                      {(job as any).attachments.map((att: any) => {
                        const href = toAbsoluteUrl(
                          att.url || att.path || att.filename
                        );
                        const isImage =
                          typeof att.mime === "string"
                            ? att.mime.startsWith("image/")
                            : /\.(png|jpe?g|webp|gif)$/i.test(
                                String(att.filename || att.path || "")
                              );
                        return (
                          <Box
                            key={att.id || att.filename}
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1,
                            }}
                          >
                            {isImage ? (
                              <a href={href} target="_blank" rel="noreferrer">
                                <img
                                  src={href || "/placeholder.svg"}
                                  alt={att.filename || "attachment"}
                                  style={{
                                    width: 56,
                                    height: 56,
                                    objectFit: "cover",
                                    borderRadius: 6,
                                    border: "1px solid #e5e7eb",
                                  }}
                                />
                              </a>
                            ) : null}
                            <Button
                              size="small"
                              variant="outlined"
                              href={href}
                              target="_blank"
                              rel="noreferrer"
                            >
                              View
                            </Button>
                          </Box>
                        );
                      })}
                    </Box>
                  </Box>
                )}

              <Box
                sx={{
                  mt: 2,
                  display: "flex",
                  gap: 1,
                  justifyContent: "flex-end",
                }}
              >
                <Button
                  variant="outlined"
                  onClick={() => {
                    setEditingJob(job);
                    setShowForm(true);
                  }}
                >
                  Edit
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  disabled={!job.id}
                  onClick={() => job.id && handleDelete(job.id)}
                >
                  Delete
                </Button>
              </Box>
            </Paper>
          ))
        )}
      </Box>
    </Container>
  );
};

export default Dashboard;
