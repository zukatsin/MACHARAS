import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { updateProfile, changePassword } from '../../store/slices/usersSlice';
import { updateUser, getCurrentUser } from '../../store/slices/authSlice';
import { usersAPI, authAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useLanguage } from '../../contexts/LanguageContext';

const UserProfile = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState('profile');
  const [profileData, setProfileData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
  });
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [avatar, setAvatar] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (user) {
      setProfileData({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email || '',
        phone: user.phone || '',
      });
      if (user.avatar) {
        setAvatarPreview(user.avatar);
      }
    }
  }, [user]);

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileData({ ...profileData, [name]: value });
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData({ ...passwordData, [name]: value });
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatar(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const validateProfile = () => {
    const newErrors = {};
    if (!profileData.first_name.trim()) newErrors.first_name = 'სახელი სავალდებულოა';
    if (!profileData.last_name.trim()) newErrors.last_name = 'გვარი სავალდებულოა';
    if (!profileData.email.trim()) newErrors.email = 'ელ. ფოსტა სავალდებულოა';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePassword = () => {
    const newErrors = {};
    if (!passwordData.current_password) {
      newErrors.current_password = 'მიმდინარე პაროლი სავალდებულოა';
    }
    if (!passwordData.new_password) {
      newErrors.new_password = 'ახალი პაროლი სავალდებულოა';
    } else if (passwordData.new_password.length < 8) {
      newErrors.new_password = 'პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს';
    }
    if (passwordData.new_password !== passwordData.confirm_password) {
      newErrors.confirm_password = 'პაროლები არ ემთხვევა';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!validateProfile()) return;

    setLoading(true);
    setErrors({});
    setSuccess('');

    try {
      // Upload avatar if changed
      if (avatar) {
        const formData = new FormData();
        formData.append('avatar', avatar);
        await usersAPI.uploadAvatar(formData);
      }

      // Update profile - send to backend
      await dispatch(updateProfile(profileData)).unwrap();
      
      // IMPORTANT: Always fetch fresh user data from backend to get avatar
      const userResponse = await dispatch(getCurrentUser()).unwrap();
      
      // Update was successful
      setSuccess('პროფილი წარმატებით განახლდა!');
      setAvatar(null); // Clear avatar file after successful upload
      
      // Update avatar preview with new avatar from backend
      if (userResponse && userResponse.avatar) {
        setAvatarPreview(userResponse.avatar);
      }
    } catch (error) {
      setErrors({ general: error.message || 'პროფილის განახლება ვერ მოხერხდა' });
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!validatePassword()) return;

    setLoading(true);
    setErrors({});
    setSuccess('');

    try {
      await dispatch(
        changePassword({
          current_password: passwordData.current_password,
          new_password: passwordData.new_password,
        })
      ).unwrap();
      setPasswordData({
        current_password: '',
        new_password: '',
        confirm_password: '',
      });
      setSuccess('პაროლი წარმატებით შეიცვალა!');
    } catch (error) {
      setErrors({ general: error.message || 'პაროლის შეცვლა ვერ მოხერხდა' });
    } finally {
      setLoading(false);
    }
  };

  // Send password reset email to profile email
  const handleSendPasswordReset = async () => {
    if (!profileData.email) {
      setErrors({ general: 'ელ. ფოსტა არ არის მითითებული პროფილში' });
      return;
    }

    setResetLoading(true);
    setErrors({});
    setSuccess('');

    try {
      await authAPI.requestPasswordReset(profileData.email);
      setSuccess(`პაროლის აღდგენის ბმული გაიგზავნა მისამართზე: ${profileData.email}`);
    } catch (error) {
      setErrors({ general: error.response?.data?.message || 'პაროლის აღდგენის მოთხოვნა ვერ მოხერხდა' });
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('profile.settings')}</h1>
        <p className="mt-1 text-gray-600">{t('profile.manageProfile')}</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'profile'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('profile.profileInfo')}
          </button>
          <button
            onClick={() => setActiveTab('password')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'password'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('profile.changePassword')}
          </button>
        </nav>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
          {success}
        </div>
      )}
      {errors.general && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {errors.general}
        </div>
      )}

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <form onSubmit={handleProfileSubmit} className="card space-y-6">
          {/* Avatar */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-4">
              {t('profile.profilePicture')}
            </label>
            <div className="flex items-center space-x-6">
              <div className="relative">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="Avatar"
                    className="w-24 h-24 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-primary-600 flex items-center justify-center text-white text-2xl font-medium">
                    {user?.first_name?.charAt(0)}
                    {user?.last_name?.charAt(0)}
                  </div>
                )}
              </div>
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                  id="avatar-upload"
                />
                <label htmlFor="avatar-upload" className="btn-secondary cursor-pointer">
                  {t('profile.changePicture')}
                </label>
                <p className="mt-2 text-xs text-gray-500">
                  {t('profile.imageFormat')}
                </p>
              </div>
            </div>
          </div>

          {/* Form Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('profile.firstName')} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="first_name"
                value={profileData.first_name}
                onChange={handleProfileChange}
                className={`input-field ${errors.first_name ? 'border-red-500' : ''}`}
              />
              {errors.first_name && (
                <p className="mt-1 text-sm text-red-600">{errors.first_name}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('profile.lastName')} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="last_name"
                value={profileData.last_name}
                onChange={handleProfileChange}
                className={`input-field ${errors.last_name ? 'border-red-500' : ''}`}
              />
              {errors.last_name && (
                <p className="mt-1 text-sm text-red-600">{errors.last_name}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('profile.email')} <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              name="email"
              value={profileData.email}
              onChange={handleProfileChange}
              className={`input-field ${errors.email ? 'border-red-500' : ''}`}
            />
            {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('profile.phoneNumber')}
            </label>
            <input
              type="tel"
              name="phone"
              value={profileData.phone}
              onChange={handleProfileChange}
              className="input-field"
              placeholder="+995 XXX XX XX XX"
            />
          </div>

          <div className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-200">
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? (
                <>
                  <LoadingSpinner size="small" />
                  <span className="ml-2">შენახვა...</span>
                </>
              ) : (
                t('profile.saveChanges')
              )}
            </button>
          </div>
        </form>
      )}

      {/* Password Tab */}
      {activeTab === 'password' && (
        <div className="space-y-6">
          {/* Password Reset via Email */}
          <div className="card">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  პაროლის აღდგენა ელ. ფოსტით
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  დააჭირეთ ღილაკს და პაროლის აღდგენის ბმული გაიგზავნება თქვენს ელ. ფოსტაზე: <strong className="text-gray-900">{profileData.email || 'არ არის მითითებული'}</strong>
                </p>
                <button
                  type="button"
                  onClick={handleSendPasswordReset}
                  disabled={resetLoading || !profileData.email}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {resetLoading ? (
                    <>
                      <LoadingSpinner size="small" />
                      <span className="ml-2">იგზავნება...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                      გაგზავნე აღდგენის ბმული
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-gray-50 text-gray-500">ან შეცვალეთ პაროლი ხელით</span>
            </div>
          </div>

          {/* Manual Password Change Form */}
          <form onSubmit={handlePasswordSubmit} className="card space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('profile.currentPassword')} <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                name="current_password"
                value={passwordData.current_password}
                onChange={handlePasswordChange}
                className={`input-field ${errors.current_password ? 'border-red-500' : ''}`}
              />
              {errors.current_password && (
                <p className="mt-1 text-sm text-red-600">{errors.current_password}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('profile.newPassword')} <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                name="new_password"
                value={passwordData.new_password}
                onChange={handlePasswordChange}
                className={`input-field ${errors.new_password ? 'border-red-500' : ''}`}
              />
              {errors.new_password && (
                <p className="mt-1 text-sm text-red-600">{errors.new_password}</p>
              )}
              <p className="mt-2 text-xs text-gray-500">
                {t('profile.passwordRequirements')}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('profile.confirmNewPassword')} <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                name="confirm_password"
                value={passwordData.confirm_password}
                onChange={handlePasswordChange}
                className={`input-field ${errors.confirm_password ? 'border-red-500' : ''}`}
              />
              {errors.confirm_password && (
                <p className="mt-1 text-sm text-red-600">{errors.confirm_password}</p>
              )}
            </div>

            <div className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-200">
              <button type="submit" disabled={loading} className="btn-primary">
                {loading ? (
                  <>
                    <LoadingSpinner size="small" />
                    <span className="ml-2">შენახვა...</span>
                  </>
                ) : (
                  t('profile.changePassword')
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Account Info */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('profile.accountInfo')}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-500">{t('profile.username')}</p>
            <p className="font-medium text-gray-900">@{user?.username}</p>
          </div>
          <div>
            <p className="text-gray-500">{t('profile.role')}</p>
            <p className="font-medium text-gray-900 capitalize">
              {user?.role === 'admin' ? t('users.admin') : t('profile.employee')}
            </p>
          </div>
          <div>
            <p className="text-gray-500">{t('profile.registrationDate')}</p>
            <p className="font-medium text-gray-900">
              {user?.created_at
                ? new Date(user.created_at).toLocaleDateString('ka-GE')
                : '-'}
            </p>
          </div>
          <div>
            <p className="text-gray-500">{t('profile.lastLogin')}</p>
            <p className="font-medium text-gray-900">
              {user?.last_login
                ? new Date(user.last_login).toLocaleDateString('ka-GE')
                : '-'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;

