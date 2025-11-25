import { useState } from 'react';
import { X, Upload, File } from 'lucide-react';
import { createLetter, uploadFile } from '../lib/letters';
import { Letter, Attachment } from '../types';
import { formatFileSize } from '../lib/utils';

interface UploadModalProps {
  userId: string;
  onClose: () => void;
}

const STATES = ['Assam', 'Other'];
const GOVERNMENT_LEVELS = ['State', 'Central', 'Municipal'];
const BODY_TYPES = ['Department', "Minister's Office", 'District Administration', 'Municipal Corporation', 'Other'];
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

const toDateInputValue = (value: string | Date | null | undefined) => {
  if (!value) return '';
  return typeof value === 'string' ? value : value.toISOString().split('T')[0];
};

export default function UploadModal({ userId, onClose }: UploadModalProps) {
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [formData, setFormData] = useState<Partial<Letter>>({
    recipientName: '',
    recipientDepartment: '',
    recipientBodyType: 'Department',
    recipientAddress: '',
    governmentLevel: 'State',
    state: 'Assam',
    district: '',
    cityTown: '',
    subject: '',
    issueCategory: '',
    issueDescription: '',
    actionRequested: '',
    dateSent: new Date().toISOString().split('T')[0],
    expectedResponseDate: '',
    expectedActionDate: '',
    expectedResolutionDate: '',
    status: 'Open',
    caseResolved: false,
    tags: [],
    referenceNumbers: [],
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      // Check file sizes (max 10MB each)
      const validFiles = newFiles.filter((file) => {
        if (file.size > 10 * 1024 * 1024) {
          alert(`File ${file.name} exceeds 10MB limit`);
          return false;
        }
        return true;
      });
      setFiles((prev) => [...prev, ...validFiles]);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Create letter first
      const letterId = await createLetter(formData as Omit<Letter, 'id'>, userId);

      // Upload files
      const attachments: Attachment[] = [];
      for (const file of files) {
        const { storagePath, downloadURL } = await uploadFile(file, userId, letterId);
        attachments.push({
          storagePath,
          fileName: file.name,
          fileType: file.type,
          size: file.size,
          downloadURL,
        });
      }

      // Update letter with attachment URLs
      if (attachments.length > 0) {
        const { updateLetter } = await import('../lib/letters');
        await updateLetter(letterId, { attachments });
      }

      onClose();
      window.location.reload(); // Refresh to show new letter
    } catch (error) {
      console.error('Error creating letter:', error);
      alert('Failed to create letter. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: keyof Letter, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-xl font-bold">Upload New Letter</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Recipient Name *
              </label>
              <input
                type="text"
                required
                value={formData.recipientName}
                onChange={(e) => handleChange('recipientName', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Recipient Department *
              </label>
              <input
                type="text"
                required
                value={formData.recipientDepartment}
                onChange={(e) => handleChange('recipientDepartment', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Body Type *
              </label>
              <select
                required
                value={formData.recipientBodyType}
                onChange={(e) => handleChange('recipientBodyType', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {BODY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Government Level *
              </label>
              <select
                required
                value={formData.governmentLevel}
                onChange={(e) => handleChange('governmentLevel', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {GOVERNMENT_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                State *
              </label>
              <select
                required
                value={formData.state}
                onChange={(e) => handleChange('state', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                District
              </label>
              <input
                type="text"
                value={formData.district || ''}
                onChange={(e) => handleChange('district', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                City/Town
              </label>
              <input
                type="text"
                value={formData.cityTown || ''}
                onChange={(e) => handleChange('cityTown', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date Sent *
              </label>
              <input
                type="date"
                required
                value={toDateInputValue(formData.dateSent)}
                onChange={(e) => handleChange('dateSent', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Recipient Address
            </label>
            <textarea
              value={formData.recipientAddress || ''}
              onChange={(e) => handleChange('recipientAddress', e.target.value)}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Subject *
            </label>
            <input
              type="text"
              required
              value={formData.subject}
              onChange={(e) => handleChange('subject', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Issue Category *
            </label>
            <select
              required
              value={formData.issueCategory}
              onChange={(e) => handleChange('issueCategory', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select category</option>
              {ISSUE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Issue Description
            </label>
            <textarea
              value={formData.issueDescription || ''}
              onChange={(e) => handleChange('issueDescription', e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Action Requested
            </label>
            <textarea
              value={formData.actionRequested || ''}
              onChange={(e) => handleChange('actionRequested', e.target.value)}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Expected Response Date
              </label>
              <input
                type="date"
                value={toDateInputValue(formData.expectedResponseDate)}
                onChange={(e) => handleChange('expectedResponseDate', e.target.value || null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Expected Action Date
              </label>
              <input
                type="date"
                value={toDateInputValue(formData.expectedActionDate)}
                onChange={(e) => handleChange('expectedActionDate', e.target.value || null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Expected Resolution Date
              </label>
              <input
                type="date"
                value={toDateInputValue(formData.expectedResolutionDate)}
                onChange={(e) => handleChange('expectedResolutionDate', e.target.value || null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status *
              </label>
              <select
                required
                value={formData.status}
                onChange={(e) => handleChange('status', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Reference Numbers (comma-separated)
              </label>
              <input
                type="text"
                value={formData.referenceNumbers?.join(', ') || ''}
                onChange={(e) =>
                  handleChange(
                    'referenceNumbers',
                    e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                  )
                }
                placeholder="e.g., OUT-123, SP-456"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              value={formData.tags?.join(', ') || ''}
              onChange={(e) =>
                handleChange('tags', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))
              }
              placeholder="e.g., urgent, follow-up"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Letter Files (PDF, Images, Documents) - Max 10MB each
            </label>
            <div className="mt-2 border-2 border-dashed border-gray-300 rounded-lg p-6">
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                onChange={handleFileChange}
                className="hidden"
                id="file-upload"
              />
              <label
                htmlFor="file-upload"
                className="cursor-pointer flex flex-col items-center justify-center"
              >
                <Upload className="w-8 h-8 text-gray-400 mb-2" />
                <span className="text-sm text-gray-600">Click to upload or drag and drop</span>
              </label>
            </div>
            {files.length > 0 && (
              <div className="mt-4 space-y-2">
                {files.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between bg-gray-50 p-2 rounded"
                  >
                    <div className="flex items-center gap-2">
                      <File className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-700">{file.name}</span>
                      <span className="text-xs text-gray-500">({formatFileSize(file.size)})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Uploading...' : 'Upload Letter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

