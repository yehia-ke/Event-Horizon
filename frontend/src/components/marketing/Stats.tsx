import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';

const stats = [
    { label: 'Events Hosted', value: '500+' },
    { label: 'Students Joined', value: '10k+' },
    { label: 'Student Clubs', value: '50+' },
];

export default function Stats() {
    return (
        <Box sx={{ bgcolor: 'background.paper', py: 4, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Container>
                <Grid container spacing={4} justifyContent="center">
                    {stats.map((stat, index) => (
                        <Grid item xs={12} sm={4} key={index} sx={{ textAlign: 'center' }}>
                            <Typography variant="h3" component="div" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                                {stat.value}
                            </Typography>
                            <Typography variant="h6" color="text.secondary">
                                {stat.label}
                            </Typography>
                        </Grid>
                    ))}
                </Grid>
            </Container>
        </Box>
    );
}
