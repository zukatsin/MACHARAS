import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { fetchDashboardOverview } from '../store/slices/dashboardSlice';
import { formatDistanceToNow } from 'date-fns';
import { ka, enUS } from 'date-fns/locale';
import LoadingSpinner from '../components/common/LoadingSpinner';

const Dashboard = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);
  const { 
    recentDocuments, 
    activePolls, 
    recentActivity, 
    latestNews, 
    stats,
    loading 
  } = useSelector((state) => state.dashboard);
  const { language, t } = useLanguage();
  
  const dateLocale = language === 'ka' ? ka : enUS;

  useEffect(() => {
    dispatch(fetchDashboardOverview());
  }, [dispatch, location.key]);

  const getCurrentDate = () => {
    const date = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const locale = language === 'ka' ? 'ka-GE' : 'en-US';
    return date.toLocaleDateString(locale, options);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('dashboard.greeting.morning');
    if (hour < 18) return t('dashboard.greeting.afternoon');
    return t('dashboard.greeting.evening');
  };

  const stripHtmlTags = (html) => {
    if (!html) return '';
    const tmp = document.createElement('DIV');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="space-y-8">
      <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-cyan-500 rounded-3xl shadow-2xl p-10 text-white">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h1 className="text-5xl font-bold mb-3">
              {getGreeting()}, {user?.first_name || user?.username || 'მომხმარებელო'}! 👋
            </h1>
            <p className="text-xl text-white/90 mb-6">{getCurrentDate()}</p>
            <p className="text-lg text-white/80">
              {t('dashboard.welcome')}
            </p>
          </div>
          
          <div className="hidden lg:flex gap-6">
            {stats && (
              <>
                <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-6 text-center min-w-[140px]">
                  <div className="text-4xl font-bold mb-2">{latestNews?.length || 0}</div>
                  <div className="text-sm text-white/80">{t('dashboard.newPosts')}</div>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-6 text-center min-w-[140px]">
                  <div className="text-4xl font-bold mb-2">{stats.total_documents || 0}</div>
                  <div className="text-sm text-white/80">{t('dashboard.documents')}</div>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-6 text-center min-w-[140px]">
                  <div className="text-4xl font-bold mb-2">{stats.active_polls_count || 0}</div>
                  <div className="text-sm text-white/80">{t('dashboard.polls')}</div>
                </div>
              </>
            )}
            {!stats && (
              <>
            <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-6 text-center min-w-[140px]">
                  <div className="text-4xl font-bold mb-2">{latestNews?.length || 0}</div>
              <div className="text-sm text-white/80">{t('dashboard.newPosts')}</div>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-6 text-center min-w-[140px]">
                  <div className="text-4xl font-bold mb-2">{recentDocuments?.length || 0}</div>
              <div className="text-sm text-white/80">{t('dashboard.documents')}</div>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-6 text-center min-w-[140px]">
                  <div className="text-4xl font-bold mb-2">{activePolls?.length || 0}</div>
              <div className="text-sm text-white/80">{t('dashboard.polls')}</div>
            </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* News and Posts */}
        <div className="bg-white rounded-3xl shadow-xl p-10 hover:shadow-2xl transition-all duration-300">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-gray-900">{t('dashboard.newsAndPosts')}</h2>
            <Link to="/posts" className="text-sm text-purple-600 hover:text-purple-700 font-semibold transition-colors">
              {t('dashboard.viewAll')} →
            </Link>
          </div>
          <div className="space-y-5">
            {latestNews && latestNews.length > 0 ? (
              latestNews.slice(0, 3).map((post) => (
                <Link
                  key={post.id}
                  to={`/posts/${post.id}`}
                  className="block p-4 border border-gray-200 rounded-lg hover:border-purple-300 hover:shadow-sm transition-all"
                >
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                  </svg>
                </div>
                <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{post.title}</h3>
                      <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                        {stripHtmlTags(post.short_description || post.content)?.substring(0, 100)}
                  </p>
                  <div className="flex items-center mt-2 text-xs text-gray-500">
                        <span>{post.author_name || 'Admin'}</span>
                    <span className="mx-2">•</span>
                        <span>
                          {formatDistanceToNow(new Date(post.created_at), {
                            addSuffix: true,
                            locale: dateLocale,
                          })}
                        </span>
              </div>
            </div>
                  </div>
                </Link>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                  </svg>
                <p>{language === 'ka' ? 'პოსტები არ არის' : 'No posts available'}</p>
              </div>
            )}
          </div>
        </div>

        {/* Active Polls */}
        <div className="bg-white rounded-3xl shadow-xl p-10 hover:shadow-2xl transition-all duration-300">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-gray-900">{t('dashboard.activePolls')}</h2>
            <Link to="/polls" className="text-sm text-purple-600 hover:text-purple-700 font-semibold transition-colors">
              {t('dashboard.viewAll')} →
            </Link>
          </div>
          <div className="space-y-5">
            {activePolls && activePolls.length > 0 ? (
              activePolls.slice(0, 3).map((poll) => (
              <Link
                  key={poll.id}
                  to={`/polls/${poll.id}`}
                  className="block p-4 border border-gray-200 rounded-lg hover:border-cyan-300 hover:shadow-sm transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-cyan-400 to-cyan-500 rounded-lg flex items-center justify-center flex-shrink-0">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
            </div>
                <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{poll.title}</h3>
                      <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                        {poll.description}
                      </p>
                      <div className="flex items-center mt-2 text-xs text-gray-500">
                        <span>{poll.created_by_name || poll.created_by_username}</span>
                        <span className="mx-2">•</span>
                        <span>{poll.time_remaining_display || 'Active'}</span>
                </div>
              </div>
                </div>
                </Link>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p>{language === 'ka' ? 'აქტიური კენჭისყრები არ არის' : 'No active polls'}</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Documents */}
        <div className="bg-white rounded-3xl shadow-xl p-10 hover:shadow-2xl transition-all duration-300">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-gray-900">{t('dashboard.recentDocuments')}</h2>
            <Link to="/documents" className="text-sm text-purple-600 hover:text-purple-700 font-semibold transition-colors">
              {t('dashboard.viewAll')} →
            </Link>
          </div>
          <div className="space-y-5">
            {recentDocuments && recentDocuments.length > 0 ? (
              recentDocuments.slice(0, 5).map((doc) => (
                <div
                  key={doc.id}
                  className="p-4 border border-gray-200 rounded-lg hover:border-purple-300 hover:shadow-sm transition-all cursor-pointer"
            >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 truncate">{doc.name}</h3>
                      <div className="flex items-center mt-1 text-xs text-gray-500">
                        <span>{doc.uploaded_by_name || doc.uploaded_by_username}</span>
                        <span className="mx-2">•</span>
                        <span>
                          {formatDistanceToNow(new Date(doc.uploaded_at), {
                            addSuffix: true,
                            locale: dateLocale,
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
              </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p>{language === 'ka' ? 'დოკუმენტები არ არის' : 'No documents available'}</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-3xl shadow-xl p-10 hover:shadow-2xl transition-all duration-300">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-gray-900">{t('dashboard.recentActivity')}</h2>
            <Link to="/activity-log" className="text-sm text-purple-600 hover:text-purple-700 font-semibold transition-colors">
              {t('dashboard.viewAll')} →
            </Link>
          </div>
          <div className="space-y-4">
            {recentActivity && recentActivity.length > 0 ? (
              recentActivity.slice(0, 5).map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 text-sm">
                  <div className="w-8 h-8 bg-gradient-to-br from-green-400 to-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-gray-900">{activity.description}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {formatDistanceToNow(new Date(activity.created_at), {
                        addSuffix: true,
                        locale: dateLocale,
                      })}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p>{language === 'ka' ? 'აქტივობა არ არის' : 'No recent activity'}</p>
                  </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
