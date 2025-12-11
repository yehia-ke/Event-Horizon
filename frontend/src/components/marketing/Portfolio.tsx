import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import ImageList from '@mui/material/ImageList';
import ImageListItem from '@mui/material/ImageListItem';

const itemData = [
    {
        img: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&q=80',
        title: 'Concert',
    },
    {
        img: 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&q=80',
        title: 'Conference',
    },
    {
        img: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&q=80',
        title: 'Wedding',
    },
    {
        img: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&q=80',
        title: 'Festival',
    },
    {
        img: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&q=80',
        title: 'Music',
    },
    {
        img: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&q=80',
        title: 'Tech Talk',
    },
];

export default function Portfolio() {
    return (
        <Box id="portfolio" sx={{ py: { xs: 8, sm: 16 }, bgcolor: 'background.default' }}>
            <Container>
                <Box sx={{ mb: { xs: 5, md: 8 }, textAlign: 'center' }}>
                    <Typography
                        component="h2"
                        variant="h4"
                        gutterBottom
                        sx={{ fontWeight: 'bold', color: 'text.primary' }}
                    >
                        Recent Work
                    </Typography>
                    <Typography variant="body1" sx={{ color: 'text.secondary', fontSize: '1.1rem' }}>
                        A glimpse into some of the memorable events we've had the privilege to capture.
                    </Typography>
                </Box>
                <ImageList variant="masonry" cols={3} gap={16}>
                    {itemData.map((item) => (
                        <ImageListItem key={item.img}>
                            <img
                                srcSet={`${item.img}?w=248&fit=crop&auto=format&dpr=2 2x`}
                                src={`${item.img}?w=248&fit=crop&auto=format`}
                                alt={item.title}
                                loading="lazy"
                                style={{ borderRadius: '12px' }}
                            />
                        </ImageListItem>
                    ))}
                </ImageList>
            </Container>
        </Box>
    );
}
