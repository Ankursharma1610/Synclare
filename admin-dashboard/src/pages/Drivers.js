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
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  TextField,
} from '@mui/material';
import { CheckCircle as ApproveIcon, Visibility as ViewIcon } from '@mui/icons-material';
import { getDrivers, approveDriver } from '../services/api';
import { toast } from 'react-toastify';

function Drivers() {
  const [drivers, setDrivers] = useState([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [total, setTotal] = useState(0);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    loadDrivers();
  }, [page, rowsPerPage]);

  const loadDrivers = async () => {
    try {
      const response = await getDrivers({
        page: page + 1,
        limit: rowsPerPage,
      });
      setDrivers(response.drivers);
      setTotal(response.drivers.length);
    } catch (error) {
      toast.error('Failed to load drivers');
    }
  };

  const handleApprove = async (driverId) => {
    try {
      await approveDriver(driverId);
      toast.success('Driver approved successfully');
      loadDrivers();
    } catch (error) {
      toast.error('Failed to approve driver');
    }
  };

  const handleView = (driver) => {
    setSelectedDriver(driver);
    setDialogOpen(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'pending': return 'warning';
      case 'suspended': return 'error';
      default: return 'default';
    }
  };

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Drivers
      </Typography>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Phone</TableCell>
              <TableCell>Vehicle</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Online</TableCell>
              <TableCell>Rating</TableCell>
              <TableCell>Trips</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {drivers.map((driver) => (
              <TableRow key={driver.user_id}>
                <TableCell>{driver.name}</TableCell>
                <TableCell>+91 {driver.phone}</TableCell>
                <TableCell>
                  {driver.vehicle_type} - {driver.vehicle_number}
                </TableCell>
                <TableCell>
                  <Chip
                    label={driver.status}
                    color={getStatusColor(driver.status)}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <Chip
                    label={driver.is_online ? 'Online' : 'Offline'}
                    color={driver.is_online ? 'success' : 'default'}
                    size="small"
                    variant="outlined"
                  />
                </TableCell>
                <TableCell>{driver.rating}</TableCell>
                <TableCell>{driver.total_trips}</TableCell>
                <TableCell>
                  <IconButton size="small" onClick={() => handleView(driver)}>
                    <ViewIcon />
                  </IconButton>
                  {driver.status === 'pending' && (
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<ApproveIcon />}
                      onClick={() => handleApprove(driver.user_id)}
                      sx={{ ml: 1 }}
                    >
                      Approve
                    </Button>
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

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Driver Details</DialogTitle>
        <DialogContent>
          {selectedDriver && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Name"
                  value={selectedDriver.name}
                  margin="normal"
                  InputProps={{ readOnly: true }}
                />
                <TextField
                  fullWidth
                  label="Phone"
                  value={selectedDriver.phone}
                  margin="normal"
                  InputProps={{ readOnly: true }}
                />
                <TextField
                  fullWidth
                  label="Email"
                  value={selectedDriver.email || 'N/A'}
                  margin="normal"
                  InputProps={{ readOnly: true }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Vehicle Type"
                  value={selectedDriver.vehicle_type}
                  margin="normal"
                  InputProps={{ readOnly: true }}
                />
                <TextField
                  fullWidth
                  label="Vehicle Number"
                  value={selectedDriver.vehicle_number}
                  margin="normal"
                  InputProps={{ readOnly: true }}
                />
                <TextField
                  fullWidth
                  label="Vehicle Model"
                  value={selectedDriver.vehicle_model || 'N/A'}
                  margin="normal"
                  InputProps={{ readOnly: true }}
                />
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default Drivers;
