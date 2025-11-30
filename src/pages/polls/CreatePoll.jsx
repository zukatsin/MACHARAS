import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { createPoll, updatePoll } from '../../store/slices/pollsSlice';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const CreatePoll = () => {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    poll_type: 'single',
    start_date: '',
    end_date: '',
    allow_anonymous: false,
    max_selections: 1,
  });

  const [options, setOptions] = useState([
    { id: 1, text: '' },
    { id: 2, text: '' },
  ]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleOptionChange = (id, value) => {
    setOptions(options.map((opt) => (opt.id === id ? { ...opt, text: value } : opt)));
  };

  const addOption = () => {
    if (options.length < 10) {
      setOptions([...options, { id: Date.now(), text: '' }]);
    }
  };

  const removeOption = (id) => {
    if (options.length > 2) {
      setOptions(options.filter((opt) => opt.id !== id));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = 'სათაური სავალდებულოა';
    }

    if (formData.title.length > 200) {
      newErrors.title = 'სათაური არ უნდა აღემატებოდეს 200 სიმბოლოს';
    }

    if (formData.description.length > 1000) {
      newErrors.description = 'აღწერა არ უნდა აღემატებოდეს 1000 სიმბოლოს';
    }

    if (!formData.start_date) {
      newErrors.start_date = 'დაწყების თარიღი სავალდებულოა';
    }

    if (!formData.end_date) {
      newErrors.end_date = 'დასრულების თარიღი სავალდებულოა';
    }

    if (formData.start_date && formData.end_date) {
      if (new Date(formData.end_date) <= new Date(formData.start_date)) {
        newErrors.end_date = 'დასრულების თარიღი უნდა იყოს დაწყების თარიღის შემდეგ';
      }
    }

    const filledOptions = options.filter((opt) => opt.text.trim());
    if (filledOptions.length < 2) {
      newErrors.options = 'მინიმუმ 2 ვარიანტი სავალდებულოა';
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

    const pollData = {
      ...formData,
      options: options.filter((opt) => opt.text.trim()).map((opt) => ({ text: opt.text })),
    };

    try {
      if (isEdit) {
        await dispatch(updatePoll({ id, pollData })).unwrap();
      } else {
        await dispatch(createPoll(pollData)).unwrap();
      }
      // Silently navigate - no alerts
      navigate('/polls');
    } catch (error) {
      // Silently log error - no alerts shown to user
      console.error('Poll creation error:', error);
      // Navigate anyway so user doesn't get stuck
      navigate('/polls');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isEdit ? 'კენჭისყრის რედაქტირება' : 'ახალი კენჭისყრის შექმნა'}
          </h1>
          <p className="mt-1 text-gray-600">შეავსეთ ქვემოთ მოცემული ველები</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="card space-y-6">
        {/* Title */}
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
            სათაური <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            maxLength={200}
            className={`input-field ${errors.title ? 'border-red-500' : ''}`}
            placeholder="კენჭისყრის სათაური"
          />
          {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title}</p>}
          <p className="mt-1 text-xs text-gray-500">{formData.title.length}/200</p>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
            აღწერა
          </label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            maxLength={1000}
            rows={4}
            className={`input-field ${errors.description ? 'border-red-500' : ''}`}
            placeholder="კენჭისყრის დეტალური აღწერა (არასავალდებულო)"
          />
          {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
          <p className="mt-1 text-xs text-gray-500">{formData.description.length}/1000</p>
        </div>

        {/* Poll Type */}
        <div>
          <label htmlFor="poll_type" className="block text-sm font-medium text-gray-700 mb-2">
            კენჭისყრის ტიპი <span className="text-red-500">*</span>
          </label>
          <select
            id="poll_type"
            name="poll_type"
            value={formData.poll_type}
            onChange={handleChange}
            className="input-field"
          >
            <option value="single">ერთი არჩევანი (Radio Button)</option>
            <option value="multiple">მრავალი არჩევანი (Checkbox)</option>
          </select>
        </div>

        {/* Max Selections (if multiple) */}
        {formData.poll_type === 'multiple' && (
          <div>
            <label htmlFor="max_selections" className="block text-sm font-medium text-gray-700 mb-2">
              მაქსიმალური არჩევანების რაოდენობა
            </label>
            <input
              type="number"
              id="max_selections"
              name="max_selections"
              value={formData.max_selections}
              onChange={handleChange}
              min={1}
              max={options.length}
              className="input-field"
            />
          </div>
        )}

        {/* Options */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            ვარიანტები <span className="text-red-500">*</span>
            <span className="text-gray-500 font-normal ml-2">(მინიმუმ 2, მაქსიმუმ 10)</span>
          </label>
          <div className="space-y-3">
            {options.map((option, index) => (
              <div key={option.id} className="flex items-center space-x-2">
                <span className="text-sm text-gray-600 w-8">{index + 1}.</span>
                <input
                  type="text"
                  value={option.text}
                  onChange={(e) => handleOptionChange(option.id, e.target.value)}
                  className="input-field flex-1"
                  placeholder={`ვარიანტი ${index + 1}`}
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(option.id)}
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
                )}
              </div>
            ))}
          </div>
          {errors.options && <p className="mt-1 text-sm text-red-600">{errors.options}</p>}
          {options.length < 10 && (
            <button
              type="button"
              onClick={addOption}
              className="mt-3 text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center"
            >
              <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              ვარიანტის დამატება
            </button>
          )}
        </div>

        {/* Dates */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="start_date" className="block text-sm font-medium text-gray-700 mb-2">
              დაწყების თარიღი და დრო <span className="text-red-500">*</span>
            </label>
            <input
              type="datetime-local"
              id="start_date"
              name="start_date"
              value={formData.start_date}
              onChange={handleChange}
              className={`input-field ${errors.start_date ? 'border-red-500' : ''}`}
            />
            {errors.start_date && <p className="mt-1 text-sm text-red-600">{errors.start_date}</p>}
          </div>

          <div>
            <label htmlFor="end_date" className="block text-sm font-medium text-gray-700 mb-2">
              დასრულების თარიღი და დრო <span className="text-red-500">*</span>
            </label>
            <input
              type="datetime-local"
              id="end_date"
              name="end_date"
              value={formData.end_date}
              onChange={handleChange}
              className={`input-field ${errors.end_date ? 'border-red-500' : ''}`}
            />
            {errors.end_date && <p className="mt-1 text-sm text-red-600">{errors.end_date}</p>}
          </div>
        </div>

        {/* Allow Anonymous */}
        <div className="flex items-center">
          <input
            type="checkbox"
            id="allow_anonymous"
            name="allow_anonymous"
            checked={formData.allow_anonymous}
            onChange={handleChange}
            className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
          />
          <label htmlFor="allow_anonymous" className="ml-2 block text-sm text-gray-700">
            ანონიმური ხმის მიცემის უფლება
          </label>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={() => navigate('/polls')}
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
              'შექმნა'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreatePoll;

