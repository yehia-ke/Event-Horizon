import * as React from 'react';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import PageContainer from './components/PageContainer';
import MyFavorites from '../../components/MyFavorites/MyFavorites';

export default function StudentFavorites() {
  return (
    <PageContainer
      title="Saved experiences"
      breadcrumbs={[{ title: 'Dashboard', path: '/student' }, { title: 'Favorites' }]}
    >
      <Stack spacing={2}>
        <Typography variant="body1" color="text.secondary">
          Every event you heart gets pinned here so you can revisit it before seats run out.
        </Typography>
        <MyFavorites />
      </Stack>
    </PageContainer>
  );
}
