import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { postsAPI } from '../../services/api';

const initialState = {
  posts: [],
  currentPost: null,
  comments: [],
  loading: false,
  error: null,
};

export const fetchPosts = createAsyncThunk(
  'posts/fetchAll',
  async (params, { rejectWithValue }) => {
    try {
      const response = await postsAPI.getAll(params);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch posts');
    }
  }
);

export const fetchPostById = createAsyncThunk(
  'posts/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await postsAPI.getById(id);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch post');
    }
  }
);

export const createPost = createAsyncThunk(
  'posts/create',
  async (postData, { rejectWithValue }) => {
    try {
      const response = await postsAPI.create(postData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create post');
    }
  }
);

export const updatePost = createAsyncThunk(
  'posts/update',
  async ({ id, postData }, { rejectWithValue }) => {
    try {
      const response = await postsAPI.update(id, postData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update post');
    }
  }
);

export const deletePost = createAsyncThunk(
  'posts/delete',
  async (id, { rejectWithValue }) => {
    try {
      await postsAPI.delete(id);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete post');
    }
  }
);

export const addReaction = createAsyncThunk(
  'posts/addReaction',
  async ({ postId, reactionType }, { rejectWithValue }) => {
    try {
      const response = await postsAPI.addReaction(postId, reactionType);
      return { postId, data: response.data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to add reaction');
    }
  }
);

export const fetchComments = createAsyncThunk(
  'posts/fetchComments',
  async (postId, { rejectWithValue }) => {
    try {
      const response = await postsAPI.getComments(postId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch comments');
    }
  }
);

export const addComment = createAsyncThunk(
  'posts/addComment',
  async ({ postId, commentData }, { rejectWithValue }) => {
    try {
      const response = await postsAPI.addComment(postId, commentData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to add comment');
    }
  }
);

export const deleteComment = createAsyncThunk(
  'posts/deleteComment',
  async ({ postId, commentId }, { rejectWithValue }) => {
    try {
      await postsAPI.deleteComment(postId, commentId);
      return commentId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete comment');
    }
  }
);

const postsSlice = createSlice({
  name: 'posts',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPosts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPosts.fulfilled, (state, action) => {
        state.loading = false;
        // Backend აბრუნებს: { news: [...] } ან { results: [...] }
        state.posts = action.payload.news || action.payload.results || action.payload;
        // დარწმუნდი რომ array-ს
        if (!Array.isArray(state.posts)) {
          state.posts = [];
        }
      })
      .addCase(fetchPosts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchPostById.fulfilled, (state, action) => {
        // Backend აბრუნებს: { news: {...} }
        state.currentPost = action.payload.news || action.payload;
      })
      .addCase(createPost.fulfilled, (state, action) => {
        // Backend აბრუნებს: { message: '...', news: {...} }
        const newsItem = action.payload.news || action.payload;
        
        // დარწმუნდი რომ state.posts არის array
        if (!Array.isArray(state.posts)) {
          state.posts = [];
        }
        
        state.posts.unshift(newsItem);
      })
      .addCase(updatePost.fulfilled, (state, action) => {
        // Backend აბრუნებს: { news: {...} } ან პირდაპირ news object-ს
        const newsItem = action.payload.news || action.payload;
        
        if (Array.isArray(state.posts)) {
          const index = state.posts.findIndex(p => p.id === newsItem.id);
          if (index !== -1) {
            state.posts[index] = newsItem;
          }
        }
        
        if (state.currentPost?.id === newsItem.id) {
          state.currentPost = newsItem;
        }
      })
      .addCase(deletePost.fulfilled, (state, action) => {
        state.posts = state.posts.filter(p => p.id !== action.payload);
      })
      .addCase(fetchComments.fulfilled, (state, action) => {
        state.comments = action.payload;
      })
      .addCase(addComment.fulfilled, (state, action) => {
        state.comments.push(action.payload);
      })
      .addCase(deleteComment.fulfilled, (state, action) => {
        state.comments = state.comments.filter(c => c.id !== action.payload);
      });
  },
});

export const { clearError } = postsSlice.actions;
export default postsSlice.reducer;

