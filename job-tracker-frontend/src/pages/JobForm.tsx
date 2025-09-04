/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

// src/pages/JobForm.tsx
import type React from "react";
import { useState, useEffect } from "react";
import {
  Box,
  Button,
  TextField,
  MenuItem,
  Typography,
  Paper,
  LinearProgress,
} from "@mui/material";
import { useAuth } from "../context/AuthContext";
import API from "../api/axios";
import type { Job, JobStatus } from "../types/job";
import type { SelectChangeEvent } from "@mui/material/Select";

interface JobFormProps {
  onSuccess: () => void;
  editingJob?: Job | null;
  onClose?: () => void;
}

const statusOptions: { label: string; value: JobStatus }[] = [
  { label: "Applied", value: "applied" },
  { label: "Interview", value: "interview" },
  { label: "Offer", value: "offer" },
  { label: "Rejected", value: "rejected" },
];
const sourceOptions = [
  "Email",
  "LinkedIn",
  "Call",
  "WhatsApp",
  "Reference",
  "Other",
];

const JobForm: React.FC<JobFormProps> = ({
  onSuccess,
  editingJob,
  onClose,
}) => {
  const { token } = useAuth();

  const [formData, setFormData] = useState<Job>({
    company: "",
    position: "",
    appliedDate: "",
    status: "applied",
    applicationSource: "Email",
    notes: "",
    reminderDate: "",
  });

  // Pre-fill form if editing
  useEffect(() => {
    if (editingJob) {
      setFormData(editingJob);
    }
  }, [editingJob]);

  // Add saving state for better UX feedback
  const [saving, setSaving] = useState(false);

  // Support both input and select change events safely
  const handleFieldChange =
    (name: keyof Job) =>
    (
      e:
        | React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
        | SelectChangeEvent<string>
    ) => {
      const value = (e.target as HTMLInputElement).value;
      setFormData((prev) => ({ ...prev, [name]: value as any }));
    };

  // Add file upload state and preview
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  // File input change handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setScreenshot(file || null);
    if (file && file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setUploadProgress(0);

      if (editingJob?.id) {
        // Update job as JSON for now
        await API.put(`/jobs/${editingJob.id}`, formData, {
          headers: { Authorization: `Bearer ${token}` },
        });

        // Optional future: if screenshot, upload to `/jobs/:id/attachments`
        // if (screenshot) {
        //   const fd = new FormData()
        //   fd.append("screenshot", screenshot)
        //   await API.post(`/jobs/${editingJob.id}/attachments`, fd, {
        //     headers: { Authorization: `Bearer ${token}` },
        //     onUploadProgress: (e) => {
        //       if (e.total) setUploadProgress(Math.round((e.loaded * 100) / e.total))
        //     },
        //   })
        // }
      } else {
        // Create job with multipart so backend can receive the file
        const fd = new FormData();
        fd.append("company", formData.company);
        fd.append("position", formData.position);
        if (formData.appliedDate)
          fd.append("appliedDate", formData.appliedDate);
        fd.append("status", formData.status);
        if (formData.applicationSource)
          fd.append("applicationSource", String(formData.applicationSource));
        if (formData.notes) fd.append("notes", formData.notes);
        if (formData.reminderDate)
          fd.append("reminderDate", formData.reminderDate);
        if (screenshot) fd.append("screenshot", screenshot);

        await API.post("/jobs", fd, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
          onUploadProgress: (e) => {
            if (e.total)
              setUploadProgress(Math.round((e.loaded * 100) / e.total));
          },
        });
      }

      onSuccess();
      onClose?.();

      if (!editingJob) {
        setFormData({
          company: "",
          position: "",
          appliedDate: "",
          status: "applied",
          applicationSource: "Email",
          notes: "",
          reminderDate: "",
        });
        setScreenshot(null);
        setPreviewUrl(null);
        setUploadProgress(0);
      }
    } catch (error) {
      console.error("Error saving job:", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Paper sx={{ p: 3, maxWidth: 720, mx: "auto", mt: 4 }}>
      <Typography variant="h6" gutterBottom>
        {editingJob ? "Edit Job" : "Add New Job"}
      </Typography>

      <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1 }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            gap: 2,
          }}
        >
          <TextField
            label="Company"
            name="company"
            value={formData.company}
            onChange={handleFieldChange("company")}
            required
            fullWidth
          />
          <TextField
            label="Position"
            name="position"
            value={formData.position}
            onChange={handleFieldChange("position")}
            required
            fullWidth
          />
          <TextField
            label="Application Date"
            name="appliedDate"
            type="date"
            value={formData.appliedDate || ""}
            onChange={handleFieldChange("appliedDate")}
            InputLabelProps={{ shrink: true }}
            fullWidth
          />
          <TextField
            select
            label="Status"
            name="status"
            value={formData.status}
            onChange={handleFieldChange("status")}
            fullWidth
          >
            {statusOptions.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Application Source"
            name="applicationSource"
            value={formData.applicationSource || ""}
            onChange={handleFieldChange("applicationSource")}
            fullWidth
          >
            {sourceOptions.map((opt) => (
              <MenuItem key={opt} value={opt}>
                {opt}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Reminder Date"
            name="reminderDate"
            type="date"
            value={formData.reminderDate || ""}
            onChange={handleFieldChange("reminderDate")}
            InputLabelProps={{ shrink: true }}
            fullWidth
          />
        </Box>

        <Box sx={{ mt: 2 }}>
          <TextField
            label="Notes"
            name="notes"
            value={formData.notes || ""}
            onChange={handleFieldChange("notes")}
            multiline
            rows={3}
            fullWidth
          />
        </Box>

        <Box sx={{ mt: 2 }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Screenshot (optional)
          </Typography>
          <Button variant="outlined" component="label">
            Choose File
            <input
              type="file"
              hidden
              accept=".png,.jpg,.jpeg,.webp,.gif,.pdf"
              onChange={handleFileChange}
            />
          </Button>
          {screenshot ? (
            <Typography variant="caption" sx={{ display: "block", mt: 1 }}>
              Selected: {screenshot.name} ({Math.round(screenshot.size / 1024)}{" "}
              KB)
            </Typography>
          ) : (
            <Typography
              variant="caption"
              sx={{ display: "block", mt: 1, color: "text.secondary" }}
            >
              Accepted types: PNG, JPG, WEBP, GIF, PDF. Max ~5–10MB.
            </Typography>
          )}
          {previewUrl && (
            <Box sx={{ mt: 1 }}>
              <img
                src={previewUrl || "/placeholder.svg"}
                alt="Screenshot preview"
                style={{
                  maxWidth: 200,
                  height: "auto",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                }}
              />
            </Box>
          )}
          {saving && uploadProgress > 0 && uploadProgress < 100 && (
            <Box sx={{ mt: 1 }}>
              <LinearProgress variant="determinate" value={uploadProgress} />
            </Box>
          )}
        </Box>

        <Box
          sx={{ display: "flex", gap: 1, justifyContent: "flex-end", mt: 2 }}
        >
          {onClose && (
            <Button
              variant="outlined"
              color="inherit"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>
          )}
          <Button
            type="submit"
            color="primary"
            variant="contained"
            disabled={saving}
          >
            {saving
              ? editingJob
                ? "Updating..."
                : "Saving..."
              : editingJob
              ? "Update Job"
              : "Save Job"}
          </Button>
        </Box>
      </Box>
    </Paper>
  );
};

export default JobForm;
