import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { resetPassword, clearError } from '../../store/slices/authSlice';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const PasswordResetConfirm = () => {
  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: '',
  });
  const [validationError, setValidationError] = useState('');
  const [success, setSuccess] = useState(false);

  const { token: urlToken } = useParams();
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email');
  // Support both URL param and query param for token
  const token = urlToken || searchParams.get('token');
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { loading, error } = useSelector((state) => state.auth);

  useEffect(() => {
    return () => {
      dispatch(clearError());
    };
  }, [dispatch]);

  const validatePassword = (password) => {
    if (password.length < 8) {
      return 'პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს';
    }
    if (!/[A-Z]/.test(password)) {
      return 'პაროლი უნდა შეიცავდეს მინიმუმ 1 დიდ ასოს';
    }
    if (!/[0-9]/.test(password)) {
      return 'პაროლი უნდა შეიცავდეს მინიმუმ 1 ციფრს';
    }
    return '';
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setValidationError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!email) {
      setValidationError('იმეილი არ არის მითითებული. გთხოვთ გამოიყენოთ სწორი აღდგენის ბმული.');
      return;
    }

    if (!token) {
      setValidationError('ტოკენი არ არის მითითებული. გთხოვთ გამოიყენოთ სწორი აღდგენის ბმული.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setValidationError('პაროლები არ ემთხვევა');
      return;
    }

    const passwordError = validatePassword(formData.password);
    if (passwordError) {
      setValidationError(passwordError);
      return;
    }

    try {
      await dispatch(resetPassword({ 
        email, 
        token, 
        password: formData.password,
        confirmPassword: formData.confirmPassword
      })).unwrap();
      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (err) {
      console.error('Password reset failed:', err);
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
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <h2 className="text-3xl font-bold text-gray-900">ახალი პაროლის დაყენება</h2>
            <p className="mt-2 text-gray-600">შეიყვანეთ თქვენი ახალი პაროლი</p>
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
                    <p className="font-medium">პაროლი წარმატებით შეიცვალა!</p>
                    <p className="text-sm mt-1">თქვენ გადამისამართდებით შესვლის გვერდზე...</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {(error || validationError) && (
                <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  <p className="text-sm">{error || validationError}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    ახალი პაროლი
                  </label>
                  <input
                    type="password"
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    minLength={8}
                    className="input-field"
                    placeholder="მინიმუმ 8 სიმბოლო"
                  />
                  <p className="mt-2 text-xs text-gray-500">
                    პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს, 1 დიდ ასოს და 1 ციფრს
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    პაროლის დადასტურება
                  </label>
                  <input
                    type="password"
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                    minLength={8}
                    className="input-field"
                    placeholder="გაიმეორეთ პაროლი"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full btn-primary flex items-center justify-center py-3"
                >
                  {loading ? (
                    <>
                      <LoadingSpinner size="small" />
                      <span className="ml-2">შენახვა...</span>
                    </>
                  ) : (
                    'პაროლის შეცვლა'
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

export default PasswordResetConfirm;

