import React, { useEffect, useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  IconButton,
  Button,
  TextField,
} from '@mui/material';
import { Visibility as ViewIcon, FilterList as FilterIcon } from '@mui/icons-material';
import { getRides } from '../services/api';
import { toast } from 'react-toastify';
import { format } from 'date-fns';

function Rides() {
  const [rides, setRides] = useState([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    loadRides();
  }, [page, rowsPerPage, statusFilter]);

  const loadRides = async () => {
    try {
      const response = await getRides({
        page: page + 1,
        limit: rowsPerPage,
        status: statusFilter,
      });
      setRides(response.rides);
      setTotal(response.rides.length);
    } catch (error) {
      toast.error('Failed to load rides');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'success';
      case 'ongoing': return 'primary';
      case 'accepted': return 'info';
      case 'cancelled': return 'error';
      default: return 'warning';
    }
  };

  const getPaymentStatusColor = (status) => {
    switch (status) {
      case 'paid': return 'success';
      case 'pending': return 'warning';
      case 'failed': return 'error';
      default: return 'default';
    }
  };

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Rides
      </Typography>

      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <TextField
          select
          size="small"
          label="Status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          SelectProps={{ native: true }}
          sx={{ minWidth: 120 }}
        >
          <option value="">All</option>
          <option value="searching">Searching</option>
          <option value="accepted">Accepted</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </TextField>
        <Button variant="outlined" startIcon={<FilterIcon />} onClick={loadRides}>
          Apply Filter
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Passenger</TableCell>
              <TableCell>Driver</TableCell>
              <TableCell>Vehicle</TableCell>
              <TableCell>Fare</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Payment</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Business</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rides.map((ride) => (
              <TableRow key={ride.id}>
                <TableCell>{ride.id.substring(0, 8)}...</TableCell>
                <TableCell>{ride.passenger_name}</TableCell>
                <TableCell>{ride.driver_name || 'N/A'}</TableCell>
                <TableCell>{ride.vehicle_type?.toUpperCase()}</TableCell>
                <TableCell>₹{ride.final_fare || ride.estimated_fare}</TableCell>
                <TableCell>
                  <Chip
                    label={ride.status}
                    color={getStatusColor(ride.status)}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <Chip
                    label={ride.payment_status || 'pending'}
                    color={getPaymentStatusColor(ride.payment_status)}
                    size="small"
                    variant="outlined"
                  />
                </TableCell>
                <TableCell>
                  {ride.created_at ? format(new Date(ride.created_at), 'MMM dd, HH:mm') : 'N/A'}
                </TableCell>
                <TableCell>
                  {ride.is_business_ride && (
                    <Chip label="Business" color="primary" size="small" />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={total}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      </TableContainer>
    </Box>
  );
}

export default Rides;
