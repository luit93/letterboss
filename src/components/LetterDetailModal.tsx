import { useState, useEffect } from 'react';
import { X, Download, Plus, Calendar } from 'lucide-react';
import { updateLetter, addResponse, uploadFile, getResponses } from '../lib/letters';
import { Letter, Response, Attachment } from '../types';
import { formatDate, formatFileSize } from '../lib/utils';

interface LetterDetailModalProps {
  letter: Letter;
  userId: string;
  onClose: () => void;
  onUpdate: () => void;
}

const STATUS_OPTIONS = ['Open', 'Awaiting Response', 'In Progress', 'Resolved', 'Closed'];
const CHANNEL_OPTIONS = ['Email', 'Post', 'In-person', 'Phone', 'Other'];

export default function LetterDetailModal({
  letter: initialLetter,
  userId,
  onClose,
  onUpdate,
}: LetterDetailModalProps) {
  const [letter, setLetter] = useState<Letter>(initialLetter);
  const [responses, setResponses] = useState<Response[]>([]);
  const [loading, setLoading] = useState(false);
  const [showResponseForm, setShowResponseForm] = useState(false);
  const [responseForm, setResponseForm] = useState<{
    dateReceived: string;
    channel: Response['channel'];
    summary: string;
  }>({
    dateReceived: new Date().toISOString().split('T')[0],
    channel: 'Email' as Response['channel'],
    summary: '',
  });
  const [responseFiles, setResponseFiles] = useState<File[]>([]);

  useEffect(() => {
    loadResponses();
  }, [letter.id]);

  const loadResponses = async () => {
    if (!letter.id) return;
    try {
      const resps = await getResponses(letter.id);
      setResponses(resps);
    } catch (error) {
      console.error('Error loading responses:', error);
    }
  };

  const handleUpdateStatus = async (status: Letter['status']) => {
    setLoading(true);
    try {
      await updateLetter(letter.id!, { status });
      setLetter({ ...letter, status });
      onUpdate();
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update status');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleResolved = async () => {
    setLoading(true);
    try {
      const updates: Partial<Letter> = {
        caseResolved: !letter.caseResolved,
        resolutionDate: !letter.caseResolved ? new Date() : null,
        status: (!letter.caseResolved ? 'Resolved' : 'Open') as Letter['status'],
      };
      await updateLetter(letter.id!, updates);
      setLetter({ ...letter, ...updates });
      onUpdate();
    } catch (error) {
      console.error('Error updating resolution:', error);
      alert('Failed to update resolution status');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!letter.id) return;

    setLoading(true);
    try {
      // Upload files first
      const attachments: Attachment[] = [];
      for (const file of responseFiles) {
        const { storagePath, downloadURL } = await uploadFile(file, userId, letter.id!);
        attachments.push({
          storagePath,
          fileName: file.name,
          fileType: file.type,
          size: file.size,
          downloadURL,
        });
      }

      // Add response
      await addResponse(letter.id, {
        ...responseForm,
        attachments,
      } as Omit<Response, 'id'>);

      // Reload responses
      await loadResponses();

      // Reset form
      setResponseForm({
        dateReceived: new Date().toISOString().split('T')[0],
        channel: 'Email' as Response['channel'],
        summary: '',
      });
      setResponseFiles([]);
      setShowResponseForm(false);
    } catch (error) {
      console.error('Error adding response:', error);
      alert('Failed to add response');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (attachment: Attachment) => {
    if (attachment.downloadURL) {
      window.open(attachment.downloadURL, '_blank');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-xl font-bold">Letter Details</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-500">Subject</label>
              <p className="mt-1 text-gray-900">{letter.subject}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Status</label>
              <div className="mt-1">
                <select
                  value={letter.status}
                  onChange={(e) => handleUpdateStatus(e.target.value as Letter['status'])}
                  disabled={loading}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Recipient</label>
              <p className="mt-1 text-gray-900">{letter.recipientName}</p>
              <p className="text-sm text-gray-600">{letter.recipientDepartment}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Date Sent</label>
              <p className="mt-1 text-gray-900">{formatDate(letter.dateSent)}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Location</label>
              <p className="mt-1 text-gray-900">
                {[letter.district, letter.cityTown, letter.state]
                  .filter(Boolean)
                  .join(', ') || '-'}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Category</label>
              <p className="mt-1 text-gray-900">{letter.issueCategory}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Issue Description</label>
              <p className="mt-1 text-gray-900 whitespace-pre-wrap">
                {letter.issueDescription || '-'}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Action Requested</label>
              <p className="mt-1 text-gray-900 whitespace-pre-wrap">
                {letter.actionRequested || '-'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
            <div>
              <label className="text-sm font-medium text-gray-500 flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                Expected Response Date
              </label>
              <p className="mt-1 text-gray-900">
                {formatDate(letter.expectedResponseDate)}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500 flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                Expected Action Date
              </label>
              <p className="mt-1 text-gray-900">{formatDate(letter.expectedActionDate)}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500 flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                Expected Resolution Date
              </label>
              <p className="mt-1 text-gray-900">
                {formatDate(letter.expectedResolutionDate)}
              </p>
            </div>
          </div>

          {letter.referenceNumbers && letter.referenceNumbers.length > 0 && (
            <div className="pt-4 border-t">
              <label className="text-sm font-medium text-gray-500">Reference Numbers</label>
              <p className="mt-1 text-gray-900">{letter.referenceNumbers.join(', ')}</p>
            </div>
          )}

          {letter.tags && letter.tags.length > 0 && (
            <div className="pt-4 border-t">
              <label className="text-sm font-medium text-gray-500">Tags</label>
              <div className="mt-1 flex flex-wrap gap-2">
                {letter.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 border-t">
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm font-medium text-gray-500">Attachments</label>
            </div>
            {letter.attachments && letter.attachments.length > 0 ? (
              <div className="space-y-2">
                {letter.attachments.map((attachment, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between bg-gray-50 p-3 rounded"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">
                        {attachment.fileType.includes('pdf')
                          ? '📄'
                          : attachment.fileType.includes('image')
                          ? '🖼️'
                          : '📎'}
                      </span>
                      <div>
                        <p className="text-sm text-gray-900">{attachment.fileName}</p>
                        <p className="text-xs text-gray-500">
                          {formatFileSize(attachment.size)}
                        </p>
                      </div>
                    </div>
                    {attachment.downloadURL && (
                      <button
                        onClick={() => handleDownload(attachment)}
                        className="text-blue-600 hover:text-blue-800 flex items-center gap-1"
                      >
                        <Download className="w-4 h-4" />
                        Download
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No attachments</p>
            )}
          </div>

          <div className="pt-4 border-t">
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm font-medium text-gray-500">Case Resolved</label>
              <button
                onClick={handleToggleResolved}
                disabled={loading}
                className={`px-4 py-2 rounded-md ${
                  letter.caseResolved
                    ? 'bg-green-100 text-green-800 hover:bg-green-200'
                    : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                }`}
              >
                {letter.caseResolved ? '✓ Resolved' : 'Mark as Resolved'}
              </button>
            </div>
            {letter.caseResolved && letter.resolutionDate && (
              <p className="text-sm text-gray-600">
                Resolved on: {formatDate(letter.resolutionDate)}
              </p>
            )}
          </div>

          <div className="pt-4 border-t">
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm font-medium text-gray-500">Responses</label>
              <button
                onClick={() => setShowResponseForm(!showResponseForm)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Response
              </button>
            </div>

            {showResponseForm && (
              <form onSubmit={handleSubmitResponse} className="mb-4 p-4 bg-gray-50 rounded-lg space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date Received *
                    </label>
                    <input
                      type="date"
                      required
                      value={responseForm.dateReceived}
                      onChange={(e) =>
                        setResponseForm({ ...responseForm, dateReceived: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Channel *
                    </label>
                    <select
                      required
                      value={responseForm.channel}
                      onChange={(e) =>
                        setResponseForm({
                          ...responseForm,
                          channel: e.target.value as Response['channel'],
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {CHANNEL_OPTIONS.map((channel) => (
                        <option key={channel} value={channel}>
                          {channel}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Summary *
                  </label>
                  <textarea
                    required
                    value={responseForm.summary}
                    onChange={(e) =>
                      setResponseForm({ ...responseForm, summary: e.target.value })
                    }
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Attachments
                  </label>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    onChange={(e) => {
                      if (e.target.files) {
                        setResponseFiles(Array.from(e.target.files));
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowResponseForm(false)}
                    className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    {loading ? 'Adding...' : 'Add Response'}
                  </button>
                </div>
              </form>
            )}

            {responses.length > 0 ? (
              <div className="space-y-4">
                {responses.map((response) => (
                  <div key={response.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-medium text-gray-900">
                          {formatDate(response.dateReceived)}
                        </p>
                        <p className="text-sm text-gray-500">via {response.channel}</p>
                      </div>
                    </div>
                    <p className="text-gray-700 whitespace-pre-wrap mb-2">
                      {response.summary}
                    </p>
                    {response.attachments && response.attachments.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {response.attachments.map((att, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between bg-gray-50 p-2 rounded text-sm"
                          >
                            <span>{att.fileName}</span>
                            {att.downloadURL && (
                              <button
                                onClick={() => handleDownload(att)}
                                className="text-blue-600 hover:text-blue-800"
                              >
                                <Download className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No responses yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

