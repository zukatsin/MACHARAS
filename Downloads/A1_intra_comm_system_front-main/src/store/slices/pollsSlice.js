import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { pollsAPI } from '../../services/api';

// Clear old localStorage votedPolls (deprecated - now using backend user_voted)
if (localStorage.getItem('votedPolls')) {
  localStorage.removeItem('votedPolls');
  console.log('✅ Cleared deprecated votedPolls from localStorage');
}

const initialState = {
  polls: [],
  currentPoll: null,
  loading: false,
  error: null,
  votedPolls: [], // Deprecated - now using backend's user_voted field
};

// Helper function to normalize poll format from backend
const normalizePoll = (poll) => {
  // Backend returns: { id, title, description, ends_at, is_active, options, ... }
  // Frontend expects: { id, title, description, end_date, status, total_votes, options, ... }
  
  // Calculate total votes
  const total_votes = poll.options?.reduce((sum, opt) => sum + (opt.votes || 0), 0) || 0;
  
  // Determine status based on is_active and ends_at
  let status = 'active';
  if (!poll.is_active || new Date(poll.ends_at) < new Date()) {
    status = 'completed';
  }
  
  return {
    ...poll,
    end_date: poll.ends_at, // Map ends_at to end_date
    start_date: poll.created_at, // Map created_at to start_date
    status: status, // Map is_active to status
    total_votes: total_votes,
    author: poll.created_by_name || poll.created_by_username,
    user_voted: poll.user_voted || false, // Use backend's user_voted field
  };
};

export const fetchPolls = createAsyncThunk(
  'polls/fetchAll',
  async (params, { rejectWithValue }) => {
    try {
      const response = await pollsAPI.getAll(params);
      
      // Normalize polls from backend format
      if (response.data.polls) {
        return {
          ...response.data,
          polls: response.data.polls.map(normalizePoll)
        };
      } else if (Array.isArray(response.data)) {
        return response.data.map(normalizePoll);
      }
      
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch polls');
    }
  }
);

export const fetchPollById = createAsyncThunk(
  'polls/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await pollsAPI.getById(id);
      
      // Normalize poll
      if (response.data.poll) {
        return normalizePoll(response.data.poll);
      } else if (response.data.id) {
        return normalizePoll(response.data);
      }
      
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch poll');
    }
  }
);

export const createPoll = createAsyncThunk(
  'polls/create',
  async (pollData, { rejectWithValue }) => {
    try {
      const response = await pollsAPI.create(pollData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create poll');
    }
  }
);

export const updatePoll = createAsyncThunk(
  'polls/update',
  async ({ id, pollData }, { rejectWithValue }) => {
    try {
      const response = await pollsAPI.update(id, pollData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update poll');
    }
  }
);

export const deletePoll = createAsyncThunk(
  'polls/delete',
  async (id, { rejectWithValue }) => {
    try {
      await pollsAPI.delete(id);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete poll');
    }
  }
);

export const votePoll = createAsyncThunk(
  'polls/vote',
  async ({ id, voteData }, { rejectWithValue }) => {
    try {
      const response = await pollsAPI.vote(id, voteData);
      return { id, data: response.data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to vote');
    }
  }
);

export const fetchPollResults = createAsyncThunk(
  'polls/fetchResults',
  async (id, { rejectWithValue }) => {
    try {
      const response = await pollsAPI.getResults(id);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch results');
    }
  }
);

const pollsSlice = createSlice({
  name: 'polls',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    markAsVoted: (state, action) => {
      // Deprecated - backend now tracks user_voted
      // No longer using localStorage
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPolls.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPolls.fulfilled, (state, action) => {
        state.loading = false;
        // Backend აბრუნებს: { polls: [...] }
        state.polls = action.payload.polls || action.payload.results || action.payload;
        if (!Array.isArray(state.polls)) {
          state.polls = [];
        }
      })
      .addCase(fetchPolls.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchPollById.fulfilled, (state, action) => {
        // Backend აბრუნებს: { poll: {...} }
        state.currentPoll = action.payload.poll || action.payload;
      })
      .addCase(createPoll.fulfilled, (state, action) => {
        // Backend აბრუნებს: { message: '...', poll: {...} }
        const pollItem = action.payload.poll || action.payload;
        
        if (!Array.isArray(state.polls)) {
          state.polls = [];
        }
        
        state.polls.unshift(pollItem);
      })
      .addCase(updatePoll.fulfilled, (state, action) => {
        const index = state.polls.findIndex(p => p.id === action.payload.id);
        if (index !== -1) {
          state.polls[index] = action.payload;
        }
        if (state.currentPoll?.id === action.payload.id) {
          state.currentPoll = action.payload;
        }
      })
      .addCase(deletePoll.fulfilled, (state, action) => {
        state.polls = state.polls.filter(p => p.id !== action.payload);
      })
      .addCase(votePoll.fulfilled, (state, action) => {
        const pollId = action.payload.id;
        
        // Mark as voted
        if (!state.votedPolls.includes(pollId)) {
          state.votedPolls.push(pollId);
          localStorage.setItem('votedPolls', JSON.stringify(state.votedPolls));
        }
        
        // Update current poll with new results
        // Backend აბრუნებს: { message: '...', poll: {...} }
        const updatedPoll = action.payload.data?.poll || action.payload.poll;
        if (updatedPoll) {
          state.currentPoll = updatedPoll;
          
          // Update in polls list too
          if (Array.isArray(state.polls)) {
            const index = state.polls.findIndex(p => p.id === pollId);
            if (index !== -1) {
              state.polls[index] = updatedPoll;
            }
          }
        }
      });
  },
});

export const { clearError, markAsVoted } = pollsSlice.actions;
export default pollsSlice.reducer;

