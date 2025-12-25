import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchDocuments, uploadDocument, downloadDocument, deleteDocument } from '../../store/slices/documentsSlice';
import { formatDistanceToNow } from 'date-fns';
import { ka, enUS } from 'date-fns/locale';
import { useDropzone } from 'react-dropzone';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useLanguage } from '../../contexts/LanguageContext';

const DocumentsList = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadFormData, setUploadFormData] = useState({
    name: '',
    category: 'general',
    description: '',
    tags: '',
  });
  const [selectedFile, setSelectedFile] = useState(null);

  const dispatch = useDispatch();
  const { documents, loading } = useSelector((state) => state.documents);
  const { user } = useSelector((state) => state.auth);
  const { language, t } = useLanguage();

  const isAdmin = user?.role === 'admin';
  const isStaff = user?.is_staff || user?.role === 'admin';
  const dateLocale = language === 'ka' ? ka : enUS;

  // Safety check: ensure documents is an array
  const safeDocuments = Array.isArray(documents) ? documents : [];

  // Helper function to check if user can delete document
  const canDeleteDocument = (doc) => {
    return isStaff || (doc.uploaded_by === user?.id);
  };

  const categories = [
    { value: 'all', label: t('posts.allCategories') },
    { value: 'hr', label: 'HR' },
    { value: 'finance', label: language === 'ka' ? 'ფინანსები' : 'Finance' },
    { value: 'technical', label: language === 'ka' ? 'ტექნიკური' : 'Technical' },
    { value: 'general', label: language === 'ka' ? 'ზოგადი' : 'General' },
  ];

  useEffect(() => {
    dispatch(fetchDocuments({
      search: searchTerm,
      category: selectedCategory !== 'all' ? selectedCategory : undefined,
    }));
  }, [dispatch, searchTerm, selectedCategory]);

  const onDrop = (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      setSelectedFile(file);
      setUploadFormData({ ...uploadFormData, name: file.name });
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-powerpoint': ['.ppt'],
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
      'text/plain': ['.txt'],
      'application/zip': ['.zip'],
    },
    maxSize: 50 * 1024 * 1024, // 50MB
    multiple: false,
  });

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      alert('გთხოვთ აირჩიოთ ფაილი');
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('name', uploadFormData.name);
    formData.append('description', uploadFormData.description);
    // Only send category if it's not empty or 'all'
    if (uploadFormData.category && uploadFormData.category !== 'all') {
      formData.append('category', uploadFormData.category);
    }
    // Tags not supported in backend yet
    // formData.append('tags', uploadFormData.tags);

    try {
      await dispatch(uploadDocument(formData)).unwrap();
      setUploadModalOpen(false);
      setSelectedFile(null);
      setUploadFormData({
        name: '',
        category: 'general',
        description: '',
        tags: '',
      });
      dispatch(fetchDocuments({}));
    } catch (error) {
      alert('ფაილის ატვირთვა ვერ მოხერხდა');
    }
  };

  const handleDownload = (doc) => {
    dispatch(downloadDocument({ id: doc.id, filename: doc.name }));
  };

  const handleDelete = async (id) => {
    if (!confirm('ნამდვილად გსურთ დოკუმენტის წაშლა?')) return;

    try {
      await dispatch(deleteDocument(id)).unwrap();
      dispatch(fetchDocuments({}));
    } catch (error) {
      alert('დოკუმენტის წაშლა ვერ მოხერხდა');
    }
  };

  const getFileIcon = (filename) => {
    const ext = filename.split('.').pop().toLowerCase();
    const icons = {
      pdf: '📄',
      doc: '📝',
      docx: '📝',
      xls: '📊',
      xlsx: '📊',
      ppt: '📊',
      pptx: '📊',
      txt: '📃',
      zip: '📦',
    };
    return icons[ext] || '📄';
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('docs.repository')}</h1>
          <p className="mt-1 text-gray-600">{t('docs.management')}</p>
        </div>
        {isAdmin && (
          <button onClick={() => setUploadModalOpen(true)} className="btn-primary">
            <svg
              className="w-5 h-5 mr-2 inline-block"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            {t('docs.upload')}
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-2">
              {t('search')}
            </label>
            <div className="relative">
              <input
                type="text"
                id="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('docs.searchByName')}
                className="input-field pl-10"
              />
              <svg
                className="absolute left-3 top-2.5 w-5 h-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
          </div>

          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
              {t('posts.category')}
            </label>
            <select
              id="category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="input-field"
            >
              {categories.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('docs.show')}</label>
            <div className="flex space-x-2">
              <button
                onClick={() => setViewMode('grid')}
                className={`flex-1 py-2 px-4 border rounded-lg ${
                  viewMode === 'grid'
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                <svg className="w-5 h-5 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                  />
                </svg>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`flex-1 py-2 px-4 border rounded-lg ${
                  viewMode === 'list'
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                <svg className="w-5 h-5 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 10h16M4 14h16M4 18h16"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Documents Display */}
      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="large" />
        </div>
      ) : safeDocuments.length > 0 ? (
        viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {safeDocuments.map((doc) => (
              <div key={doc.id} className="card hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-4xl">{getFileIcon(doc.name)}</span>
                  <span className="badge badge-info">{doc.category}</span>
                </div>

                <h3 className="text-lg font-semibold text-gray-900 mb-2 truncate">{doc.name}</h3>
                {doc.description && (
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">{doc.description}</p>
                )}

                <div className="text-xs text-gray-500 space-y-1 mb-4">
                  <p>Ატვირთა: {doc.uploaded_by}</p>
                  <p>
                    {formatDistanceToNow(new Date(doc.uploaded_at), {
                      addSuffix: true,
                      locale: ka,
                    })}
                  </p>
                  <p>ზომა: {formatFileSize(doc.file_size)}</p>
                </div>

                <div className="flex items-center space-x-2">
                  <Link to={`/documents/${doc.id}`} className="flex-1 btn-secondary text-center text-sm">
                    ნახვა
                  </Link>
                  <button
                    onClick={() => handleDownload(doc)}
                    className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                    title="ჩამოტვირთვა"
                  >
                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                      />
                    </svg>
                  </button>
                  {canDeleteDocument(doc) && (
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="p-2 border border-red-300 rounded-lg hover:bg-red-50"
                      title="წაშლა"
                    >
                      <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    დოკუმენტი
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    კატეგორია
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    ატვირთვის თარიღი
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    ზომა
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    მოქმედებები
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {safeDocuments.map((doc) => (
                  <tr key={doc.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="text-2xl mr-3">{getFileIcon(doc.name)}</span>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{doc.name}</div>
                          <div className="text-sm text-gray-500">{doc.uploaded_by}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="badge badge-info">{doc.category}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDistanceToNow(new Date(doc.uploaded_at), {
                        addSuffix: true,
                        locale: dateLocale,
                      })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatFileSize(doc.file_size)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        <Link
                          to={`/documents/${doc.id}`}
                          className="text-primary-600 hover:text-primary-900"
                        >
                          ნახვა
                        </Link>
                        <button
                          onClick={() => handleDownload(doc)}
                          className="text-gray-600 hover:text-gray-900"
                        >
                          ჩამოტვირთვა
                        </button>
                        {canDeleteDocument(doc) && (
                          <button
                            onClick={() => handleDelete(doc.id)}
                            className="text-red-600 hover:text-red-900"
                          >
                            წაშლა
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="card text-center py-12">
          <svg
            className="w-16 h-16 text-gray-300 mx-auto mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <p className="text-gray-500">{t('docs.noResults')}</p>
        </div>
      )}

      {/* Upload Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">დოკუმენტის ატვირთვა</h2>
              <button
                onClick={() => setUploadModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-6">
              {/* File Drop Zone */}
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                  isDragActive
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-300 hover:border-primary-400'
                }`}
              >
                <input {...getInputProps()} />
                {selectedFile ? (
                  <div>
                    <p className="text-lg font-medium text-gray-900">{selectedFile.name}</p>
                    <p className="text-sm text-gray-500 mt-1">
                      {formatFileSize(selectedFile.size)}
                    </p>
                  </div>
                ) : (
                  <div>
                    <svg
                      className="w-12 h-12 text-gray-400 mx-auto mb-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                      />
                    </svg>
                    <p className="text-gray-700 mb-2">
                      {isDragActive
                        ? 'გადმოიტანეთ ფაილი აქ...'
                        : 'გადმოიტანეთ ფაილი ან დააჭირეთ არჩევისთვის'}
                    </p>
                    <p className="text-sm text-gray-500">
                      Max 50MB • PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT, ZIP
                    </p>
                  </div>
                )}
              </div>

              {/* Form Fields */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  დოკუმენტის სახელი <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={uploadFormData.name}
                  onChange={(e) =>
                    setUploadFormData({ ...uploadFormData, name: e.target.value })
                  }
                  required
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  კატეგორია <span className="text-red-500">*</span>
                </label>
                <select
                  value={uploadFormData.category}
                  onChange={(e) =>
                    setUploadFormData({ ...uploadFormData, category: e.target.value })
                  }
                  className="input-field"
                >
                  <option value="general">ზოგადი</option>
                  <option value="hr">HR</option>
                  <option value="finance">ფინანსები</option>
                  <option value="technical">ტექნიკური</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">აღწერა</label>
                <textarea
                  value={uploadFormData.description}
                  onChange={(e) =>
                    setUploadFormData({ ...uploadFormData, description: e.target.value })
                  }
                  rows={3}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ტეგები</label>
                <input
                  type="text"
                  value={uploadFormData.tags}
                  onChange={(e) =>
                    setUploadFormData({ ...uploadFormData, tags: e.target.value })
                  }
                  placeholder="გამოყავით მძიმით"
                  className="input-field"
                />
              </div>

              <div className="flex items-center justify-end space-x-4">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="btn-secondary"
                >
                  გაუქმება
                </button>
                <button type="submit" className="btn-primary">
                  ატვირთვა
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentsList;

