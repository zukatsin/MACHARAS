import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchUsers, createUser, updateUser, deleteUser } from '../../store/slices/usersSlice';
import { formatDistanceToNow } from 'date-fns';
import { ka } from 'date-fns/locale';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const UsersList = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [formData, setFormData] = useState({
    id: null,
    first_name: '',
    last_name: '',
    username: '',
    email: '',
    password: '',
    confirm_password: '',
    role: 'employee',
    status: 'active',
  });
  const [errors, setErrors] = useState({});

  const dispatch = useDispatch();
  const { users, loading } = useSelector((state) => state.users);

  // Safety check: ensure users is an array
  const safeUsers = Array.isArray(users) ? users : [];

  useEffect(() => {
    dispatch(fetchUsers({ search: searchTerm, role: roleFilter, status: statusFilter }));
  }, [dispatch, searchTerm, roleFilter, statusFilter]);

  const handleOpenModal = (user = null) => {
    if (user) {
      setIsEdit(true);
      setFormData({
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        username: user.username,
        email: user.email,
        password: '',
        confirm_password: '',
        role: user.role,
        status: user.status,
      });
    } else {
      setIsEdit(false);
      setFormData({
        id: null,
        first_name: '',
        last_name: '',
        username: '',
        email: '',
        password: '',
        confirm_password: '',
        role: 'employee',
        status: 'active',
      });
    }
    setErrors({});
    setModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.first_name.trim()) newErrors.first_name = 'სახელი სავალდებულოა';
    if (!formData.last_name.trim()) newErrors.last_name = 'გვარი სავალდებულოა';
    if (!formData.username.trim()) newErrors.username = 'მომხმარებლის სახელი სავალდებულოა';
    if (!formData.email.trim()) newErrors.email = 'ელ. ფოსტა სავალდებულოა';
    
    if (!isEdit) {
      if (!formData.password) {
        newErrors.password = 'პაროლი სავალდებულოა';
      } else if (formData.password.length < 8) {
        newErrors.password = 'პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს';
      }
      if (formData.password !== formData.confirm_password) {
        newErrors.confirm_password = 'პაროლები არ ემთხვევა';
      }
    } else if (formData.password && formData.password !== formData.confirm_password) {
      newErrors.confirm_password = 'პაროლები არ ემთხვევა';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const userData = {
      first_name: formData.first_name,
      last_name: formData.last_name,
      username: formData.username,
      email: formData.email,
      role: formData.role,
      status: formData.status,
    };

    if (formData.password) {
      userData.password = formData.password;
    }

    try {
      if (isEdit) {
        await dispatch(updateUser({ id: formData.id, userData })).unwrap();
      } else {
        await dispatch(createUser(userData)).unwrap();
      }
      setModalOpen(false);
      dispatch(fetchUsers({}));
    } catch (error) {
      alert('შეცდომა: ' + (error.message || 'ოპერაცია ვერ შესრულდა'));
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('ნამდვილად გსურთ მომხმარებლის წაშლა?')) return;

    try {
      await dispatch(deleteUser(id)).unwrap();
      dispatch(fetchUsers({}));
    } catch (error) {
      alert('წაშლა ვერ მოხერხდა');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">მომხმარებლების მართვა</h1>
          <p className="mt-1 text-gray-600">სისტემის მომხმარებლების მართვა და ადმინისტრირება</p>
        </div>
        <button onClick={() => handleOpenModal()} className="btn-primary">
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
              d="M12 4v16m8-8H4"
            />
          </svg>
          ახალი მომხმარებელი
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">ძიება</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="სახელი, ელ. ფოსტა..."
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">როლი</label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="input-field"
            >
              <option value="all">ყველა</option>
              <option value="admin">ადმინი</option>
              <option value="employee">თანამშრომელი</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">სტატუსი</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field"
            >
              <option value="all">ყველა</option>
              <option value="active">აქტიური</option>
              <option value="inactive">არააქტიური</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="large" />
        </div>
      ) : safeUsers.length > 0 ? (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  მომხმარებელი
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  ელ. ფოსტა
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  როლი
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  სტატუსი
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  ბოლო შესვლა
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                  მოქმედებები
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {safeUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 rounded-full bg-primary-600 flex items-center justify-center text-white font-medium">
                        {user.avatar ? (
                          <img
                            src={user.avatar}
                            alt={user.full_name}
                            className="h-10 w-10 rounded-full object-cover"
                          />
                        ) : (
                          `${user.first_name?.charAt(0)}${user.last_name?.charAt(0)}`
                        )}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{user.full_name}</div>
                        <div className="text-sm text-gray-500">@{user.username}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {user.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`badge ${
                        user.role === 'admin' ? 'badge-warning' : 'badge-info'
                      }`}
                    >
                      {user.role === 'admin' ? 'ადმინი' : 'თანამშრომელი'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`badge ${
                        user.status === 'active' ? 'badge-success' : 'badge-danger'
                      }`}
                    >
                      {user.status === 'active' ? 'აქტიური' : 'არააქტიური'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.last_login
                      ? formatDistanceToNow(new Date(user.last_login), {
                          addSuffix: true,
                          locale: ka,
                        })
                      : 'არასოდეს'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => handleOpenModal(user)}
                      className="text-primary-600 hover:text-primary-900 mr-3"
                    >
                      რედაქტირება
                    </button>
                    <button
                      onClick={() => handleDelete(user.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      წაშლა
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
              d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
            />
          </svg>
          <p className="text-gray-500">მომხმარებლები არ მოიძებნა</p>
        </div>
      )}

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">
                {isEdit ? 'მომხმარებლის რედაქტირება' : 'ახალი მომხმარებლის დამატება'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600">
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

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    სახელი <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleChange}
                    className={`input-field ${errors.first_name ? 'border-red-500' : ''}`}
                  />
                  {errors.first_name && (
                    <p className="mt-1 text-sm text-red-600">{errors.first_name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    გვარი <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleChange}
                    className={`input-field ${errors.last_name ? 'border-red-500' : ''}`}
                  />
                  {errors.last_name && (
                    <p className="mt-1 text-sm text-red-600">{errors.last_name}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  მომხმარებლის სახელი <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  disabled={isEdit}
                  className={`input-field ${errors.username ? 'border-red-500' : ''} ${
                    isEdit ? 'bg-gray-100' : ''
                  }`}
                />
                {errors.username && (
                  <p className="mt-1 text-sm text-red-600">{errors.username}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ელ. ფოსტა <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={`input-field ${errors.email ? 'border-red-500' : ''}`}
                />
                {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    პაროლი {!isEdit && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className={`input-field ${errors.password ? 'border-red-500' : ''}`}
                    placeholder={isEdit ? 'დატოვეთ ცარიელი თუ არ გსურთ შეცვლა' : ''}
                  />
                  {errors.password && (
                    <p className="mt-1 text-sm text-red-600">{errors.password}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    პაროლის დადასტურება {!isEdit && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="password"
                    name="confirm_password"
                    value={formData.confirm_password}
                    onChange={handleChange}
                    className={`input-field ${errors.confirm_password ? 'border-red-500' : ''}`}
                  />
                  {errors.confirm_password && (
                    <p className="mt-1 text-sm text-red-600">{errors.confirm_password}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">როლი</label>
                  <select name="role" value={formData.role} onChange={handleChange} className="input-field">
                    <option value="employee">თანამშრომელი</option>
                    <option value="admin">ადმინი</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">სტატუსი</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="input-field"
                  >
                    <option value="active">აქტიური</option>
                    <option value="inactive">არააქტიური</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-4 pt-6">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  გაუქმება
                </button>
                <button type="submit" className="btn-primary">
                  {isEdit ? 'განახლება' : 'შექმნა'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersList;

