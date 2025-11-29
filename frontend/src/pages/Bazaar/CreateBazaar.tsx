import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import PageContainer from "../EventsOffice/components/PageContainer";
import {
  Card,
  CardHeader,
  CardContent,
  TextField,
  Grid,
  Chip,
  Stack,
  Typography,
  Divider,
  Alert,
  Snackbar,
  Button,
  Tooltip,
} from "@mui/material";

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
      breadcrumbs={[{ title: "Dashboard", href: "/events-office" }, { title: "Bazaars" }, { title: "Create" }]}
    >
      <Card sx={{ maxWidth: 1000, mx: 'auto', bgcolor: 'rgba(26,22,41,0.85)', border: '1px solid #33264d', boxShadow: 8, backdropFilter: 'blur(10px)', p: 0 }}>
        <CardHeader
          sx={{ pb: 1.5, px: 3, pt: 2 }}
          title={<Typography variant="h5" fontWeight={600} color="primary.light">Bazaar Details</Typography>}
          subheader={<Typography variant="body2" color="text.secondary">Publish a bazaar with scheduling, visibility controls and audience exclusions.</Typography>}
        />
        <Divider />
        <CardContent sx={{ px: 3, pb: 3, pt: 2 }}>
          <form onSubmit={handleSubmit}>
            <Grid container spacing={4}>
              <Grid item xs={12} md={6}>
                <TextField
                  label="Bazaar Name"
                  fullWidth
                  required
                  value={name}
                  variant="outlined"
                  onChange={(e) => setName(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  label="Location"
                  fullWidth
                  required
                  value={location}
                  variant="outlined"
                  onChange={(e) => setLocation(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  label="Start Date & Time"
                  type="datetime-local"
                  fullWidth
                  required
                  value={startDate}
                  InputLabelProps={{ shrink: true }}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  label="End Date & Time"
                  type="datetime-local"
                  fullWidth
                  required
                  value={endDate}
                  InputLabelProps={{ shrink: true }}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  label="Registration Deadline"
                  type="datetime-local"
                  fullWidth
                  required
                  value={registrationDeadline}
                  InputLabelProps={{ shrink: true }}
                  onChange={(e) => setRegistrationDeadline(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  label="Description"
                  fullWidth
                  multiline
                  minRows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe purpose, target audience, and special notes"
                />
              </Grid>
              <Grid item xs={12}>
                <Stack spacing={1.2}>
                  <Typography variant="subtitle2" color="primary.light">Exclude User Types</Typography>
                  <Typography variant="caption" color="text.secondary">Selected roles will NOT see this bazaar.</Typography>
                  <Stack direction="row" flexWrap="wrap" gap={1.2} sx={{ mt: 0.5 }}>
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
                          onDelete={selected ? () => setExcludedUserTypes(prev => prev.filter(r=>r!==role)) : undefined}
                          deleteIcon={selected ? <span style={{ fontSize: 12 }}>✕</span> : undefined}
                          sx={{ borderRadius: 2, px: 0.5 }}
                        />
                      );
                    })}
                  </Stack>
                </Stack>
              </Grid>
              {error && (
                <Grid item xs={12}>
                  <Alert severity="error" variant="outlined" sx={{ mt: 1 }}>{error}</Alert>
                </Grid>
              )}
              {success && (
                <Grid item xs={12}>
                  <Alert severity="success" variant="outlined" sx={{ mt: 1 }}>{success}</Alert>
                </Grid>
              )}
              <Grid item xs={12} display="flex" justifyContent="flex-end" sx={{ mt: 1.5 }}>
                <Tooltip title="Publish bazaar to events office dashboard">
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    size="large"
                    sx={{ px: 5, py: 1.3, borderRadius: 3, textTransform: 'none', fontWeight: 600, boxShadow: 4, mb: 2 }}
                  >
                    Create Bazaar
                  </Button>
                </Tooltip>
              </Grid>
            </Grid>
          </form>
        </CardContent>
      </Card>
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
