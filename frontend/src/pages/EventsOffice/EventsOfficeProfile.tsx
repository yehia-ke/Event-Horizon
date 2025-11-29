import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentUser, updateUserProfile } from '../../api/user';
import PageContainer from '../Vendor/components/PageContainer';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Divider from '@mui/material/Divider';

interface UserProfile {
  _id: string;
  email: string;
  role: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  department?: string;
  wallet?: number;
  createdAt?: string;
}

const glassCardSx = {
  backdropFilter: 'blur(16px)',
  background: (theme: any) => theme.palette.mode === 'dark' ? 'rgba(30,20,50,0.45)' : 'rgba(255,255,255,0.85)',
  border: (theme: any) => `1px solid ${theme.palette.mode === 'dark' ? 'rgba(167,139,250,0.25)' : 'rgba(124,58,237,0.25)'}`,
  borderRadius: 3,
  boxShadow: (theme: any) => theme.palette.mode === 'dark' ? '0 12px 48px rgba(0,0,0,0.45)' : '0 12px 32px rgba(124,58,237,0.18)',
  position: 'relative',
  overflow: 'hidden',
};

export default function EventsOfficeProfile() {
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

  useEffect(() => { void fetchUser(); }, []);

  async function fetchUser() {
    try {
      setLoading(true);
      const data = await getCurrentUser();
      if (!data) { setError('Failed to load profile'); return; }
      setUser(data as UserProfile);
      setFirstName(data.firstName || '');
      setLastName(data.lastName || '');
      setDepartment(data.department || '');
    } catch (e) {
      setError('Failed to load profile');
      console.error(e);
    } finally { setLoading(false); }
  }

  function getDisplayName() {
    if (firstName || lastName) return `${firstName} ${lastName}`.trim() || user?.email || 'User';
    if (user?.name) return user.name;
    return user?.email || 'User';
  }

  function getRoleName(role: string) {
    const map: Record<string,string> = {
      events_office: 'Events Office',
      admin: 'Administrator',
      staff: 'Staff',
      student: 'Student',
      professor: 'Professor',
      ta: 'Teaching Assistant',
      vendor: 'Vendor',
    }; return map[role] || role;
  }

  async function handleSave() {
    try {
      setSaving(true); setError(null); setSuccess(null);
      const updates: Record<string,string> = {};
      if (firstName) updates.firstName = firstName;
      if (lastName) updates.lastName = lastName;
      if (department) updates.department = department;
      if (Object.keys(updates).length === 0) { setSuccess('No changes to save'); setEditing(false); return; }
      await updateUserProfile(updates);
      setSuccess('Profile updated successfully!');
      setEditing(false);
      await fetchUser();
    } catch (e:any) {
      setError(e?.message || 'Failed to update profile');
    } finally { setSaving(false); }
  }

  function handleCancel() {
    if (!user) return;
    setFirstName(user.firstName || '');
    setLastName(user.lastName || '');
    setDepartment(user.department || '');
    setEditing(false); setError(null); setSuccess(null);
  }

  if (loading) {
    return <PageContainer title="Profile" breadcrumbs={[{ title: 'Dashboard', path: '/events-office' }, { title: 'Profile' }]}><Alert severity="info">Loading profile...</Alert></PageContainer>;
  }
  if (!user) {
    return <PageContainer title="Profile" breadcrumbs={[{ title: 'Dashboard', path: '/events-office' }, { title: 'Profile' }]}><Alert severity="error">Failed to load profile.</Alert></PageContainer>;
  }

  return (
    <PageContainer
      title="Profile"
      breadcrumbs={[{ title: 'Dashboard', path: '/events-office' }, { title: 'Profile' }]}
      actions={<Button variant="outlined" onClick={() => navigate('/events-office')}>Back</Button>}
    >
      <Stack spacing={3}>
        {success && <Alert severity="success">{success}</Alert>}
        {error && <Alert severity="error">{error}</Alert>}
        <Card sx={glassCardSx}>
          <CardContent>
            <Stack spacing={4}>
              <Stack direction={{ xs:'column', sm:'row' }} alignItems={{ xs:'flex-start', sm:'center' }} justifyContent="space-between" spacing={2}>
                <Stack direction="row" spacing={2} alignItems="center">
                  <Avatar sx={{ width:72, height:72, fontSize:32, fontWeight:600, background:(theme)=>`linear-gradient(135deg, ${theme.palette.primary.light}, ${theme.palette.primary.main})`, border:(theme)=>`2px solid ${theme.palette.mode==='dark'?'rgba(255,255,255,0.15)':'rgba(255,255,255,0.6)'}` }}>
                    {getDisplayName().charAt(0).toUpperCase()}
                  </Avatar>
                  <Stack>
                    <Typography variant="h5" fontWeight={600}>{getDisplayName()}</Typography>
                    <Typography variant="subtitle2" color="primary">{getRoleName(user.role)}</Typography>
                  </Stack>
                </Stack>
                {!editing && <Button variant="contained" onClick={() => setEditing(true)}>Edit Profile</Button>}
              </Stack>
              <Divider />
              <Stack spacing={3}>
                <TextField label="Email" value={user.email} disabled helperText="Email cannot be changed" fullWidth />
                <TextField label="Role" value={getRoleName(user.role)} disabled fullWidth />
                <TextField label="First Name" value={firstName} onChange={(e)=>setFirstName(e.target.value)} disabled={!editing} fullWidth />
                <TextField label="Last Name" value={lastName} onChange={(e)=>setLastName(e.target.value)} disabled={!editing} fullWidth />
                <TextField label="Department" value={department} onChange={(e)=>setDepartment(e.target.value)} disabled={!editing} fullWidth />
                {typeof user.wallet === 'number' && <TextField label="Wallet Balance" value={`$${user.wallet.toFixed(2)}`} disabled fullWidth />}
                {user.createdAt && <TextField label="Member Since" value={new Date(user.createdAt).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'})} disabled fullWidth />}
              </Stack>
              {editing && (
                <Stack direction={{ xs:'column', sm:'row' }} spacing={2}>
                  <Button fullWidth variant="contained" disabled={saving} onClick={handleSave}>{saving ? 'Saving…' : 'Save Changes'}</Button>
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
