import { useParams, useNavigate } from "react-router-dom";
import { useState } from "react";
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid2';
import { alpha } from '@mui/material/styles';
import DeleteIcon from '@mui/icons-material/Delete';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

export default function VendorApplyPage() {
  const { bazaarId } = useParams(); // The event (bazaar) ID from the URL
  const navigate = useNavigate();

  const [boothSize, setBoothSize] = useState("2x2");
  const [specialRequirements, setSpecialRequirements] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [attendees, setAttendees] = useState<Array<{ name: string; email: string; idDocument?: File | null }>>([
    { name: "", email: "", idDocument: null }
  ]);

  const addAttendee = () => {
    if (attendees.length < 5) {
      setAttendees([...attendees, { name: "", email: "", idDocument: null }]);
    }
  };

  const removeAttendee = (index: number) => {
    if (attendees.length > 1) {
      setAttendees(attendees.filter((_, i) => i !== index));
    }
  };

  const updateAttendee = (index: number, field: "name" | "email", value: string) => {
    const updatedAttendees = [...attendees];
    updatedAttendees[index][field] = value;
    setAttendees(updatedAttendees);
  };

  const handleFileChange = (index: number, file: File | null) => {
    const updatedAttendees = [...attendees];
    updatedAttendees[index].idDocument = file;
    setAttendees(updatedAttendees);
  };

  async function handleSubmit(e: React.FormEvent) {
  e.preventDefault();
  setLoading(true);

  try {
    const token = localStorage.getItem("token");
    if (!token) {
      setMessage("❌ Please log in first.");
      setLoading(false);
      return;
    }

    if (!bazaarId) {
      setMessage("❌ Bazaar ID missing.");
      setLoading(false);
      return;
    }

    // ✅ Validate that all attendees have uploaded ID documents
    const missingIds = attendees.filter(att => !att.idDocument);
    if (missingIds.length > 0) {
      setMessage(`❌ All attendees must upload ID documents. Missing IDs for ${missingIds.length} attendee${missingIds.length > 1 ? 's' : ''}.`);
      setLoading(false);
      return;
    }

    // Construct request body (without ID documents)
    const body = {
      eventId: bazaarId,
      eventType: "bazaar",
      boothSize,
      specialRequirements,
      requestMessage: message,
      attendees: attendees.map(att => ({ name: att.name, email: att.email })),
    };

    const response = await fetch('http://localhost:4000/api/vendors/apply', {
      method: "POST",
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to submit application');
    }

    const applicationData = await response.json();
    const applicationId = applicationData._id;

    // Upload ID documents for each attendee who has one
    for (let i = 0; i < attendees.length; i++) {
      const attendee = attendees[i];
      if (attendee.idDocument) {
        const formData = new FormData();
        formData.append('idDocument', attendee.idDocument);
        formData.append('attendeeIndex', i.toString());

        const uploadResponse = await fetch(`http://localhost:4000/api/vendors/applications/${applicationId}/attendee-id`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData,
        });

        if (!uploadResponse.ok) {
          console.error(`Failed to upload ID for attendee ${i + 1}`);
        }
      }
    }

    setMessage("✅ Application submitted successfully!");
    setTimeout(() => navigate("/vendor"), 1500);
  } catch (error) {
    console.error(error);
    // Handle specific error messages from the backend
    if (error instanceof Error && error.message) {
      setMessage(`❌ ${error.message}`);
    } else {
      setMessage("❌ Something went wrong.");
    }
  } finally {
    setLoading(false);
  }
}

  return (
    <Box sx={{ minHeight: '100vh', p: 3 }}>
      <Box sx={{ maxWidth: 800, mx: 'auto' }}>
        <Card
          sx={{
            backdropFilter: 'blur(16px)',
            background: (theme) => theme.palette.mode === 'dark'
              ? 'rgba(30, 20, 50, 0.45)'
              : 'rgba(255, 255, 255, 0.85)',
            border: (theme) => `1px solid ${theme.palette.mode === 'dark'
              ? 'rgba(167, 139, 250, 0.25)'
              : 'rgba(124, 58, 237, 0.2)'}`,
            borderRadius: 3,
            boxShadow: (theme) => theme.palette.mode === 'dark'
              ? '0 8px 32px rgba(0,0,0,0.45)'
              : '0 8px 32px rgba(124,58,237,0.12)',
          }}
        >
          <CardContent sx={{ p: 4 }}>
            <Stack spacing={3}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main', mb: 1 }}>
                  📝 Apply to Join Bazaar
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Required: Attendees list and booth size. Your vendor information will be automatically included.
                </Typography>
              </Box>

              {message && (
                <Alert severity={message.includes('✅') ? 'success' : 'error'} sx={{ borderRadius: 2 }}>
                  {message}
                </Alert>
              )}

              <Box component="form" onSubmit={handleSubmit}>
                <Stack spacing={3}>

                  <FormControl fullWidth required>
                    <InputLabel>Booth Size</InputLabel>
                    <Select
                      value={boothSize}
                      onChange={(e) => setBoothSize(e.target.value)}
                      label="Booth Size"
                    >
                      <MenuItem value="2x2">2x2</MenuItem>
                      <MenuItem value="4x4">4x4</MenuItem>
                    </Select>
                  </FormControl>

                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    label="Special Requirements (optional)"
                    value={specialRequirements}
                    onChange={(e) => setSpecialRequirements(e.target.value)}
                    sx={{
                      '& .MuiInputBase-root': {
                        minHeight: '120px',
                        alignItems: 'flex-start'
                      },
                      '& .MuiInputBase-input': {
                        position: 'relative !important',
                        display: 'block !important',
                        minHeight: '100px'
                      }
                    }}
                  />

                  <Box>
                    <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>
                      Attendees * (Max 5 people)
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                      Provide name, email, and upload ID documents for each attendee. <Typography component="span" color="error.main" sx={{ fontWeight: 600 }}>ID documents are REQUIRED before payment.</Typography>
                    </Typography>
                    <Stack spacing={2}>
                      {attendees.map((attendee, index) => (
                        <Paper
                          key={index}
                          sx={{
                            p: 2.5,
                            bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(20, 15, 35, 0.4)' : 'rgba(248, 248, 248, 0.8)',
                            border: (theme) => `1px solid ${theme.palette.mode === 'dark' ? 'rgba(167, 139, 250, 0.15)' : 'rgba(124, 58, 237, 0.15)'}`,
                            borderRadius: 2,
                          }}
                        >
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                              Attendee {index + 1}
                            </Typography>
                            {attendees.length > 1 && (
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => removeAttendee(index)}
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            )}
                          </Box>
                          <Stack spacing={2}>
                            <Grid container spacing={2}>
                              <Grid size={{ xs: 12, md: 6 }}>
                                <TextField
                                  fullWidth
                                  required
                                  label="Full Name"
                                  value={attendee.name}
                                  onChange={(e) => updateAttendee(index, "name", e.target.value)}
                                  size="small"
                                />
                              </Grid>
                              <Grid size={{ xs: 12, md: 6 }}>
                                <TextField
                                  fullWidth
                                  required
                                  type="email"
                                  label="Email Address"
                                  value={attendee.email}
                                  onChange={(e) => updateAttendee(index, "email", e.target.value)}
                                  size="small"
                                />
                              </Grid>
                            </Grid>
                            <Box>
                              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                                ID Document <Typography component="span" color="error.main">*</Typography> (Required before payment)
                              </Typography>
                              <Button
                                variant="outlined"
                                component="label"
                                startIcon={<UploadFileIcon />}
                                fullWidth
                                sx={{ textTransform: 'none', justifyContent: 'flex-start' }}
                              >
                                {attendee.idDocument ? attendee.idDocument.name : 'Choose file...'}
                                <input
                                  type="file"
                                  hidden
                                  accept=".jpg,.jpeg,.png,.pdf"
                                  onChange={(e) => handleFileChange(index, e.target.files?.[0] || null)}
                                />
                              </Button>
                              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                Accepted formats: JPG, PNG, PDF (Max 5MB)
                              </Typography>
                              {attendee.idDocument && (
                                <Alert severity="success" icon={<CheckCircleIcon fontSize="small" />} sx={{ mt: 1, py: 0 }}>
                                  <Typography variant="caption">{attendee.idDocument.name}</Typography>
                                </Alert>
                              )}
                            </Box>
                          </Stack>
                        </Paper>
                      ))}
                      {attendees.length < 5 && (
                        <Button
                          variant="outlined"
                          startIcon={<PersonAddIcon />}
                          onClick={addAttendee}
                          sx={{ textTransform: 'none' }}
                        >
                          Add Another Attendee
                        </Button>
                      )}
                    </Stack>
                  </Box>

                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    label="Message (optional)"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    sx={{
                      '& .MuiInputBase-root': {
                        minHeight: '120px',
                        alignItems: 'flex-start'
                      },
                      '& .MuiInputBase-input': {
                        position: 'relative !important',
                        display: 'block !important',
                        minHeight: '100px'
                      }
                    }}
                  />

                  <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
                    <Button
                      fullWidth
                      variant="contained"
                      type="submit"
                      disabled={loading}
                      sx={{
                        py: 1.5,
                        fontWeight: 600,
                        background: (theme) => theme.palette.mode === 'dark'
                          ? `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`
                          : `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.8)}, ${alpha(theme.palette.primary.dark, 0.9)})`,
                        boxShadow: 'none',
                        border: 'none',
                        '&:hover': {
                          boxShadow: (theme) => `0 4px 16px ${alpha(theme.palette.primary.main, 0.4)}`,
                        },
                      }}
                    >
                      {loading ? "Submitting..." : "Submit Application"}
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => navigate(-1)}
                      sx={{ py: 1.5, minWidth: 120 }}
                    >
                      Cancel
                    </Button>
                  </Stack>
                </Stack>
              </Box>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}
