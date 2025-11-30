import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchPollById, votePoll, fetchPollResults, markAsVoted } from '../../store/slices/pollsSlice';
import { fetchDashboardOverview } from '../../store/slices/dashboardSlice';
import { format } from 'date-fns';
import { ka } from 'date-fns/locale';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import LoadingSpinner from '../../components/common/LoadingSpinner';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const PollDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { currentPoll, loading, votedPolls } = useSelector((state) => state.polls);
  const { user } = useSelector((state) => state.auth);

  const [selectedOptions, setSelectedOptions] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [results, setResults] = useState(null);

  // Use ONLY backend's user_voted field (ignore localStorage)
  const hasVoted = currentPoll?.user_voted === true;
  const isAdmin = user?.role === 'admin';
  const isPollCompleted = currentPoll?.status === 'completed';

  useEffect(() => {
    dispatch(fetchPollById(id));
  }, [dispatch, id]);

  useEffect(() => {
    if (hasVoted || isPollCompleted) {
      loadResults();
    }
  }, [hasVoted, isPollCompleted, id]);

  const loadResults = async () => {
    try {
      const response = await dispatch(fetchPollResults(id)).unwrap();
      setResults(response);
      setShowResults(true);
    } catch (error) {
      console.error('Failed to load results:', error);
    }
  };

  const handleOptionChange = (optionId) => {
    if (currentPoll?.poll_type === 'single') {
      setSelectedOptions([optionId]);
    } else {
      if (selectedOptions.includes(optionId)) {
        setSelectedOptions(selectedOptions.filter((id) => id !== optionId));
      } else {
        const maxSelections = currentPoll?.max_selections || currentPoll?.options.length;
        if (selectedOptions.length < maxSelections) {
          setSelectedOptions([...selectedOptions, optionId]);
        }
      }
    }
  };

  const handleVote = async () => {
    if (selectedOptions.length === 0) {
      alert('გთხოვთ აირჩიოთ მინიმუმ ერთი ვარიანტი');
      return;
    }

    try {
      await dispatch(votePoll({ id, voteData: { options: selectedOptions } })).unwrap();
      // markAsVoted is deprecated - backend now tracks user_voted
      // Refresh poll to get updated user_voted status
      await dispatch(fetchPollById(id));
      // Trigger dashboard refresh (don't wait for it)
      dispatch(fetchDashboardOverview());
      // Redirect to dashboard immediately
      navigate('/dashboard');
    } catch (error) {
      alert('ხმის მიცემა ვერ მოხერხდა. გთხოვთ სცადოთ თავიდან.');
    }
  };

  if (loading || !currentPoll) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  const chartData = results
    ? {
        labels: results.options?.map((opt) => opt.text) || [],
        datasets: [
          {
            label: 'ხმები',
            data: results.options?.map((opt) => opt.votes) || [],
            backgroundColor: 'rgba(14, 165, 233, 0.5)',
            borderColor: 'rgba(14, 165, 233, 1)',
            borderWidth: 1,
          },
        ],
      }
    : null;

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: true,
        text: 'კენჭისყრის შედეგები',
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 1,
        },
      },
    },
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back Button */}
      <button onClick={() => navigate('/polls')} className="text-primary-600 hover:text-primary-700 flex items-center">
        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        უკან დაბრუნება
      </button>

      {/* Poll Header */}
      <div className="card">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{currentPoll.title}</h1>
            <span
              className={`inline-block mt-2 badge ${
                currentPoll.status === 'active' ? 'badge-success' : 'badge-info'
              }`}
            >
              {currentPoll.status === 'active' ? 'აქტიური' : 'დასრულებული'}
            </span>
          </div>
        </div>

        {currentPoll.description && (
          <p className="text-gray-700 mb-6">{currentPoll.description}</p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="flex items-center text-gray-600">
            <svg className="w-5 h-5 mr-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <div>
              <p className="font-medium">შექმნის თარიღი</p>
              <p>{currentPoll.created_at ? format(new Date(currentPoll.created_at), 'PPP', { locale: ka }) : '-'}</p>
            </div>
          </div>
          <div className="flex items-center text-gray-600">
            <svg className="w-5 h-5 mr-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="font-medium">დასრულების თარიღი</p>
              <p>{currentPoll.ends_at ? format(new Date(currentPoll.ends_at), 'PPP', { locale: ka }) : '-'}</p>
            </div>
          </div>
          <div className="flex items-center text-gray-600">
            <svg className="w-5 h-5 mr-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <div>
              <p className="font-medium">სულ ხმები</p>
              <p>{currentPoll.total_votes || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Voting Section or Results */}
      {!hasVoted && !isPollCompleted ? (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">აირჩიეთ ვარიანტი</h2>
          <p className="text-sm text-gray-600 mb-6">
            {currentPoll.poll_type === 'single'
              ? 'შეგიძლიათ აირჩიოთ მხოლოდ ერთი ვარიანტი'
              : `შეგიძლიათ აირჩიოთ მაქსიმუმ ${currentPoll.max_selections || currentPoll.options?.length} ვარიანტი`}
          </p>

          <div className="space-y-3 mb-6">
            {currentPoll.options?.map((option) => (
              <label
                key={option.id}
                className="flex items-center p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-primary-300 transition-colors"
              >
                <input
                  type={currentPoll.poll_type === 'single' ? 'radio' : 'checkbox'}
                  name="poll-option"
                  value={option.id}
                  checked={selectedOptions.includes(option.id)}
                  onChange={() => handleOptionChange(option.id)}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500"
                />
                <span className="ml-3 text-gray-900">{option.text}</span>
              </label>
            ))}
          </div>

          <button
            onClick={handleVote}
            disabled={selectedOptions.length === 0}
            className="btn-primary w-full py-3"
          >
            ხმის მიცემა
          </button>
        </div>
      ) : (
        showResults &&
        results && (
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">შედეგები</h2>

            {/* Bar Chart */}
            <div className="mb-8">
              <Bar data={chartData} options={chartOptions} />
            </div>

            {/* Detailed Results */}
            <div className="space-y-4">
              {results.options?.map((option) => {
                const percentage = results.total_votes > 0
                  ? ((option.votes / results.total_votes) * 100).toFixed(1)
                  : 0;
                return (
                  <div key={option.id}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-900">{option.text}</span>
                      <span className="text-sm text-gray-600">
                        {option.votes} ხმა ({percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-primary-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Voters List (Admin Only) */}
            {isAdmin && results.voters && (
              <div className="mt-8 pt-8 border-t border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">მოხმარებლები</h3>
                <div className="space-y-2">
                  {results.voters.map((voter, index) => (
                    <div key={index} className="flex items-center justify-between py-2 px-4 bg-gray-50 rounded-lg">
                      <span className="text-sm text-gray-900">{voter.user_name}</span>
                      <span className="text-sm text-gray-600">{voter.option_text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
};

export default PollDetail;

