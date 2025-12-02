import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { clearError } from '../../store/slices/authSlice';
import { authAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useLanguage } from '../../contexts/LanguageContext';

const PasswordReset = () => {
  const { t } = useLanguage();
  const [username, setUsername] = useState('');
  const [success, setSuccess] = useState(false);
  const [resetData, setResetData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const dispatch = useDispatch();

  // Mask email: j**n@gmail.com → first char + *** + last char before @ + @domain
  const maskEmail = (email) => {
    if (!email) return '';
    const [localPart, domain] = email.split('@');
    if (!localPart || !domain) return email;
    
    if (localPart.length <= 2) {
      return `${localPart[0]}*@${domain}`;
    }
    
    const firstChar = localPart[0];
    const lastChar = localPart[localPart.length - 1];
    const middleStars = '*'.repeat(Math.min(localPart.length - 2, 5));
    
    return `${firstChar}${middleStars}${lastChar}@${domain}`;
  };

  useEffect(() => {
    return () => {
      dispatch(clearError());
    };
  }, [dispatch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Call backend with username instead of email
      const response = await authAPI.requestPasswordResetByUsername(username);
      setResetData(response.data);
      setSuccess(true);
    } catch (err) {
      console.error('Password reset request failed:', err);
      setError(err.response?.data?.error || 'მომხმარებელი ვერ მოიძებნა');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-primary-100 px-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-600 rounded-full mb-4">
              <svg
                className="w-10 h-10 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                />
              </svg>
            </div>
            <h2 className="text-3xl font-bold text-gray-900">პაროლის აღდგენა</h2>
            <p className="mt-2 text-gray-600">
              შეიყვანეთ თქვენი მომხმარებლის სახელი და პაროლის აღდგენის ბმული გაიგზავნება თქვენს ელ. ფოსტაზე
            </p>
          </div>

          {success ? (
            <div className="space-y-6">
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
                <div className="flex">
                  <svg
                    className="h-5 w-5 text-green-400 mr-3"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <div>
                    <p className="font-medium">წარმატებით გაიგზავნა!</p>
                    <p className="text-sm mt-1">
                      პაროლის აღდგენის ბმული გაიგზავნა მისამართზე: <strong>{maskEmail(resetData?.email)}</strong>
                    </p>
                  </div>
                </div>
              </div>


              <div className="text-center">
                <Link to="/login" className="text-sm font-medium text-primary-600 hover:text-primary-700">
                  ← დაბრუნება შესვლის გვერდზე
                </Link>
              </div>
            </div>
          ) : (
            <>
              {error && (
                <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  <p className="text-sm">{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-2">
                    მომხმარებლის სახელი (Username)
                  </label>
                  <input
                    type="text"
                    id="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="input-field"
                    placeholder="შეიყვანეთ თქვენი username"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || !username.trim()}
                  className="w-full btn-primary flex items-center justify-center py-3"
                >
                  {loading ? (
                    <>
                      <LoadingSpinner size="small" />
                      <span className="ml-2">მოძებნა...</span>
                    </>
                  ) : (
                    'აღდგენის ბმულის გაგზავნა'
                  )}
                </button>

                <div className="text-center">
                  <Link
                    to="/login"
                    className="text-sm font-medium text-primary-600 hover:text-primary-700"
                  >
                    ← დაბრუნება შესვლის გვერდზე
                  </Link>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PasswordReset;

