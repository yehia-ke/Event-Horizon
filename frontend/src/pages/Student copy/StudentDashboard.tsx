import * as React from 'react';
import { Outlet } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout';

export default function StudentDashboard() {
  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  );
}
