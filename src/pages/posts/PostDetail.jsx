import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchPostById,
  addReaction,
  fetchComments,
  addComment,
  deleteComment,
  deletePost,
} from '../../store/slices/postsSlice';
import { format } from 'date-fns';
import { ka } from 'date-fns/locale';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const PostDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { currentPost, comments, loading } = useSelector((state) => state.posts);
  const { user } = useSelector((state) => state.auth);

  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = user?.role === 'admin';
  const isAuthor = currentPost?.author === user?.id;

  useEffect(() => {
    dispatch(fetchPostById(id));
    dispatch(fetchComments(id));
  }, [dispatch, id]);

  const handleReaction = async (reactionType) => {
    try {
      await dispatch(addReaction({ postId: id, reactionType })).unwrap();
      dispatch(fetchPostById(id)); // Refresh post to get updated reactions
    } catch (error) {
      console.error('Failed to add reaction:', error);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setSubmitting(true);
    try {
      await dispatch(addComment({ postId: id, commentData: { content: commentText } })).unwrap();
      setCommentText('');
      dispatch(fetchComments(id));
    } catch (error) {
      alert('კომენტარის დამატება ვერ მოხერხდა');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!confirm('ნამდვილად გსურთ კომენტარის წაშლა?')) return;

    try {
      await dispatch(deleteComment({ postId: id, commentId })).unwrap();
      dispatch(fetchComments(id));
    } catch (error) {
      alert('კომენტარის წაშლა ვერ მოხერხდა');
    }
  };

  const handleDeletePost = async () => {
    if (!confirm('ნამდვილად გსურთ პოსტის წაშლა?')) return;

    try {
      await dispatch(deletePost(id)).unwrap();
      navigate('/posts');
    } catch (error) {
      alert('პოსტის წაშლა ვერ მოხერხდა');
    }
  };

  if (loading || !currentPost) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner size="large" />
      </div>
    );
  }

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
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back Button */}
      <button
        onClick={() => navigate('/posts')}
        className="text-primary-600 hover:text-primary-700 flex items-center"
      >
        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        უკან დაბრუნება
      </button>

      {/* Post Content */}
      <article className="card">
        {/* Featured Image */}
        {currentPost.featured_image && (
          <img
            src={currentPost.featured_image}
            alt={currentPost.title}
            className="w-full h-96 object-cover rounded-lg mb-6"
          />
        )}

        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            {/* Backend-ში category არ არსებობს ჯერ */}
            {currentPost.category && (
              <span className={`badge ${getCategoryBadgeColor(currentPost.category)}`}>
                {getCategoryLabel(currentPost.category)}
              </span>
            )}
            {/* Backend აბრუნებს is_published boolean-ს */}
            <span className={`badge ${currentPost.is_published ? 'badge-success' : 'badge-warning'}`}>
              {currentPost.is_published ? 'გამოქვეყნებული' : 'ნაწყვეტი'}
            </span>
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-4">{currentPost.title}</h1>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 text-sm text-gray-600">
              <div className="flex items-center">
                <div className="w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center text-white font-medium mr-2">
                  {currentPost.author_name?.charAt(0) || 'A'}
                </div>
                <div>
                  <p className="font-medium text-gray-900">{currentPost.author_name}</p>
                  <p className="text-xs text-gray-500">
                    {format(new Date(currentPost.created_at), 'PPP', { locale: ka })}
                  </p>
                </div>
              </div>
            </div>

            {(isAdmin || isAuthor) && (
              <div className="flex items-center space-x-2">
                <Link
                  to={`/posts/edit/${id}`}
                  className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                    />
                  </svg>
                </Link>
                <button
                  onClick={handleDeletePost}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div
          className="prose max-w-none mb-8"
          dangerouslySetInnerHTML={{ __html: currentPost.content }}
        />

        {/* Tags - Backend-ში არ არსებობს ჯერ */}
        {currentPost.tags && Array.isArray(currentPost.tags) && currentPost.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6 pb-6 border-b border-gray-200">
            {currentPost.tags.map((tag, index) => (
              <span
                key={index}
                className="text-sm px-3 py-1 bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Reactions - Backend-ში არ არსებობს ჯერ */}
        {currentPost.allow_reactions !== false && (
          <div className="flex items-center space-x-4 mb-6 pb-6 border-b border-gray-200">
            <button
              onClick={() => handleReaction('like')}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <span className="text-xl">👍</span>
              <span className="text-sm font-medium">{currentPost.reactions?.like || 0}</span>
            </button>
            <button
              onClick={() => handleReaction('love')}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-red-100 rounded-lg transition-colors"
            >
              <span className="text-xl">❤️</span>
              <span className="text-sm font-medium">{currentPost.reactions?.love || 0}</span>
            </button>
            <button
              onClick={() => handleReaction('celebrate')}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-yellow-100 rounded-lg transition-colors"
            >
              <span className="text-xl">🎉</span>
              <span className="text-sm font-medium">{currentPost.reactions?.celebrate || 0}</span>
            </button>
          </div>
        )}

        {/* Comments Section - Backend-ში არ არსებობს ჯერ */}
        {currentPost.allow_comments !== false && (
          <div>
            <h3 className="text-xl font-semibold text-gray-900 mb-4">
              კომენტარები ({comments.length})
            </h3>

            {/* Add Comment Form */}
            <form onSubmit={handleAddComment} className="mb-6">
              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="დაწერეთ კომენტარი..."
                rows={3}
                className="input-field mb-2"
              />
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'იგზავნება...' : 'კომენტარის დამატება'}
              </button>
            </form>

            {/* Comments List */}
            <div className="space-y-4">
              {comments.map((comment) => (
                <div key={comment.id} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center">
                      <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white text-sm font-medium mr-2">
                        {comment.author_name?.charAt(0) || 'A'}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{comment.author_name}</p>
                        <p className="text-xs text-gray-500">
                          {format(new Date(comment.created_at), 'PPp', { locale: ka })}
                        </p>
                      </div>
                    </div>
                    {(isAdmin || comment.author === user?.id) && (
                      <button
                        onClick={() => handleDeleteComment(comment.id)}
                        className="text-red-600 hover:text-red-700"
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
                  <p className="text-gray-700">{comment.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </article>

      {/* Related Posts */}
      {currentPost.related_posts && currentPost.related_posts.length > 0 && (
        <div className="card">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">დაკავშირებული პოსტები</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentPost.related_posts.map((relatedPost) => (
              <Link
                key={relatedPost.id}
                to={`/posts/${relatedPost.id}`}
                className="p-4 border border-gray-200 rounded-lg hover:border-primary-300 hover:shadow-sm transition-all"
              >
                <h4 className="font-medium text-gray-900 hover:text-primary-600 mb-2">
                  {relatedPost.title}
                </h4>
                <p className="text-sm text-gray-600 line-clamp-2">{relatedPost.description}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default PostDetail;

