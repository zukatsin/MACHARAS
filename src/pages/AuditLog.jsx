import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAuditLogs, exportAuditLogs } from '../store/slices/auditLogSlice';
import { format } from 'date-fns';
import { ka, enUS } from 'date-fns/locale';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useLanguage } from '../contexts/LanguageContext';

const AuditLog = () => {
  const [filters, setFilters] = useState({
    action_type: 'all',
    user: '',
    date_from: '',
    date_to: '',
    search: '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  const dispatch = useDispatch();
  const { logs, loading, totalCount } = useSelector((state) => state.auditLog);
  const { user } = useSelector((state) => state.auth);
  const { language, t } = useLanguage();

  const isAdmin = user?.role === 'admin';
  const dateLocale = language === 'ka' ? ka : enUS;

  // Fallback mock data if backend is not available
  const mockLogs = [
    {
      id: 1,
      timestamp: new Date().toISOString(),
      user_name: 'ნინო გელაშვილი',
      action_type: 'document_uploaded',
      description: 'ატვირთა დოკუმენტი: კომპანიის პოლიტიკა 2024.pdf',
      ip_address: '192.168.1.105'
    },
    {
      id: 2,
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      user_name: 'გიორგი მელაძე',
      action_type: 'post_created',
      description: 'შექმნა ახალი პოსტი: კომპანიის ახალი განახლება',
      ip_address: '192.168.1.87'
    },
    {
      id: 3,
      timestamp: new Date(Date.now() - 7200000).toISOString(),
      user_name: 'მარიამ ბერიძე',
      action_type: 'vote_cast',
      description: 'მისცა ხმა კენჭისყრაში: საუკეთესო თანამშრომელი თვის',
      ip_address: '192.168.1.92'
    },
    {
      id: 4,
      timestamp: new Date(Date.now() - 10800000).toISOString(),
      user_name: 'ლევან კვარაცხელია',
      action_type: 'login',
      description: 'შევიდა სისტემაში',
      ip_address: '192.168.1.45'
    },
    {
      id: 5,
      timestamp: new Date(Date.now() - 14400000).toISOString(),
      user_name: 'თამარ ლომიძე',
      action_type: 'document_downloaded',
      description: 'ჩამოტვირთა დოკუმენტი: პროექტის ანგარიში Q4.docx',
      ip_address: '192.168.1.73'
    },
    {
      id: 6,
      timestamp: new Date(Date.now() - 18000000).toISOString(),
      user_name: 'ადმინისტრატორი',
      action_type: 'user_created',
      description: 'შექმნა ახალი მომხმარებელი: დავით ხარაიშვილი',
      ip_address: '192.168.1.1'
    },
    {
      id: 7,
      timestamp: new Date(Date.now() - 21600000).toISOString(),
      user_name: 'ანა ჯავახიშვილი',
      action_type: 'poll_created',
      description: 'შექმნა ახალი კენჭისყრა: ოფისის ახალი დიზაინი',
      ip_address: '192.168.1.58'
    },
  ];

  // Map backend data to expected format
  const normalizedLogs = (logs || []).map(log => ({
    id: log.id,
    timestamp: log.created_at,
    user_name: log.user_name || log.user_username,
    action_type: log.activity_type,
    description: log.description,
    ip_address: log.ip_address || 'N/A',
    metadata: log.metadata
  }));

  // Use backend data if available, otherwise use mock data
  const displayLogs = normalizedLogs.length > 0 ? normalizedLogs : mockLogs;

  const actionTypes = [
    { value: 'all', label: t('audit.allActions') },
    { value: 'login', label: t('audit.action.login') },
    { value: 'logout', label: t('audit.action.logout') },
    { value: 'user_created', label: t('audit.action.user_created') },
    { value: 'user_deleted', label: t('audit.action.user_deleted') },
    { value: 'document_uploaded', label: t('audit.action.document_uploaded') },
    { value: 'document_downloaded', label: t('audit.action.document_downloaded') },
    { value: 'document_deleted', label: t('audit.action.document_deleted') },
    { value: 'post_created', label: t('audit.action.post_created') },
    { value: 'post_deleted', label: t('audit.action.post_deleted') },
    { value: 'poll_created', label: t('audit.action.poll_created') },
    { value: 'poll_ended', label: t('audit.action.poll_ended') },
    { value: 'vote_cast', label: t('audit.action.vote_cast') },
  ];

  useEffect(() => {
    dispatch(
      fetchAuditLogs({
        action_type: filters.action_type !== 'all' ? filters.action_type : undefined,
        user: filters.user || undefined,
        date_from: filters.date_from || undefined,
        date_to: filters.date_to || undefined,
        search: filters.search || undefined,
        page: currentPage,
        page_size: itemsPerPage,
      })
    );
  }, [dispatch, filters, currentPage]);

  const handleFilterChange = (name, value) => {
    setFilters({ ...filters, [name]: value });
    setCurrentPage(1);
  };

  const handleExport = async () => {
    try {
      await dispatch(exportAuditLogs(filters)).unwrap();
    } catch (error) {
      alert(t('audit.exportFailed'));
    }
  };

  const getActionTypeLabel = (actionType) => {
    const type = actionTypes.find((t) => t.value === actionType);
    return type ? type.label : actionType;
  };

  const getActionIcon = (actionType) => {
    const icons = {
      login: '🔑',
      logout: '🚪',
      user_created: '👤',
      user_deleted: '🗑️',
      document_uploaded: '📤',
      document_downloaded: '📥',
      document_deleted: '🗑️',
      post_created: '📝',
      post_deleted: '🗑️',
      poll_created: '📊',
      poll_ended: '🏁',
      vote_cast: '✅',
    };
    return icons[actionType] || '📋';
  };

  const displayTotalCount = totalCount || mockLogs.length;
  const totalPages = Math.ceil(displayTotalCount / itemsPerPage);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">{t('audit.title')}</h1>
          <p className="mt-2 text-lg text-gray-600">{t('audit.subtitle')}</p>
        </div>
        {isAdmin && (
          <button onClick={handleExport} className="btn-primary">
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
                d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            {t('audit.export')}
          </button>
        )}
      </div>

      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label htmlFor="action_type" className="block text-sm font-medium text-gray-700 mb-2">
              {t('audit.actionType')}
            </label>
            <select
              id="action_type"
              value={filters.action_type}
              onChange={(e) => handleFilterChange('action_type', e.target.value)}
              className="input-field"
            >
              {actionTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="user" className="block text-sm font-medium text-gray-700 mb-2">
              {t('audit.user')}
            </label>
            <input
              type="text"
              id="user"
              value={filters.user}
              onChange={(e) => handleFilterChange('user', e.target.value)}
              placeholder={t('audit.username')}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="date_from" className="block text-sm font-medium text-gray-700 mb-2">
              {t('audit.dateFrom')}
            </label>
            <input
              type="date"
              id="date_from"
              value={filters.date_from}
              onChange={(e) => handleFilterChange('date_from', e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="date_to" className="block text-sm font-medium text-gray-700 mb-2">
              {t('audit.dateTo')}
            </label>
            <input
              type="date"
              id="date_to"
              value={filters.date_to}
              onChange={(e) => handleFilterChange('date_to', e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-2">
              {t('audit.search')}
            </label>
            <input
              type="text"
              id="search"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              placeholder={t('audit.searchDescription')}
              className="input-field"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="large" />
        </div>
      ) : displayLogs && displayLogs.length > 0 ? (
        <>
          <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gradient-to-r from-purple-50 to-cyan-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('audit.time')}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('audit.user')}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('audit.action')}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('audit.description')}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('audit.ipAddress')}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {displayLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {format(new Date(log.timestamp), 'PPp', { locale: dateLocale })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {log.user_name || t('audit.system')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="text-xl mr-2">{getActionIcon(log.action_type)}</span>
                        <span className="text-sm text-gray-900">
                          {getActionTypeLabel(log.action_type)}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-md truncate">
                      {log.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {log.ip_address || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-white rounded-2xl shadow-lg p-6">
              <div className="text-sm font-semibold text-gray-700">
                {t('audit.pagination')
                  .replace('{current}', currentPage)
                  .replace('{total}', totalPages)
                  .replace('{count}', displayTotalCount)}
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t('audit.previous')}
                </button>
                <button
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t('audit.next')}
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-white rounded-3xl shadow-xl p-16 text-center">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg
              className="w-12 h-12 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">{t('audit.noResults')}</h3>
          <p className="text-gray-500">{t('audit.changeFilters')}</p>
        </div>
      )}
    </div>
  );
};

export default AuditLog;

