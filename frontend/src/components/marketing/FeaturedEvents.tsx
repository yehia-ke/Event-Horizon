import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import CardMedia from '@mui/material/CardMedia';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

const events = [
    {
        title: 'Annual Science Fair',
        date: 'March 15, 2025',
        location: 'Main Hall',
        description: 'Showcasing the latest student innovations and research projects.',
        image: 'https://images.unsplash.com/photo-1564981797816-1043664bf78d?auto=format&fit=crop&w=600&q=80',
    },
    {
        title: 'Music Festival 2025',
        date: 'April 20, 2025',
        location: 'Campus Green',
        description: 'A day of live performances by student bands and local artists.',
        image: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=600&q=80',
    },
    {
        title: 'Tech Hackathon',
        date: 'May 10, 2025',
        location: 'Innovation Hub',
        description: '24-hour coding challenge to solve real-world problems.',
        image: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=600&q=80',
    },
];

export default function FeaturedEvents() {
    return (
        <Container id="featured-events" sx={{ py: { xs: 8, sm: 16 } }}>
            <Box sx={{ width: { sm: '100%', md: '60%' }, mb: { xs: 5, md: 8 } }}>
                <Typography component="h2" variant="h4" gutterBottom sx={{ color: 'text.primary' }}>
                    Upcoming Featured Events
                </Typography>
                <Typography variant="body1" sx={{ color: 'text.secondary' }}>
                    Don't miss out on the biggest events of the semester. Mark your calendars!
                </Typography>
            </Box>
            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' },
                    gap: 4,
                }}
            >
                {events.map((event, index) => (
                    <Card
                        key={index}
                        sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            height: '100%',
                            transition: 'transform 0.2s',
                            '&:hover': {
                                transform: 'scale(1.02)',
                            },
                        }}
                    >
                        <CardMedia
                            component="img"
                            height="140"
                            image={event.image}
                            alt={event.title}
                        />
                        <CardContent sx={{ flexGrow: 1 }}>
                            <Typography gutterBottom variant="h5" component="div">
                                {event.title}
                            </Typography>
                            <Typography variant="subtitle2" color="primary" gutterBottom>
                                {event.date} • {event.location}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                {event.description}
                            </Typography>
                        </CardContent>
                        <CardActions>
                            <Button size="small">Learn More</Button>
                            <Button size="small">Register</Button>
                        </CardActions>
                    </Card>
                ))}
            </Box>
        </Container>
    );
}
