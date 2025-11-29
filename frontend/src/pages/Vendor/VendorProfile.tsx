import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getCurrentUser,
  updateUserProfile,
} from '../../api/user';
import PageContainer from './components/PageContainer';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';

interface UserProfile {
  _id: string;
  email: string;
  role: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  gucId?: string;
  studentOrStaffId?: string;
  department?: string;
  companyName?: string;
  wallet?: number;
  createdAt?: string;
}

const glassCardSx = {
  backdropFilter: 'blur(16px)',
  background: (theme: any) =>
    theme.palette.mode === 'dark'
      ? 'rgba(30, 20, 50, 0.45)'
      : 'rgba(255, 255, 255, 0.85)',
  border: (theme: any) =>
    `1px solid ${theme.palette.mode === 'dark' ? 'rgba(167, 139, 250, 0.25)' : 'rgba(124, 58, 237, 0.25)'}`,
  borderRadius: 3,
  boxShadow: (theme: any) =>
    theme.palette.mode === 'dark'
      ? '0 12px 48px rgba(0,0,0,0.45)'
      : '0 12px 32px rgba(124,58,237,0.18)',
  position: 'relative',
  overflow: 'hidden',
};

export default function VendorProfile() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [department, setDepartment] = useState('');
  const [gucId, setGucId] = useState('');
  const [companyName, setCompanyName] = useState('');

  useEffect(() => {
    void fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      setLoading(true);
      const userData = await getCurrentUser();
      if (!userData) {
        setError('Failed to load profile');
        return;
      }
      setUser(userData as UserProfile);
      setFirstName(userData.firstName || '');
      setLastName(userData.lastName || '');
      setDepartment(userData.department || '');
      setGucId(userData.gucId || userData.studentOrStaffId || '');
      setCompanyName(userData.companyName || '');
    } catch (err) {
      setError('Failed to load profile');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const hasEditableFields = (_u: UserProfile | null) => true; // Always allow edit button

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);
      const updates: Record<string, string> = {};
      if (user) {
        if (firstName) updates.firstName = firstName;
        if (lastName) updates.lastName = lastName;
        if (companyName && user.role === 'vendor') updates.companyName = companyName;
        if (department && (user.role === 'staff' || user.role === 'professor' || user.role === 'ta')) {
          updates.department = department;
        }
        if (gucId && (user.role === 'student' || user.role === 'staff' || user.role === 'ta' || user.role === 'professor')) {
          updates.gucId = gucId;
        }
      }
      if (Object.keys(updates).length === 0) {
        setEditing(false);
        setSuccess('No changes to save');
        return;
      }
      await updateUserProfile(updates);
      setSuccess('Profile updated successfully!');
      setEditing(false);
      await fetchUserProfile();
    } catch (err: any) {
      setError(err?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (!user) return;
    setFirstName(user.firstName || '');
    setLastName(user.lastName || '');
    setDepartment(user.department || '');
    setGucId(user.gucId || user.studentOrStaffId || '');
    setCompanyName(user.companyName || '');
    setEditing(false);
    setError(null);
    setSuccess(null);
  };

  const getDisplayName = () => {
    if (user?.firstName && user?.lastName) return `${user.firstName} ${user.lastName}`;
    if (user?.name) return user.name;
    if (user?.companyName) return user.companyName;
    return user?.email || 'User';
  };

  const getRoleName = (role: string) => {
    const roleMap: Record<string, string> = {
      student: 'Student',
      staff: 'Staff',
      professor: 'Professor',
      ta: 'Teaching Assistant',
      admin: 'Administrator',
      events_office: 'Events Office',
      vendor: 'Vendor',
    };
    return roleMap[role] || role;
  };

  if (loading) {
    return (
      <PageContainer title="Profile" breadcrumbs={[{ title: 'Dashboard', path: '/vendor' }, { title: 'Profile' }]}> 
        <Alert severity="info">Loading profile...</Alert>
      </PageContainer>
    );
  }

  if (!user) {
    return (
      <PageContainer title="Profile" breadcrumbs={[{ title: 'Dashboard', path: '/vendor' }, { title: 'Profile' }]}> 
        <Alert severity="error">Failed to load profile.</Alert>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      title="Profile"
      breadcrumbs={[{ title: 'Dashboard', path: '/vendor' }, { title: 'Profile' }]}
      actions={<Button onClick={() => navigate('/vendor')} variant="outlined">Back</Button>}
    >
      <Stack spacing={3}>
        {success && <Alert severity="success">{success}</Alert>}
        {error && <Alert severity="error">{error}</Alert>}
        <Card sx={glassCardSx}>
          <CardContent>
            <Stack spacing={4}>
              {/* Header */}
              <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" spacing={2}>
                <Stack direction="row" spacing={2} alignItems="center">
                  <Avatar
                    sx={{
                      width: 72,
                      height: 72,
                      fontSize: 32,
                      fontWeight: 600,
                      background: (theme) => `linear-gradient(135deg, ${theme.palette.primary.light}, ${theme.palette.primary.main})`,
                      border: (theme) => `2px solid ${theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.6)'}`,
                    }}
                  >
                    {getDisplayName().charAt(0).toUpperCase()}
                  </Avatar>
                  <Box>
                    <Typography variant="h5" fontWeight={600}>{getDisplayName()}</Typography>
                    <Typography variant="subtitle2" color="primary">{getRoleName(user.role)}</Typography>
                  </Box>
                </Stack>
                {hasEditableFields(user) && !editing && (
                  <Button variant="contained" onClick={() => setEditing(true)}>Edit Profile</Button>
                )}
              </Stack>
              <Divider />
              <GridFields
                user={user}
                editing={editing}
                firstName={firstName}
                lastName={lastName}
                companyName={companyName}
                department={department}
                gucId={gucId}
                setFirstName={setFirstName}
                setLastName={setLastName}
                setCompanyName={setCompanyName}
                setDepartment={setDepartment}
                setGucId={setGucId}
              />
              {editing && (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Button
                    fullWidth
                    variant="contained"
                    disabled={saving}
                    onClick={handleSave}
                  >
                    {saving ? 'Saving…' : 'Save Changes'}
                  </Button>
                  <Button fullWidth variant="outlined" disabled={saving} onClick={handleCancel}>Cancel</Button>
                </Stack>
              )}
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </PageContainer>
  );
}

interface GridFieldsProps {
  user: UserProfile;
  editing: boolean;
  firstName: string;
  lastName: string;
  companyName: string;
  department: string;
  gucId: string;
  setFirstName: (v: string) => void;
  setLastName: (v: string) => void;
  setCompanyName: (v: string) => void;
  setDepartment: (v: string) => void;
  setGucId: (v: string) => void;
}

function GridFields(props: GridFieldsProps) {
  const { user, editing, firstName, lastName, companyName, department, gucId, setFirstName, setLastName, setCompanyName, setDepartment, setGucId } = props;
  const canEdit = editing; // Allow editing for all roles now
  return (
    <Stack spacing={3}>
      {/* Email */}
      <TextField
        label="Email"
        value={user.email}
        disabled
        helperText="Email cannot be changed"
        fullWidth
      />
      {/* Role */}
      <TextField label="Role" value={user.role} disabled fullWidth />
      <TextField
        label="First Name"
        value={firstName}
        onChange={(e) => setFirstName(e.target.value)}
        disabled={!canEdit}
        fullWidth
      />
      <TextField
        label="Last Name"
        value={lastName}
        onChange={(e) => setLastName(e.target.value)}
        disabled={!canEdit}
        fullWidth
      />
      {user.role === 'vendor' && (
        <TextField
          label="Company Name"
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
          disabled={!canEdit}
          fullWidth
        />
      )}
      {(user.role === 'student' || user.role === 'staff' || user.role === 'ta' || user.role === 'professor') && (
        <TextField
          label="GUC ID"
          value={gucId}
          onChange={(e) => setGucId(e.target.value)}
          disabled={!canEdit}
          fullWidth
        />
      )}
      {(user.role === 'staff' || user.role === 'professor' || user.role === 'ta') && (
        <TextField
          label="Department"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          disabled={!canEdit}
          fullWidth
        />
      )}
      {typeof user.wallet === 'number' && (
        <TextField
          label="Wallet Balance"
          value={`$${user.wallet.toFixed(2)}`}
          disabled
          fullWidth
        />
      )}
      {user.createdAt && (
        <TextField
          label="Member Since"
          value={new Date(user.createdAt).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
          disabled
          fullWidth
        />
      )}
    </Stack>
  );
}
