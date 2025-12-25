import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { auditLogAPI } from '../../services/api';

const initialState = {
  logs: [],
  loading: false,
  error: null,
  totalCount: 0,
};

export const fetchAuditLogs = createAsyncThunk(
  'auditLog/fetchAll',
  async (params, { rejectWithValue }) => {
    try {
      const response = await auditLogAPI.getAll(params);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch audit logs');
    }
  }
);

export const exportAuditLogs = createAsyncThunk(
  'auditLog/export',
  async (params, { rejectWithValue }) => {
    try {
      const response = await auditLogAPI.export(params);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `audit-log-${new Date().toISOString()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      return true;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to export audit logs');
    }
  }
);

const auditLogSlice = createSlice({
  name: 'auditLog',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAuditLogs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAuditLogs.fulfilled, (state, action) => {
        state.loading = false;
        // Backend returns {activities: [...]}
        state.logs = action.payload.activities || action.payload.results || action.payload;
        state.totalCount = action.payload.count || (state.logs ? state.logs.length : 0);
      })
      .addCase(fetchAuditLogs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearError } = auditLogSlice.actions;
export default auditLogSlice.reducer;

