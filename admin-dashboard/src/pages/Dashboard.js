import React, { useEffect, useState } from 'react';
import {
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  IconButton,
} from '@mui/material';
import {
  People as PeopleIcon,
  LocalTaxi as DriverIcon,
  DirectionsCar as RideIcon,
  Business as CompanyIcon,
  TrendingUp as TrendingUpIcon,
  MoreVert as MoreVertIcon,
} from '@mui/icons-material';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { getDashboard } from '../services/api';
import { toast } from 'react-toastify';

const StatCard = ({ title, value, icon, color, trend }) => (
  <Card sx={{ height: '100%' }}>
    <CardContent>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Typography color="textSecondary" gutterBottom variant="overline">
            {title}
          </Typography>
          <Typography variant="h4" component="div">
            {value}
          </Typography>
          {trend && (
            <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
              <TrendingUpIcon sx={{ color: 'success.main', fontSize: 16, mr: 0.5 }} />
              <Typography variant="body2" color="success.main">
                {trend}
              </Typography>
            </Box>
          )}
        </Box>
        <Box
          sx={{
            backgroundColor: color + '20',
            borderRadius: 2,
            p: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {React.cloneElement(icon, { sx: { color: color, fontSize: 32 } })}
        </Box>
      </Box>
    </CardContent>
  </Card>
);

function Dashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalDrivers: 0,
    totalRides: 0,
    todayRides: 0,
    todayRevenue: 0,
    totalCompanies: 0,
  });
  const [recentRides, setRecentRides] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const response = await getDashboard();
      setStats(response.stats);
      setRecentRides(response.recentRides);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const chartData = [
    { name: 'Mon', rides: 120, revenue: 4500 },
    { name: 'Tue', rides: 150, revenue: 5600 },
    { name: 'Wed', rides: 180, revenue: 6200 },
    { name: 'Thu', rides: 140, revenue: 4800 },
    { name: 'Fri', rides: 200, revenue: 7500 },
    { name: 'Sat', rides: 250, revenue: 9200 },
    { name: 'Sun', rides: 220, revenue: 8100 },
  ];

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Dashboard
      </Typography>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            icon={<PeopleIcon />}
            color="#1976d2"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <StatCard
            title="Total Drivers"
            value={stats.totalDrivers}
            icon={<DriverIcon />}
            color="#388e3c"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <StatCard
            title="Total Rides"
            value={stats.totalRides}
            icon={<RideIcon />}
            color="#f57c00"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <StatCard
            title="Today's Rides"
            value={stats.todayRides}
            icon={<RideIcon />}
            color="#7b1fa2"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <StatCard
            title="Today's Revenue"
            value={`₹${stats.todayRevenue}`}
            icon={<TrendingUpIcon />}
            color="#00796b"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <StatCard
            title="Companies"
            value={stats.totalCompanies}
            icon={<CompanyIcon />}
            color="#c62828"
          />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} lg={8}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Revenue Overview
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="revenue" stroke="#1976d2" strokeWidth={2} />
                <Line type="monotone" dataKey="rides" stroke="#388e3c" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" gutterBottom>
              Recent Rides
            </Typography>
            {recentRides.map((ride, index) => (
              <Box
                key={ride.id}
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  py: 1.5,
                  borderBottom: index < recentRides.length - 1 ? 1 : 0,
                  borderColor: 'divider',
                }}
              >
                <Box>
                  <Typography variant="subtitle2">{ride.passenger_name}</Typography>
                  <Typography variant="caption" color="textSecondary">
                    {new Date(ride.created_at).toLocaleString()}
                  </Typography>
                </Box>
                <Typography variant="subtitle2" color="primary">
                  ₹{ride.estimated_fare}
                </Typography>
              </Box>
            ))}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}

export default Dashboard;
