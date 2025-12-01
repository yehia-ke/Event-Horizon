import { useState } from "react";
import { useNavigate } from "react-router-dom";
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
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

interface Attendee {
  name: string;
  email: string;
  idDocument?: File | null;
}

interface VendorBoothApplyPageProps {
  onSuccess?: () => void;
}

export default function VendorBoothApplyPage({ onSuccess }: VendorBoothApplyPageProps) {
  const navigate = useNavigate();

  const [boothSize, setBoothSize] = useState("2x2");
  const [durationWeeks, setDurationWeeks] = useState(1);
  const [location, setLocation] = useState("");
  const [clickPosition, setClickPosition] = useState<{ x: number; y: number } | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([{ name: "", email: "", idDocument: null }]);
  const [specialRequirements, setSpecialRequirements] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [selectedBooth, setSelectedBooth] = useState<string | null>(null);

  const handleBoothClick = (boothId: string, x: number, y: number) => {
    setSelectedBooth(boothId);
    setClickPosition({ x, y });
    setLocation(boothId);
  };

  const handleAttendeeChange = (index: number, field: "name" | "email", value: string) => {
    const updated = [...attendees];
    updated[index][field] = value;
    setAttendees(updated);
  };

  const handleFileChange = (index: number, file: File | null) => {
    const updated = [...attendees];
    updated[index].idDocument = file;
    setAttendees(updated);
  };

  const addAttendee = () => {
    if (attendees.length < 5) setAttendees([...attendees, { name: "", email: "", idDocument: null }]);
  };

  const removeAttendee = (index: number) => {
    setAttendees(attendees.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setStatusMessage("❌ Please log in first.");
        setLoading(false);
        return;
      }

      // Validate required fields
      if (!location) {
        setStatusMessage("❌ Please select a booth location.");
        setLoading(false);
        return;
      }

      if (attendees.some(att => !att.name || !att.email)) {
        setStatusMessage("❌ Please fill in all attendee details.");
        setLoading(false);
        return;
      }

      // ✅ MANDATORY: Check that all attendees have uploaded ID documents
      const missingIds = attendees.filter(att => !att.idDocument);
      if (missingIds.length > 0) {
        setStatusMessage(`❌ All attendees must upload ID documents. Missing IDs for ${missingIds.length} attendee${missingIds.length > 1 ? 's' : ''}.`);
        setLoading(false);
        return;
      }

      // First, submit the application (without ID documents)
      const body = {
        eventType: "booth",
        boothSize,
        durationWeeks,
        location,
        attendees: attendees.map(att => ({ name: att.name, email: att.email })),
        specialRequirements,
        requestMessage: requestMessage,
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

      // Then, upload ID documents for each attendee who has one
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

      setStatusMessage("✅ Booth application submitted successfully!");
      
      // Call onSuccess callback if provided (for modal), otherwise navigate
      if (onSuccess) {
        setTimeout(() => onSuccess(), 1500);
      } else {
        setTimeout(() => navigate("/vendor"), 1500);
      }
    } catch (error) {
      console.error(error);
      if (error instanceof Error && error.message) {
        setStatusMessage(`❌ ${error.message}`);
      } else {
        setStatusMessage("❌ Something went wrong.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Stack spacing={3}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main', mb: 1 }}>
                  Platform Booth Application
                </Typography>
              </Box>

              <Alert severity="info" icon={<InfoOutlinedIcon />} sx={{ borderRadius: 2 }}>
                <Typography variant="body2">
                  <strong>Note:</strong> Your company information will be automatically included with this application. 
                  Please fill in the booth-specific details below.
                </Typography>
              </Alert>

              {statusMessage && (
                <Alert severity={statusMessage.includes('✅') ? 'success' : 'error'} sx={{ borderRadius: 2 }}>
                  {statusMessage}
                </Alert>
              )}

              <Box component="form" onSubmit={handleSubmit}>
                <Stack spacing={3}>

                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <FormControl fullWidth required>
                        <InputLabel>Booth Size</InputLabel>
                        <Select
                          value={boothSize}
                          onChange={(e) => setBoothSize(e.target.value)}
                          label="Booth Size"
                        >
                          <MenuItem value="2x2">2x2 meters</MenuItem>
                          <MenuItem value="4x4">4x4 meters</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid size={{ xs: 12, md: 6 }}>
                      <FormControl fullWidth required>
                        <InputLabel>Duration</InputLabel>
                        <Select
                          value={durationWeeks}
                          onChange={(e) => setDurationWeeks(Number(e.target.value))}
                          label="Duration"
                        >
                          {[1,2,3,4].map(w => <MenuItem key={w} value={w}>{w} week{w > 1 ? 's' : ''}</MenuItem>)}
                        </Select>
                      </FormControl>
                    </Grid>
                  </Grid>

     
                  <Box>
                    <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>
                      Booth Location *
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                      Click on the map to select your preferred booth location
                    </Typography>
                    <Paper
                      sx={{
                        p: 3,
                        bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(20, 15, 35, 0.4)' : 'rgba(248, 248, 248, 0.8)',
                        border: (theme) => `1px solid ${theme.palette.mode === 'dark' ? 'rgba(167, 139, 250, 0.15)' : 'rgba(124, 58, 237, 0.15)'}`,
                        borderRadius: 2,
                      }}
                    >
              <div 
                className="relative border-2 border-[#2563eb] rounded-lg overflow-hidden"
                style={{ 
                  background: `
                    linear-gradient(0deg, rgba(37, 99, 235, 0.1) 1px, transparent 1px),
                    linear-gradient(90deg, rgba(37, 99, 235, 0.1) 1px, transparent 1px),
                    linear-gradient(135deg, rgba(16, 185, 129, 0.05) 25%, transparent 25%),
                    linear-gradient(45deg, rgba(16, 185, 129, 0.05) 25%, transparent 25%),
                    #f8fafc
                  `,
                  backgroundSize: '40px 40px, 40px 40px, 80px 80px, 80px 80px',
                  backgroundPosition: '0 0, 0 0, 0 0, 40px 40px',
                  minHeight: '500px',
                  position: 'relative'
                }}
              >
                {/* Architect-style platform layout */}
                <svg 
                  width="100%" 
                  height="100%" 
                  viewBox="0 0 800 500" 
                  style={{ position: 'absolute', top: 0, left: 0 }}
                >
                  {/* Main platform outline */}
                  <rect x="100" y="100" width="600" height="300" fill="none" stroke="#1e40af" strokeWidth="3" strokeDasharray="10,5"/>
                  
                  {/* Entrance areas */}
                  <rect x="350" y="50" width="100" height="50" fill="rgba(59, 130, 246, 0.1)" stroke="#3b82f6" strokeWidth="2"/>
                  <text x="400" y="80" textAnchor="middle" fill="#1e40af" fontSize="14" fontFamily="monospace">ENTRANCE</text>
                  
                  {/* Stage/Main area */}
                  <rect x="150" y="150" width="200" height="100" fill="rgba(168, 85, 247, 0.1)" stroke="#a855f7" strokeWidth="2"/>
                  <text x="250" y="205" textAnchor="middle" fill="#7c3aed" fontSize="12" fontFamily="monospace">MAIN STAGE</text>
                  
                  {/* Food court */}
                  <rect x="450" y="150" width="200" height="100" fill="rgba(34, 197, 94, 0.1)" stroke="#22c55e" strokeWidth="2"/>
                  <text x="550" y="205" textAnchor="middle" fill="#16a34a" fontSize="12" fontFamily="monospace">FOOD COURT</text>
                  
                  {/* Booth zones grid - now clickable */}
                  {Array.from({length: 6}, (_, i) => Array.from({length: 4}, (_, j) => {
                    const boothId = `${String.fromCharCode(65 + i)}${j + 1}`;
                    const x = 200 + i * 60;
                    const y = 280 + j * 30;
                    const centerX = x + 25;
                    const centerY = y + 12.5;
                    const isSelected = selectedBooth === boothId;
                    
                    return (
                      <g key={boothId}>
                        <rect 
                          x={x} 
                          y={y} 
                          width="50" 
                          height="25" 
                          fill={isSelected ? "rgba(34, 197, 94, 0.3)" : "rgba(249, 115, 22, 0.05)"} 
                          stroke={isSelected ? "#22c55e" : "#f97316"} 
                          strokeWidth={isSelected ? "3" : "1"}
                          strokeDasharray={isSelected ? "none" : "2,2"}
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleBoothClick(boothId, centerX, centerY)}
                        />
                        <rect 
                          x={x} 
                          y={y} 
                          width="50" 
                          height="25" 
                          fill="transparent"
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleBoothClick(boothId, centerX, centerY)}
                        >
                          <title>Click to select Booth {boothId}</title>
                        </rect>
                        <text 
                          x={centerX} 
                          y={centerY + 3} 
                          textAnchor="middle" 
                          fill={isSelected ? "#16a34a" : "#ea580c"} 
                          fontSize="8" 
                          fontFamily="monospace"
                          fontWeight={isSelected ? "bold" : "normal"}
                          style={{ pointerEvents: 'none' }}
                        >
                          {boothId}
                        </text>
                      </g>
                    );
                  }))}
                  
                  {/* Utilities */}
                  <circle cx="120" cy="350" r="15" fill="rgba(239, 68, 68, 0.1)" stroke="#ef4444" strokeWidth="2"/>
                  <text x="120" y="355" textAnchor="middle" fill="#dc2626" fontSize="10" fontFamily="monospace">⚡</text>
                  
                  <circle cx="680" cy="350" r="15" fill="rgba(59, 130, 246, 0.1)" stroke="#3b82f6" strokeWidth="2"/>
                  <text x="680" y="355" textAnchor="middle" fill="#1d4ed8" fontSize="10" fontFamily="monospace">💧</text>
                  
                  {/* Walkways */}
                  <line x1="100" y1="250" x2="700" y2="250" stroke="#6b7280" strokeWidth="2" strokeDasharray="5,5"/>
                  <line x1="400" y1="100" x2="400" y2="400" stroke="#6b7280" strokeWidth="2" strokeDasharray="5,5"/>
                  
                  {/* Legend */}
                  <g transform="translate(20, 420)">
                    <text x="0" y="0" fill="#374151" fontSize="10" fontFamily="monospace" fontWeight="bold">LEGEND:</text>
                    <rect x="0" y="10" width="15" height="10" fill="rgba(249, 115, 22, 0.1)" stroke="#f97316"/>
                    <text x="20" y="18" fill="#374151" fontSize="9" fontFamily="monospace">Available Booth</text>
                    <rect x="0" y="25" width="15" height="10" fill="rgba(34, 197, 94, 0.3)" stroke="#22c55e" strokeWidth="2"/>
                    <text x="20" y="33" fill="#374151" fontSize="9" fontFamily="monospace">Selected Booth</text>
                    <line x1="0" y1="40" x2="15" y2="40" stroke="#6b7280" strokeDasharray="3,3"/>
                    <text x="20" y="43" fill="#374151" fontSize="9" fontFamily="monospace">Walkway</text>
                  </g>
                </svg>
                
                {/* Marker for selected position */}
                {clickPosition && (
                  <div
                    className="absolute w-6 h-6 -ml-3 -mt-3 pointer-events-none"
                    style={{ 
                      left: `${clickPosition.x}px`, 
                      top: `${clickPosition.y}px` 
                    }}
                  >
                    <div className="relative w-full h-full">
                      <div className="absolute inset-0 bg-[#a78bfa] rounded-full animate-ping opacity-75"></div>
                      <div className="absolute inset-0 bg-[#a78bfa] rounded-full border-2 border-white"></div>
                    </div>
                  </div>
                )}
              </div>
              
                      {location && (
                        <Alert severity="success" icon={<CheckCircleIcon />} sx={{ mt: 2 }}>
                          <Typography variant="body2">
                            Selected Booth: <strong>{location}</strong>
                          </Typography>
                          <Button
                            size="small"
                            onClick={() => {
                              setLocation("");
                              setSelectedBooth(null);
                              setClickPosition(null);
                            }}
                            sx={{ mt: 1, textTransform: 'none' }}
                          >
                            Clear Selection
                          </Button>
                        </Alert>
                      )}
                      
                      {!location && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 2, textAlign: 'center' }}>
                          Click on any booth (A1, B2, etc.) to select your preferred location
                        </Typography>
                      )}
                    </Paper>
                  </Box>

                  <Box>
                    <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>
                      Attendees * (Max 5 people)
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                      Provide name, email, and upload ID documents for each attendee. <Typography component="span" color="error.main" sx={{ fontWeight: 600 }}>ID documents are REQUIRED before payment.</Typography>
                    </Typography>
                    <Stack spacing={2}>
                      {attendees.map((att, i) => (
                        <Paper
                          key={i}
                          sx={{
                            p: 2.5,
                            bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(20, 15, 35, 0.4)' : 'rgba(248, 248, 248, 0.8)',
                            border: (theme) => `1px solid ${theme.palette.mode === 'dark' ? 'rgba(167, 139, 250, 0.15)' : 'rgba(124, 58, 237, 0.15)'}`,
                            borderRadius: 2,
                          }}
                        >
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                              Attendee {i + 1}
                            </Typography>
                            {i > 0 && (
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => removeAttendee(i)}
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
                                  value={att.name}
                                  onChange={(e) => handleAttendeeChange(i, "name", e.target.value)}
                                  size="small"
                                />
                              </Grid>
                              <Grid size={{ xs: 12, md: 6 }}>
                                <TextField
                                  fullWidth
                                  required
                                  type="email"
                                  label="Email Address"
                                  value={att.email}
                                  onChange={(e) => handleAttendeeChange(i, "email", e.target.value)}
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
                                {att.idDocument ? att.idDocument.name : 'Choose file...'}
                                <input
                                  type="file"
                                  hidden
                                  accept=".jpg,.jpeg,.png,.pdf"
                                  onChange={(e) => handleFileChange(i, e.target.files?.[0] || null)}
                                />
                              </Button>
                              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                Accepted formats: JPG, PNG, PDF (Max 5MB)
                              </Typography>
                              {att.idDocument && (
                                <Alert severity="success" icon={<CheckCircleIcon fontSize="small" />} sx={{ mt: 1, py: 0 }}>
                                  <Typography variant="caption">{att.idDocument.name}</Typography>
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
                    rows={3}
                    label="Special Requirements (optional)"
                    value={specialRequirements}
                    onChange={(e) => setSpecialRequirements(e.target.value)}
                    placeholder="Any special setup requirements, equipment needs, etc."
                  />

                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Message (optional)"
                    value={requestMessage}
                    onChange={(e) => setRequestMessage(e.target.value)}
                    placeholder="Additional message or information for the events office"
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
                      {loading ? "Submitting..." : "Submit Booth Application"}
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => onSuccess ? onSuccess() : navigate(-1)}
                      sx={{ py: 1.5, minWidth: 120 }}
                    >
                      Cancel
                    </Button>
                  </Stack>
                </Stack>
              </Box>
            </Stack>
    </Box>
  );
}
