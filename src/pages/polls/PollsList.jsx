import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchPolls, deletePoll } from '../../store/slices/pollsSlice';
import { formatDistanceToNow } from 'date-fns';
import { ka, enUS } from 'date-fns/locale';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useLanguage } from '../../contexts/LanguageContext';

const PollsList = () => {
  const [activeTab, setActiveTab] = useState('active');
  const dispatch = useDispatch();
  const { polls, loading, votedPolls } = useSelector((state) => state.polls);
  const { user } = useSelector((state) => state.auth);
  const { language, t } = useLanguage();

  const isAdmin = user?.role === 'admin';
  const isStaff = user?.is_staff || user?.role === 'admin';
  const dateLocale = language === 'ka' ? ka : enUS;

  // Safety check: ensure polls and votedPolls are arrays
  const safePolls = Array.isArray(polls) ? polls : [];
  const safeVotedPolls = Array.isArray(votedPolls) ? votedPolls : [];

  useEffect(() => {
    dispatch(fetchPolls({ status: activeTab }));
  }, [dispatch, activeTab]);

  const handleDeletePoll = async (pollId, pollTitle) => {
    if (!window.confirm(`დარწმუნებული ხართ რომ გსურთ წაშალოთ poll: "${pollTitle}"?`)) {
      return;
    }

    try {
      await dispatch(deletePoll(pollId)).unwrap();
      alert('Poll წარმატებით წაიშალა!');
      // Refresh polls
      dispatch(fetchPolls({ status: activeTab }));
    } catch (error) {
      alert('Poll-ის წაშლა ვერ მოხერხდა: ' + (error.message || error));
    }
  };

  const activePolls = safePolls.filter((poll) => poll.status === 'active');
  const completedPolls = safePolls.filter((poll) => poll.status === 'completed');
  const displayPolls = activeTab === 'active' ? activePolls : completedPolls;

  // Use ONLY backend's user_voted field (ignore localStorage)
  const hasVoted = (poll) => poll.user_voted === true;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('polls.title')}</h1>
          <p className="mt-1 text-gray-600">{t('polls.participate')}</p>
        </div>
        {isAdmin && (
          <Link to="/polls/create" className="btn-primary">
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
            ახალი კენჭისყრა
          </Link>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('active')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'active'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('polls.activePolls')}
            <span className="ml-2 py-0.5 px-2 rounded-full text-xs bg-primary-100 text-primary-800">
              {activePolls.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('completed')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'completed'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('polls.completedPolls')}
            <span className="ml-2 py-0.5 px-2 rounded-full text-xs bg-gray-100 text-gray-800">
              {completedPolls.length}
            </span>
          </button>
        </nav>
      </div>

      {/* Polls List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="large" />
        </div>
      ) : displayPolls.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayPolls.map((poll) => (
            <div key={poll.id} className="card hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{poll.title}</h3>
                  {poll.description && (
                    <p className="text-sm text-gray-600 line-clamp-2">{poll.description}</p>
                  )}
                </div>
                <span
                  className={`badge ${
                    poll.status === 'active' ? 'badge-success' : 'badge-info'
                  }`}
                >
                  {poll.status === 'active' ? 'აქტიური' : 'დასრულებული'}
                </span>
              </div>

              <div className="space-y-2 text-sm text-gray-600 mb-4">
                <div className="flex items-center">
                  <svg
                    className="w-4 h-4 mr-2 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  {poll.status === 'active' ? (
                    <span>
                      დარჩენილი:{' '}
                      {formatDistanceToNow(new Date(poll.end_date), { locale: dateLocale })}
                    </span>
                  ) : (
                    <span>
                      დასრულდა{' '}
                      {formatDistanceToNow(new Date(poll.end_date), {
                        addSuffix: true,
                        locale: dateLocale,
                      })}
                    </span>
                  )}
                </div>
                <div className="flex items-center">
                  <svg
                    className="w-4 h-4 mr-2 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                  <span>ხმები: {poll.total_votes || 0}</span>
                </div>
                <div className="flex items-center">
                  <svg
                    className="w-4 h-4 mr-2 text-gray-400"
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
                  <span>
                    ტიპი: {poll.poll_type === 'single' ? 'ერთი არჩევანი' : 'მრავალი არჩევანი'}
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {poll.status === 'active' && !hasVoted(poll) ? (
                  <Link to={`/polls/${poll.id}`} className="flex-1 btn-primary text-center">
                    ხმის მიცემა
                  </Link>
                ) : (
                  <Link to={`/polls/${poll.id}`} className="flex-1 btn-secondary text-center">
                    შედეგების ნახვა
                  </Link>
                )}
                {poll.share_link && (
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(poll.share_link);
                      alert('ლინკი დაკოპირდა!');
                    }}
                    className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                    title="ლინკის კოპირება"
                  >
                    <svg
                      className="w-5 h-5 text-gray-600"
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
                  </button>
                )}
                {isStaff && (
                  <button
                    onClick={() => handleDeletePoll(poll.id, poll.title)}
                    className="p-2 border border-red-300 rounded-lg hover:bg-red-50 text-red-600"
                    title="Poll-ის წაშლა"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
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

              {hasVoted(poll.id) && (
                <div className="mt-3 text-xs text-green-600 flex items-center">
                  <svg
                    className="w-4 h-4 mr-1"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  თქვენ უკვე მიეცით ხმა
                </div>
              )}
            </div>
          ))}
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
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
            />
          </svg>
          <p className="text-gray-500">
            {activeTab === 'active'
              ? t('polls.noActivePolls')
              : t('polls.noActivePolls')}
          </p>
        </div>
      )}
    </div>
  );
};

export default PollsList;

