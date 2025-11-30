import React from 'react';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import AppAppBar from '../../components/marketing/AppAppBar';
import Hero from '../../components/marketing/Hero';
import Stats from '../../components/marketing/Stats';
import Features from '../../components/marketing/Features';
import FeaturedEvents from '../../components/marketing/FeaturedEvents';
import Footer from '../../components/marketing/Footer';

const Home: React.FC = () => {
  return (
    <Box>
      <AppAppBar />
      <Hero />
      <Stats />
      <Box>
        <FeaturedEvents />
        <Divider />
        <Features />
        <Divider />
        <Footer />
      </Box>
    </Box>
  );
}

export default Home;
