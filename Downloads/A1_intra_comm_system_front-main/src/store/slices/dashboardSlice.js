import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { dashboardAPI } from '../../services/api';

const initialState = {
  stats: null,
  recentDocuments: [],
  activePolls: [],
  recentActivity: [],
  latestNews: [],
  loading: false,
  error: null,
};

// Single API call to fetch all dashboard data
export const fetchDashboardOverview = createAsyncThunk(
  'dashboard/fetchOverview',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getOverview();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch dashboard data');
    }
  }
);

// Legacy individual fetchers - kept for backwards compatibility
export const fetchDashboardStats = createAsyncThunk(
  'dashboard/fetchStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getStats();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch stats');
    }
  }
);

export const fetchRecentDocuments = createAsyncThunk(
  'dashboard/fetchRecentDocuments',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getRecentDocuments();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch documents');
    }
  }
);

export const fetchActivePolls = createAsyncThunk(
  'dashboard/fetchActivePolls',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getActivePolls();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch polls');
    }
  }
);

export const fetchRecentActivity = createAsyncThunk(
  'dashboard/fetchRecentActivity',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getRecentActivity();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch activity');
    }
  }
);

export const fetchLatestNews = createAsyncThunk(
  'dashboard/fetchLatestNews',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getLatestNews();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch news');
    }
  }
);

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Overview (single call for all data)
      .addCase(fetchDashboardOverview.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboardOverview.fulfilled, (state, action) => {
        state.loading = false;
        state.recentDocuments = action.payload.recent_documents || [];
        state.activePolls = action.payload.active_polls || [];
        state.recentActivity = action.payload.recent_activities || [];
        state.latestNews = action.payload.latest_news || [];
        state.stats = action.payload.quick_stats || null;
      })
      .addCase(fetchDashboardOverview.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Legacy individual actions
      .addCase(fetchDashboardStats.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchDashboardStats.fulfilled, (state, action) => {
        state.loading = false;
        state.stats = action.payload;
      })
      .addCase(fetchDashboardStats.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchRecentDocuments.fulfilled, (state, action) => {
        state.recentDocuments = action.payload;
      })
      .addCase(fetchRecentDocuments.rejected, (state) => {
        state.loading = false;
      })
      .addCase(fetchActivePolls.fulfilled, (state, action) => {
        state.activePolls = action.payload;
      })
      .addCase(fetchActivePolls.rejected, (state) => {
        state.loading = false;
      })
      .addCase(fetchRecentActivity.fulfilled, (state, action) => {
        state.recentActivity = action.payload;
      })
      .addCase(fetchRecentActivity.rejected, (state) => {
        state.loading = false;
      })
      .addCase(fetchLatestNews.fulfilled, (state, action) => {
        state.latestNews = action.payload;
      })
      .addCase(fetchLatestNews.rejected, (state) => {
        state.loading = false;
      });
  },
});

export const { clearError } = dashboardSlice.actions;
export default dashboardSlice.reducer;

