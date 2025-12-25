import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchPosts, deletePost } from '../../store/slices/postsSlice';
import { formatDistanceToNow } from 'date-fns';
import { ka, enUS } from 'date-fns/locale';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useLanguage } from '../../contexts/LanguageContext';

const PostsList = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  
  const dispatch = useDispatch();
  const { posts, loading } = useSelector((state) => state.posts);
  const { user } = useSelector((state) => state.auth);
  const { language, t } = useLanguage();

  const isAdmin = user?.role === 'admin';
  const isStaff = user?.is_staff || user?.role === 'admin';
  const dateLocale = language === 'ka' ? ka : enUS;

  // Safety check: ensure posts is an array
  const safePosts = Array.isArray(posts) ? posts : [];

  // Helper function: HTML ტეგების წაშლა plain text-ისთვის
  const stripHtmlTags = (html) => {
    if (!html) return '';
    const tmp = document.createElement('DIV');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  };

  const handleDeletePost = async (e, postId, postTitle) => {
    e.preventDefault(); // Prevent navigation
    e.stopPropagation(); // Stop event bubbling

    if (!window.confirm(`დარწმუნებული ხართ რომ გსურთ წაშალოთ post: "${postTitle}"?`)) {
      return;
    }

    try {
      await dispatch(deletePost(postId)).unwrap();
      alert('Post წარმატებით წაიშალა!');
      // Refresh posts
      dispatch(fetchPosts({ 
        search: searchTerm,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        ordering: sortBy === 'newest' ? '-created_at' : 'created_at',
      }));
    } catch (error) {
      alert('Post-ის წაშლა ვერ მოხერხდა: ' + (error.message || error));
    }
  };

  const categories = [
    { value: 'all', label: t('posts.allCategories') },
    { value: 'news', label: t('posts.title') },
    { value: 'announcement', label: 'Announcements' },
    { value: 'event', label: 'Events' },
    { value: 'general', label: 'General' },
  ];

  useEffect(() => {
    dispatch(fetchPosts({ 
      search: searchTerm,
      category: selectedCategory !== 'all' ? selectedCategory : undefined,
      ordering: sortBy === 'newest' ? '-created_at' : 'created_at',
    }));
  }, [dispatch, searchTerm, selectedCategory, sortBy]);

  const getCategoryBadgeColor = (category) => {
    const colors = {
      news: 'badge-info',
      announcement: 'badge-warning',
      event: 'badge-success',
      general: 'badge-info',
    };
    return colors[category] || 'badge-info';
  };

  const getCategoryLabel = (category) => {
    const labels = {
      news: 'სიახლე',
      announcement: 'განცხადება',
      event: 'ღონისძიება',
      general: 'ზოგადი',
    };
    return labels[category] || category;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('posts.newsAndPosts')}</h1>
          <p className="mt-1 text-gray-600">{t('posts.companyNews')}</p>
        </div>
        {isAdmin && (
          <Link to="/posts/create" className="btn-primary">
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
            {t('posts.createNew')}
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search */}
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
                placeholder={t('posts.searchByTitle')}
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

          {/* Category Filter */}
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

          {/* Sort */}
          <div>
            <label htmlFor="sort" className="block text-sm font-medium text-gray-700 mb-2">
              {t('posts.sort')}
            </label>
            <select
              id="sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-field"
            >
              <option value="newest">{t('posts.newestFirst')}</option>
              <option value="oldest">{t('posts.oldestFirst')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Posts List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="large" />
        </div>
      ) : safePosts.length > 0 ? (
        <div className="space-y-6">
          {safePosts.map((post) => (
            <Link
              key={post.id}
              to={`/posts/${post.id}`}
              className="card hover:shadow-xl transition-shadow block relative"
            >
              {/* Delete button for staff - top right corner */}
              {isStaff && (
                <button
                  onClick={(e) => handleDeletePost(e, post.id, post.title)}
                  className="absolute top-4 right-4 p-2 border border-red-300 rounded-lg hover:bg-red-50 text-red-600 bg-white shadow-sm z-10"
                  title="Post-ის წაშლა"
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

              <div className="flex flex-col md:flex-row gap-6">
                {/* Featured Image - Backend-ში არ არსებობს ჯერ */}
                {post.featured_image && (
                  <div className="md:w-64 h-48 flex-shrink-0">
                    <img
                      src={post.featured_image}
                      alt={post.title}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  </div>
                )}

                {/* Content */}
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        {/* Backend-ში category არ არსებობს ჯერ */}
                        {post.category && (
                          <span className={`badge ${getCategoryBadgeColor(post.category)}`}>
                            {getCategoryLabel(post.category)}
                          </span>
                        )}
                        {/* Backend აბრუნებს is_published boolean-ს */}
                        <span className={`badge ${post.is_published ? 'badge-success' : 'badge-warning'}`}>
                          {post.is_published ? t('published') || 'გამოქვეყნებული' : t('draft') || 'ნაწყვეტი'}
                        </span>
                      </div>
                      <h2 className="text-xl font-semibold text-gray-900 hover:text-primary-600 transition-colors">
                        {post.title}
                      </h2>
                    </div>
                  </div>

                  <p className="text-gray-600 line-clamp-3 mb-4">
                    {stripHtmlTags(post.short_description || post.description || post.content)?.substring(0, 200) + (stripHtmlTags(post.content)?.length > 200 ? '...' : '')}
                  </p>

                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center">
                        <svg
                          className="w-5 h-5 mr-1 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                        {post.author_name || 'უცნობი'}
                      </div>
                      <div className="flex items-center">
                        <svg
                          className="w-5 h-5 mr-1 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                        {formatDistanceToNow(new Date(post.created_at), {
                          addSuffix: true,
                          locale: dateLocale,
                        })}
                      </div>
                    </div>

                    {/* Reactions & Comments - Backend-ში არ არსებობს ჯერ */}
                    <div className="flex items-center space-x-4">
                      {post.reactions_count > 0 && (
                        <div className="flex items-center">
                          <svg
                            className="w-5 h-5 mr-1 text-red-500"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {post.reactions_count}
                        </div>
                      )}
                      {post.comments_count > 0 && (
                        <div className="flex items-center">
                          <svg
                            className="w-5 h-5 mr-1 text-gray-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"
                            />
                          </svg>
                          {post.comments_count}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Tags - Backend-ში არ არსებობს ჯერ */}
                  {post.tags && Array.isArray(post.tags) && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {post.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Link>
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
              d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
            />
          </svg>
          <p className="text-gray-500">{t('posts.noResults')}</p>
        </div>
      )}
    </div>
  );
};

export default PostsList;

