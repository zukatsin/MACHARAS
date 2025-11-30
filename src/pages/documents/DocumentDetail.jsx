import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDocumentById, downloadDocument } from '../../store/slices/documentsSlice';
import { format } from 'date-fns';
import { ka } from 'date-fns/locale';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const DocumentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { currentDocument, loading } = useSelector((state) => state.documents);

  useEffect(() => {
    dispatch(fetchDocumentById(id));
  }, [dispatch, id]);

  const handleDownload = () => {
    dispatch(downloadDocument({ id, filename: currentDocument.name }));
  };

  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    alert('ლინკი დაკოპირდა!');
  };

  if (loading || !currentDocument) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getFileType = (filename) => {
    return filename.split('.').pop().toUpperCase();
  };

  const isPDF = currentDocument.name.toLowerCase().endsWith('.pdf');

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Back Button */}
      <button
        onClick={() => navigate('/documents')}
        className="text-primary-600 hover:text-primary-700 flex items-center"
      >
        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        უკან დაბრუნება
      </button>

      {/* Document Info */}
      <div className="card">
        <div className="flex items-start justify-between mb-6">
          <div className="flex-1">
            <div className="flex items-center mb-2">
              <span className="text-5xl mr-4">📄</span>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{currentDocument.name}</h1>
                <span className="badge badge-info mt-2">{currentDocument.category}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button onClick={handleDownload} className="btn-primary">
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
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              ჩამოტვირთვა
            </button>
            <button onClick={handleShare} className="btn-secondary">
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
                  d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
                />
              </svg>
              გაზიარება
            </button>
          </div>
        </div>

        {currentDocument.description && (
          <p className="text-gray-700 mb-6 pb-6 border-b border-gray-200">
            {currentDocument.description}
          </p>
        )}

        {/* Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-sm text-gray-500 mb-1">ფაილის ტიპი</p>
            <p className="text-lg font-medium text-gray-900">{getFileType(currentDocument.name)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1">ფაილის ზომა</p>
            <p className="text-lg font-medium text-gray-900">
              {formatFileSize(currentDocument.file_size)}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1">ატვირთა</p>
            <p className="text-lg font-medium text-gray-900">{currentDocument.uploaded_by}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1">ატვირთვის თარიღი</p>
            <p className="text-lg font-medium text-gray-900">
              {format(new Date(currentDocument.uploaded_at), 'PPP', { locale: ka })}
            </p>
          </div>
        </div>

        {/* Tags */}
        {currentDocument.tags && currentDocument.tags.length > 0 && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-sm text-gray-500 mb-3">ტეგები</p>
            <div className="flex flex-wrap gap-2">
              {currentDocument.tags.map((tag, index) => (
                <span
                  key={index}
                  className="text-sm px-3 py-1 bg-gray-100 text-gray-700 rounded-full"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Preview */}
      {isPDF && currentDocument.file_url && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">დოკუმენტის გადახედვა</h2>
          <div className="w-full h-screen border border-gray-300 rounded-lg overflow-hidden">
            <iframe
              src={currentDocument.file_url}
              className="w-full h-full"
              title="Document Preview"
            />
          </div>
        </div>
      )}

      {/* Version History */}
      {currentDocument.versions && currentDocument.versions.length > 0 && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">ვერსიების ისტორია</h2>
          <div className="space-y-3">
            {currentDocument.versions.map((version, index) => (
              <div
                key={version.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
              >
                <div>
                  <p className="font-medium text-gray-900">
                    Version {currentDocument.versions.length - index}
                    {index === 0 && (
                      <span className="ml-2 badge badge-success text-xs">მიმდინარე</span>
                    )}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    ატვირთა {version.uploaded_by} •{' '}
                    {format(new Date(version.uploaded_at), 'PPp', { locale: ka })}
                  </p>
                </div>
                <button
                  onClick={() =>
                    dispatch(downloadDocument({ id: version.id, filename: version.name }))
                  }
                  className="btn-secondary text-sm"
                >
                  ჩამოტვირთვა
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentDetail;

