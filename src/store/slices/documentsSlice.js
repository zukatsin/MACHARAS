import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { documentsAPI } from '../../services/api';

const initialState = {
  documents: [],
  currentDocument: null,
  versions: [],
  loading: false,
  error: null,
};

export const fetchDocuments = createAsyncThunk(
  'documents/fetchAll',
  async (params, { rejectWithValue }) => {
    try {
      const response = await documentsAPI.getAll(params);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch documents');
    }
  }
);

export const fetchDocumentById = createAsyncThunk(
  'documents/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await documentsAPI.getById(id);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch document');
    }
  }
);

export const uploadDocument = createAsyncThunk(
  'documents/upload',
  async (formData, { rejectWithValue }) => {
    try {
      const response = await documentsAPI.upload(formData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to upload document');
    }
  }
);

export const updateDocument = createAsyncThunk(
  'documents/update',
  async ({ id, documentData }, { rejectWithValue }) => {
    try {
      const response = await documentsAPI.update(id, documentData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update document');
    }
  }
);

export const deleteDocument = createAsyncThunk(
  'documents/delete',
  async (id, { rejectWithValue }) => {
    try {
      await documentsAPI.delete(id);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete document');
    }
  }
);

export const downloadDocument = createAsyncThunk(
  'documents/download',
  async ({ id, filename }, { rejectWithValue }) => {
    try {
      const response = await documentsAPI.download(id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to download document');
    }
  }
);

export const fetchDocumentVersions = createAsyncThunk(
  'documents/fetchVersions',
  async (id, { rejectWithValue }) => {
    try {
      const response = await documentsAPI.getVersions(id);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch versions');
    }
  }
);

const documentsSlice = createSlice({
  name: 'documents',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDocuments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDocuments.fulfilled, (state, action) => {
        state.loading = false;
        // Backend returns {documents: [...]}
        state.documents = action.payload.documents || action.payload.results || action.payload;
      })
      .addCase(fetchDocuments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchDocumentById.fulfilled, (state, action) => {
        // Backend returns {document: {...}}
        state.currentDocument = action.payload.document || action.payload;
      })
      .addCase(uploadDocument.fulfilled, (state, action) => {
        // Backend returns {document: {...}}
        const document = action.payload.document || action.payload;
        state.documents.unshift(document);
      })
      .addCase(updateDocument.fulfilled, (state, action) => {
        const index = state.documents.findIndex(d => d.id === action.payload.id);
        if (index !== -1) {
          state.documents[index] = action.payload;
        }
      })
      .addCase(deleteDocument.fulfilled, (state, action) => {
        state.documents = state.documents.filter(d => d.id !== action.payload);
      })
      .addCase(fetchDocumentVersions.fulfilled, (state, action) => {
        state.versions = action.payload;
      });
  },
});

export const { clearError } = documentsSlice.actions;
export default documentsSlice.reducer;

