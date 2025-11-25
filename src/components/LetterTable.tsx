import { useState, useEffect } from 'react';
import { Search, Filter, ChevronLeft, ChevronRight, Eye, File } from 'lucide-react';
import { getLetters } from '../lib/letters';
import { Letter, LetterFilter } from '../types';
import { formatDate } from '../lib/utils';
import LetterDetailModal from './LetterDetailModal';

interface LetterTableProps {
  userId: string;
}

const STATES = ['Assam', 'Other'];
const ISSUE_CATEGORIES = [
  'Infrastructure',
  'Health',
  'Education',
  'Law & Order',
  'Environment',
  'Transport',
  'Water Supply',
  'Electricity',
  'Housing',
  'Employment',
  'Agriculture',
  'Other',
];
const STATUS_OPTIONS = ['Open', 'Awaiting Response', 'In Progress', 'Resolved', 'Closed'];

export default function LetterTable({ userId }: LetterTableProps) {
  const [allLetters, setAllLetters] = useState<Letter[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLetter, setSelectedLetter] = useState<Letter | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState<LetterFilter>({});
  const [showFilters, setShowFilters] = useState(false);
  const pageSize = 50;

  const loadLetters = async () => {
    setLoading(true);
    try {
      const letters = await getLetters(userId, filters);
      setAllLetters(letters);
      setCurrentPage(1); // Reset to first page when filters change
    } catch (error) {
      console.error('Error loading letters:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLetters();
  }, [filters]);

  // Calculate pagination
  const totalPages = Math.max(1, Math.ceil(allLetters.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const letters = allLetters.slice(startIndex, endIndex);
  const hasMore = currentPage < totalPages;

  const handleNextPage = () => {
    if (hasMore) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      Open: 'bg-gray-100 text-gray-800',
      'Awaiting Response': 'bg-yellow-100 text-yellow-800',
      'In Progress': 'bg-blue-100 text-blue-800',
      Resolved: 'bg-green-100 text-green-800',
      Closed: 'bg-gray-100 text-gray-600',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getNextDueDate = (letter: Letter): Date | null => {
    const dates = [
      letter.expectedResponseDate,
      letter.expectedActionDate,
      letter.expectedResolutionDate,
    ]
      .filter(Boolean)
      .map((d) => (d ? new Date(d) : null))
      .filter((d): d is Date => d !== null && !isNaN(d.getTime()))
      .sort((a, b) => a.getTime() - b.getTime());

    return dates.length > 0 ? dates[0] : null;
  };

  const isOverdue = (date: Date | string | null | undefined): boolean => {
    if (!date) return false;
    const d = typeof date === 'string' ? new Date(date) : date;
    return d < new Date() && !isNaN(d.getTime());
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by subject, recipient, department, reference number..."
              value={filters.searchText || ''}
              onChange={(e) => setFilters({ ...filters, searchText: e.target.value })}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 flex items-center gap-2"
          >
            <Filter className="w-5 h-5" />
            Filters
          </button>
        </div>

        {showFilters && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
              <select
                value={filters.state || ''}
                onChange={(e) =>
                  setFilters({ ...filters, state: e.target.value || undefined })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All States</option>
                {STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Issue Category
              </label>
              <select
                value={filters.issueCategory || ''}
                onChange={(e) =>
                  setFilters({ ...filters, issueCategory: e.target.value || undefined })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Categories</option>
                {ISSUE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={filters.status || ''}
                onChange={(e) =>
                  setFilters({ ...filters, status: e.target.value || undefined })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Statuses</option>
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date From
              </label>
              <input
                type="date"
                value={
                  filters.dateFrom
                    ? new Date(filters.dateFrom).toISOString().split('T')[0]
                    : ''
                }
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    dateFrom: e.target.value ? new Date(e.target.value) : undefined,
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Subject
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Recipient
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Location
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date Sent
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Next Due
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading && letters.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-4 text-center text-gray-500">
                    Loading...
                  </td>
                </tr>
              ) : letters.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-4 text-center text-gray-500">
                    No letters found. Click the upload button to add your first letter.
                  </td>
                </tr>
              ) : (
                letters.map((letter) => {
                  const nextDue = getNextDueDate(letter);
                  return (
                    <tr key={letter.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {letter.subject}
                        </div>
                        {letter.referenceNumbers.length > 0 && (
                          <div className="text-xs text-gray-500">
                            {letter.referenceNumbers.join(', ')}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">{letter.recipientName}</div>
                        <div className="text-xs text-gray-500">
                          {letter.recipientDepartment}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {letter.district || letter.cityTown || '-'}
                        </div>
                        <div className="text-xs text-gray-500">{letter.state}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-900">{letter.issueCategory}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(letter.dateSent)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                            letter.status
                          )}`}
                        >
                          {letter.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {nextDue ? (
                          <div
                            className={`text-sm ${
                              isOverdue(nextDue) ? 'text-red-600 font-medium' : 'text-gray-900'
                            }`}
                          >
                            {formatDate(nextDue)}
                            {isOverdue(nextDue) && (
                              <span className="ml-1 text-xs">⚠️ Overdue</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center gap-2">
                          {letter.attachments && letter.attachments.length > 0 && (
                            <span className="text-gray-400" title="Has attachments">
                              <File className="w-4 h-4" />
                            </span>
                          )}
                          <button
                            onClick={() => setSelectedLetter(letter)}
                            className="text-blue-600 hover:text-blue-900 flex items-center gap-1"
                          >
                            <Eye className="w-4 h-4" />
                            View
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-gray-50 px-6 py-3 flex items-center justify-between border-t">
          <div className="text-sm text-gray-700">
            Showing {letters.length} of {allLetters.length} letter{allLetters.length !== 1 ? 's' : ''}
            {totalPages > 1 && ` (Page ${currentPage} of ${totalPages})`}
          </div>
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrevPage}
                disabled={currentPage === 1 || loading}
                className="px-3 py-1 border border-gray-300 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <span className="text-sm text-gray-700">Page {currentPage} of {totalPages}</span>
              <button
                onClick={handleNextPage}
                disabled={!hasMore || loading}
                className="px-3 py-1 border border-gray-300 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {selectedLetter && (
        <LetterDetailModal
          letter={selectedLetter}
          userId={userId}
          onClose={() => setSelectedLetter(null)}
          onUpdate={() => loadLetters()}
        />
      )}
    </div>
  );
}

