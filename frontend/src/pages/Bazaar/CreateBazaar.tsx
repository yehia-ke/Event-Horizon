import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import PageContainer from "../EventsOffice/components/PageContainer";
import {
  Box,
  Card,
  CardContent,
  TextField,
  Chip,
  Stack,
  Typography,
  Divider,
  Alert,
  Snackbar,
  Button,
} from "@mui/material";
import Grid from '@mui/material/Grid2';

interface TokenPayload {
  id: string;
  role: string;
  exp: number;
}

export default function CreateBazaarPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [registrationDeadline, setRegistrationDeadline] = useState("");
  const [excludedUserTypes, setExcludedUserTypes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showSnack, setShowSnack] = useState(false);

  // 🔒 Only allow "events_office" role
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const decoded = jwtDecode<TokenPayload>(token);
      if (decoded.role !== "events_office") {
        alert("🚫 You are not authorized to access this page.");
        navigate("/");
      }
    } catch (err) {
      console.error("Token decoding failed:", err);
      navigate("/login");
    }
  }, [navigate]);

  // 📝 Handle form submit
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const token = localStorage.getItem("token");
    if (!token) {
      setError("You must be logged in.");
      return;
    }

    try {
      // Extract user ID from token
      const decoded = jwtDecode<TokenPayload>(token);
      
      const response = await fetch("http://localhost:4000/api/bazaars", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          startDate,
          endDate,
          location,
          description,
          registrationDeadline,
          ownerId: decoded.id,
          excludedUserTypes,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Error creating bazaar");
      }

      setSuccess("Bazaar created successfully");
      setShowSnack(true);
      setTimeout(() => navigate("/events-office"), 1000);
    } catch (err: unknown) {
      console.error(err);
      setError("Error creating bazaar. Please try again.");
      setShowSnack(true);
    }
  }

  return (
    <PageContainer
      title="Create Bazaar"
    >
      <Box sx={{ maxWidth: 1000, mx: 'auto' }}>
        <Card sx={{ backdropFilter: 'blur(10px)' }}>
          <CardContent>
            <form onSubmit={handleSubmit}>
              <Grid container spacing={3}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Bazaar Name"
                    fullWidth
                    required
                    value={name}
                    variant="outlined"
                    size="small"
                    onChange={(e) => setName(e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Location"
                    fullWidth
                    required
                    value={location}
                    variant="outlined"
                    size="small"
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    label="Start Date & Time"
                    type="datetime-local"
                    fullWidth
                    required
                    value={startDate}
                    InputLabelProps={{ shrink: true }}
                    size="small"
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    label="End Date & Time"
                    type="datetime-local"
                    fullWidth
                    required
                    value={endDate}
                    InputLabelProps={{ shrink: true }}
                    size="small"
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    label="Registration Deadline"
                    type="datetime-local"
                    fullWidth
                    required
                    value={registrationDeadline}
                    InputLabelProps={{ shrink: true }}
                    size="small"
                    onChange={(e) => setRegistrationDeadline(e.target.value)}
                  />
                </Grid>
                <Grid size={12}>
                  <TextField
                    label="Description"
                    fullWidth
                    required
                    multiline
                    maxRows={8}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe purpose, target audience, and special notes"
                    size="small"
                    sx={{
                      '& .MuiInputBase-root': {
                        minHeight: '150px',
                        alignItems: 'flex-start'
                      },
                      '& .MuiInputBase-input': {
                        position: 'relative !important',
                        display: 'block !important',
                        minHeight: '130px'
                      }
                    }}
                  />
                </Grid>
                
                <Grid size={12}>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="subtitle2" color="primary.light" gutterBottom>
                    Exclude User Types
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    Selected roles will not see this bazaar
                  </Typography>
                  <Stack direction="row" flexWrap="wrap" gap={1.2}>
                    {['student','staff','professor','ta','vendor','events_office','admin'].map(role => {
                      const selected = excludedUserTypes.includes(role);
                      return (
                        <Chip
                          key={role}
                          label={role}
                          color={selected ? 'secondary' : 'default'}
                          variant={selected ? 'filled' : 'outlined'}
                          onClick={() => {
                            setExcludedUserTypes(prev => prev.includes(role) ? prev.filter(r=>r!==role) : [...prev, role]);
                          }}
                          sx={{ borderRadius: 2 }}
                        />
                      );
                    })}
                  </Stack>
                </Grid>
                {error && (
                  <Grid size={12}>
                    <Alert severity="error" variant="outlined" sx={{ mt: 1 }}>{error}</Alert>
                  </Grid>
                )}
                {success && (
                  <Grid size={12}>
                    <Alert severity="success" variant="outlined" sx={{ mt: 1 }}>{success}</Alert>
                  </Grid>
                )}
                
                <Grid size={12} display="flex" justifyContent="flex-end" sx={{ mt: 1.5 }}>
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    sx={{ px: 5, py: 1.3, textTransform: 'none', fontWeight: 600, boxShadow: 4 }}
                  >
                    Create Bazaar
                  </Button>
                </Grid>
              </Grid>
            </form>
          </CardContent>
        </Card>
      </Box>
      <Snackbar
        open={showSnack}
        autoHideDuration={3000}
        onClose={() => setShowSnack(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        message={success ? success : error}
      />
    </PageContainer>
  );
}
