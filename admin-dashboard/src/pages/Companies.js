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
import { getCompanies, approveCompany } from '../services/api';
import { toast } from 'react-toastify';
import { format } from 'date-fns';

function Companies() {
  const [companies, setCompanies] = useState([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [total, setTotal] = useState(0);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    loadCompanies();
  }, [page, rowsPerPage]);

  const loadCompanies = async () => {
    try {
      const response = await getCompanies({
        page: page + 1,
        limit: rowsPerPage,
      });
      setCompanies(response.companies);
      setTotal(response.companies.length);
    } catch (error) {
      toast.error('Failed to load companies');
    }
  };

  const handleApprove = async (companyId) => {
    try {
      await approveCompany(companyId);
      toast.success('Company approved successfully');
      loadCompanies();
    } catch (error) {
      toast.error('Failed to approve company');
    }
  };

  const handleView = (company) => {
    setSelectedCompany(company);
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
        Corporate Accounts
      </Typography>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Domain</TableCell>
              <TableCell>Contact</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Employees</TableCell>
              <TableCell>Rides</TableCell>
              <TableCell>Created</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {companies.map((company) => (
              <TableRow key={company.id}>
                <TableCell>{company.name}</TableCell>
                <TableCell>{company.domain}</TableCell>
                <TableCell>
                  {company.contact_email}<br />
                  {company.contact_phone}
                </TableCell>
                <TableCell>
                  <Chip
                    label={company.status}
                    color={getStatusColor(company.status)}
                    size="small"
                  />
                </TableCell>
                <TableCell>{company.employee_count}</TableCell>
                <TableCell>{company.total_rides}</TableCell>
                <TableCell>
                  {company.created_at ? format(new Date(company.created_at), 'MMM dd, yyyy') : 'N/A'}
                </TableCell>
                <TableCell>
                  <IconButton size="small" onClick={() => handleView(company)}>
                    <ViewIcon />
                  </IconButton>
                  {company.status === 'pending' && (
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<ApproveIcon />}
                      onClick={() => handleApprove(company.id)}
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

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Company Details</DialogTitle>
        <DialogContent>
          {selectedCompany && (
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Company Name"
                  value={selectedCompany.name}
                  margin="normal"
                  InputProps={{ readOnly: true }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Domain"
                  value={selectedCompany.domain}
                  margin="normal"
                  InputProps={{ readOnly: true }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Status"
                  value={selectedCompany.status}
                  margin="normal"
                  InputProps={{ readOnly: true }}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Address"
                  value={selectedCompany.address || 'N/A'}
                  margin="normal"
                  InputProps={{ readOnly: true }}
                  multiline
                  rows={2}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Contact Email"
                  value={selectedCompany.contact_email || 'N/A'}
                  margin="normal"
                  InputProps={{ readOnly: true }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Contact Phone"
                  value={selectedCompany.contact_phone || 'N/A'}
                  margin="normal"
                  InputProps={{ readOnly: true }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Total Employees"
                  value={selectedCompany.employee_count}
                  margin="normal"
                  InputProps={{ readOnly: true }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Total Rides"
                  value={selectedCompany.total_rides}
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

export default Companies;
