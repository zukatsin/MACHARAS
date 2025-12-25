import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { createPost, updatePost, fetchPostById } from '../../store/slices/postsSlice';
import { postsAPI } from '../../services/api';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const CreatePost = () => {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { currentPost } = useSelector((state) => state.posts);

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    description: '',
    category: 'general',
    tags: '',
    status: 'published',
    allow_comments: true,
    allow_reactions: true,
  });

  const [featuredImage, setFeaturedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isEdit && id) {
      dispatch(fetchPostById(id));
    }
  }, [dispatch, id, isEdit]);

  useEffect(() => {
    if (isEdit && currentPost) {
      setFormData({
        title: currentPost.title || '',
        content: currentPost.content || '',
        description: currentPost.description || '',
        category: currentPost.category || 'general',
        tags: currentPost.tags ? currentPost.tags.join(', ') : '',
        status: currentPost.status || 'published',
        allow_comments: currentPost.allow_comments ?? true,
        allow_reactions: currentPost.allow_reactions ?? true,
      });
      if (currentPost.featured_image) {
        setImagePreview(currentPost.featured_image);
      }
    }
  }, [currentPost, isEdit]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleContentChange = (content) => {
    setFormData({ ...formData, content });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFeaturedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = 'სათაური სავალდებულოა';
    }

    if (formData.title.length > 300) {
      newErrors.title = 'სათაური არ უნდა აღემატებოდეს 300 სიმბოლოს';
    }

    if (!formData.content.trim()) {
      newErrors.content = 'შიგთავსი სავალდებულოა';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setLoading(true);

    try {
      // Backend-ის NewsCreateSerializer მხოლოდ 3 ველს ელოდება:
      // - title (required)
      // - content (required)
      // - is_published (optional)
      
      const postData = {
        title: formData.title,
        content: formData.content,
        is_published: formData.status === 'published', // "published" -> true, "draft" -> false
      };

      if (isEdit) {
        await dispatch(updatePost({ id, postData })).unwrap();
      } else {
        await dispatch(createPost(postData)).unwrap();
      }

      navigate('/posts');
    } catch (error) {
      console.error('Full error:', error);
      console.error('Error response:', error.response);
      
      const errorMessage = error.response?.data?.title?.[0] 
        || error.response?.data?.content?.[0]
        || error.response?.data?.detail
        || error.message 
        || 'პოსტის შენახვა ვერ მოხერხდა';
      
      alert('შეცდომა: ' + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const quillModules = {
    toolbar: [
      [{ header: [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ list: 'ordered' }, { list: 'bullet' }],
      [{ align: [] }],
      ['link', 'image'],
      ['clean'],
    ],
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isEdit ? 'პოსტის რედაქტირება' : 'ახალი პოსტის შექმნა'}
          </h1>
          <p className="mt-1 text-gray-600">შეავსეთ ქვემოთ მოცემული ველები</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Title */}
        <div className="card">
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
            სათაური <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            maxLength={300}
            className={`input-field ${errors.title ? 'border-red-500' : ''}`}
            placeholder="პოსტის სათაური"
          />
          {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title}</p>}
          <p className="mt-1 text-xs text-gray-500">{formData.title.length}/300</p>
        </div>

        {/* Description - Backend-ში არ არსებობს ჯერ */}
        <div className="card" style={{ display: 'none' }}>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
            მოკლე აღწერა (დროებით გამორთულია)
          </label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows={3}
            className="input-field"
            placeholder="პოსტის მოკლე აღწერა (არასავალდებულო)"
          />
        </div>

        {/* Content Editor */}
        <div className="card">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            შიგთავსი <span className="text-red-500">*</span>
          </label>
          <ReactQuill
            theme="snow"
            value={formData.content}
            onChange={handleContentChange}
            modules={quillModules}
            className="bg-white"
          />
          {errors.content && <p className="mt-1 text-sm text-red-600">{errors.content}</p>}
        </div>

        {/* Featured Image - Backend-ში არ არსებობს ჯერ */}
        <div className="card" style={{ display: 'none' }}>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            მთავარი სურათი (დროებით გამორთულია)
          </label>
          <div className="space-y-4">
            {imagePreview && (
              <div className="relative inline-block">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="w-full h-64 object-cover rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => {
                    setFeaturedImage(null);
                    setImagePreview(null);
                  }}
                  className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="input-field"
            />
          </div>
        </div>

        {/* Settings */}
        <div className="card">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Category - Backend-ში არ არსებობს ჯერ */}
            <div style={{ display: 'none' }}>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
                კატეგორია (დროებით გამორთულია)
              </label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="input-field"
              >
                <option value="general">ზოგადი</option>
                <option value="news">სიახლე</option>
                <option value="announcement">განცხადება</option>
                <option value="event">ღონისძიება</option>
              </select>
            </div>

            {/* Status - ✅ Backend-ში არსებობს (is_published) */}
            <div>
              <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-2">
                სტატუსი <span className="text-red-500">*</span>
              </label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="input-field"
              >
                <option value="draft">ნაწყვეტი</option>
                <option value="published">გამოქვეყნებული</option>
              </select>
            </div>
          </div>

          {/* Tags - Backend-ში არ არსებობს ჯერ */}
          <div className="mt-6" style={{ display: 'none' }}>
            <label htmlFor="tags" className="block text-sm font-medium text-gray-700 mb-2">
              ტეგები (დროებით გამორთულია)
            </label>
            <input
              type="text"
              id="tags"
              name="tags"
              value={formData.tags}
              onChange={handleChange}
              className="input-field"
              placeholder="ტეგები გამოყავით მძიმით (მაგ: ტექნოლოგია, სიახლე)"
            />
          </div>

          {/* Checkboxes - Backend-ში არ არსებობს ჯერ */}
          <div className="mt-6 space-y-3" style={{ display: 'none' }}>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="allow_comments"
                name="allow_comments"
                checked={formData.allow_comments}
                onChange={handleChange}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <label htmlFor="allow_comments" className="ml-2 block text-sm text-gray-700">
                კომენტარების დაშვება
              </label>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="allow_reactions"
                name="allow_reactions"
                checked={formData.allow_reactions}
                onChange={handleChange}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <label htmlFor="allow_reactions" className="ml-2 block text-sm text-gray-700">
                რეაქციების დაშვება
              </label>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end space-x-4 card">
          <button
            type="button"
            onClick={() => navigate('/posts')}
            className="btn-secondary"
            disabled={loading}
          >
            გაუქმება
          </button>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? (
              <>
                <LoadingSpinner size="small" />
                <span className="ml-2">შენახვა...</span>
              </>
            ) : isEdit ? (
              'განახლება'
            ) : (
              'გამოქვეყნება'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreatePost;

