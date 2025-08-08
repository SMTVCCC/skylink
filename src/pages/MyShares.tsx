import React, { useEffect, useState } from 'react';
import { Share2, Copy, Trash2, Calendar, Lock, Download, Eye, FileText, Image, Video, Music, Archive } from 'lucide-react';
import { useShareStore, ShareItem } from '../stores/shareStore';
import { toast } from 'sonner';
import { formatFileSize, formatDate } from '../utils/format';
import CloudBackground from '../components/CloudBackground';

const getFileIcon = (mimeType: string) => {
  if (mimeType.startsWith('image/')) return Image;
  if (mimeType.startsWith('video/')) return Video;
  if (mimeType.startsWith('audio/')) return Music;
  if (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('tar')) return Archive;
  return FileText;
};

const getFileIconColor = (mimeType: string) => {
  if (mimeType.startsWith('image/')) return 'text-green-600 bg-green-100';
  if (mimeType.startsWith('video/')) return 'text-purple-600 bg-purple-100';
  if (mimeType.startsWith('audio/')) return 'text-orange-600 bg-orange-100';
  if (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('tar')) return 'text-yellow-600 bg-yellow-100';
  return 'text-blue-600 bg-blue-100';
};

const MyShares: React.FC = () => {
  const { shares, loading, error, getMyShares, deleteShare, clearError } = useShareStore();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    getMyShares();
  }, [getMyShares]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      clearError();
    }
  }, [error, clearError]);

  const handleCopyShareUrl = async (shareId: string) => {
    const shareUrl = `${window.location.origin}/share/${shareId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('分享链接已复制到剪贴板');
    } catch (error) {
      toast.error('复制失败，请手动复制');
    }
  };

  const handleDeleteShare = async (shareId: string) => {
    if (!confirm('确定要删除这个分享链接吗？删除后将无法访问。')) {
      return;
    }

    setDeletingId(shareId);
    const result = await deleteShare(shareId);
    setDeletingId(null);

    if (result.success) {
      toast.success('分享链接已删除');
    } else {
      toast.error(result.message || '删除失败');
    }
  };

  const isExpired = (expiryDate: string) => {
    return new Date(expiryDate) < new Date();
  };

  if (loading && shares.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 relative overflow-hidden">
        <CloudBackground density="light" />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
          <div className="flex items-center justify-center h-64">
            <div className="flex items-center gap-3 animate-fadeInUp">
              <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-gray-600">加载中...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 relative overflow-hidden">
      <CloudBackground density="light" />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        {/* Header */}
        <div className="mb-8 animate-fadeInUp">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center hover:scale-110 transition-all duration-200 animate-pulse">
              <Share2 className="w-5 h-5 text-blue-600" />
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">我的分享</h1>
          </div>
          <p className="text-sm sm:text-base text-gray-600">管理您创建的所有分享链接</p>
        </div>

        {/* 分享列表 */}
        {shares.length === 0 ? (
          <div className="text-center py-16 animate-fadeInUp">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-float">
              <Share2 className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">暂无分享链接</h3>
            <p className="text-gray-500 mb-6">您还没有创建任何分享链接</p>
            <button
              onClick={() => window.location.href = '/dashboard'}
              className="bg-blue-600 hover:bg-blue-700 hover:scale-105 text-white px-6 py-3 rounded-lg font-medium transition-all duration-200 hover:shadow-lg"
            >
              去上传文件
            </button>
          </div>
        ) : (
          <div className="grid gap-4 animate-fadeInUp">
            {shares.map((share) => {
              const FileIcon = getFileIcon(share.mime_type);
              const iconColorClass = getFileIconColor(share.mime_type);
              const expired = isExpired(share.expiry_date);

              return (
                <div
                  key={share.id}
                  className={`bg-white rounded-xl shadow-sm border transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${
                    expired ? 'opacity-60 border-red-200' : 'border-gray-200'
                  }`}
                >
                  <div className="p-4 sm:p-6">
                    <div className="flex items-start gap-3 sm:gap-4">
                      {/* 文件图标 */}
                      <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center hover:scale-110 transition-all duration-200 ${iconColorClass}`}>
                        <FileIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                      </div>

                      {/* 文件信息 */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-2">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-base sm:text-lg font-semibold text-gray-900 truncate">
                              {share.original_name}
                            </h3>
                            <p className="text-xs sm:text-sm text-gray-500">
                              {formatFileSize(share.size)} • 创建于 {formatDate(share.created_at)}
                            </p>
                          </div>
                          
                          {expired && (
                            <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full">
                              已过期
                            </span>
                          )}
                        </div>

                        {/* 分享信息 */}
                        <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-gray-600 mb-4">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            <span>
                              {share.expiry_date === '9999-12-31 23:59:59' 
                                ? '永不过期' 
                                : `${formatDate(share.expiry_date)}过期`
                              }
                            </span>
                          </div>
                          
                          {share.has_password && (
                            <div className="flex items-center gap-1">
                              <Lock className="w-4 h-4" />
                              <span>需要密码</span>
                            </div>
                          )}
                          
                          <div className="flex items-center gap-1">
                            <Download className="w-4 h-4" />
                            <span>{share.allow_download ? '允许下载' : '禁止下载'}</span>
                          </div>
                          
                          <div className="flex items-center gap-1">
                            <Eye className="w-4 h-4" />
                            <span>{share.download_count} 次访问</span>
                          </div>
                        </div>

                        {/* 分享链接 */}
                        <div className="bg-gray-50 rounded-lg p-3 mb-4 hover:bg-gray-100 transition-colors duration-200">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={`${window.location.origin}/share/${share.share_id}`}
                              readOnly
                              className="flex-1 bg-transparent text-xs sm:text-sm text-gray-600 outline-none"
                            />
                            <button
                              onClick={() => handleCopyShareUrl(share.share_id)}
                              className="text-blue-600 hover:text-blue-700 hover:scale-110 p-1 rounded transition-all duration-200"
                              title="复制链接"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* 操作按钮 */}
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => handleCopyShareUrl(share.share_id)}
                            className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 hover:scale-105 transition-all duration-200"
                          >
                            <Copy className="w-3 h-3 sm:w-4 sm:h-4" />
                            <span className="hidden sm:inline">复制链接</span>
                            <span className="sm:hidden">复制</span>
                          </button>
                          
                          <button
                            onClick={() => window.open(`/share/${share.share_id}`, '_blank')}
                            className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 hover:scale-105 transition-all duration-200"
                          >
                            <Eye className="w-3 h-3 sm:w-4 sm:h-4" />
                            预览
                          </button>
                          
                          <button
                            onClick={() => handleDeleteShare(share.share_id)}
                            disabled={deletingId === share.share_id}
                            className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200 hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:hover:scale-100"
                          >
                            {deletingId === share.share_id ? (
                              <div className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                            )}
                            删除
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyShares;