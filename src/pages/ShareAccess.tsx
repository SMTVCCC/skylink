import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Share2, Download, Lock, Eye, FileText, Image, Video, Music, Archive, AlertCircle } from 'lucide-react';
import { useShareStore, ShareInfo } from '../stores/shareStore';
import { toast } from 'sonner';
import { formatFileSize } from '../utils/format';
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

const ShareAccess: React.FC = () => {
  const { shareId } = useParams<{ shareId: string }>();
  const { currentShare, loading, error, accessShare, downloadSharedFile, clearError, setCurrentShare } = useShareStore();
  const [password, setPassword] = useState('');
  const [showPasswordInput, setShowPasswordInput] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [accessAttempted, setAccessAttempted] = useState(false);

  useEffect(() => {
    if (shareId && !accessAttempted) {
      handleAccessShare();
      setAccessAttempted(true);
    }
    
    return () => {
      setCurrentShare(null);
    };
  }, [shareId]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      clearError();
    }
  }, [error, clearError]);

  const handleAccessShare = async (inputPassword?: string) => {
    if (!shareId) return;
    
    const result = await accessShare(shareId, inputPassword || password);
    
    if (!result.success && result.requiresPassword) {
      setShowPasswordInput(true);
    }
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim()) {
      handleAccessShare(password.trim());
    }
  };

  const handleDownload = async () => {
    if (!shareId || !currentShare?.canDownload) return;
    
    setDownloading(true);
    const result = await downloadSharedFile(shareId, password);
    setDownloading(false);
    
    if (result.success) {
      toast.success('文件下载成功');
    } else {
      toast.error(result.message || '下载失败');
    }
  };

  const renderFilePreview = () => {
    if (!currentShare) return null;
    
    const { file } = currentShare;
    const FileIcon = getFileIcon(file.mime_type);
    const iconColorClass = getFileIconColor(file.mime_type);
    
    // 图片预览
    if (file.mime_type.startsWith('image/')) {
      return (
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <img
            src={`/api/shares/${shareId}/preview`}
            alt={file.original_name}
            className="max-w-full max-h-96 mx-auto rounded-lg shadow-sm"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>
      );
    }
    
    // 视频预览
    if (file.mime_type.startsWith('video/')) {
      return (
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <video
            controls
            className="max-w-full max-h-96 mx-auto rounded-lg shadow-sm"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          >
            <source src={`/api/shares/${shareId}/preview`} type={file.mime_type} />
            您的浏览器不支持视频播放。
          </video>
        </div>
      );
    }
    
    // 音频预览
    if (file.mime_type.startsWith('audio/')) {
      return (
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <audio
            controls
            className="w-full"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          >
            <source src={`/api/shares/${shareId}/preview`} type={file.mime_type} />
            您的浏览器不支持音频播放。
          </audio>
        </div>
      );
    }
    
    // 文件图标
    return (
      <div className="text-center py-8">
        <div className={`w-24 h-24 rounded-2xl flex items-center justify-center mx-auto mb-4 ${iconColorClass}`}>
          <FileIcon className="w-12 h-12" />
        </div>
        <p className="text-gray-500">此文件类型不支持预览</p>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 relative overflow-hidden flex items-center justify-center">
        <CloudBackground density="light" />
        <div className="text-center relative z-10 animate-fadeInUp">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">正在加载分享内容...</p>
        </div>
      </div>
    );
  }

  if (showPasswordInput && !currentShare) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 relative overflow-hidden flex items-center justify-center p-4">
        <CloudBackground density="medium" />
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 sm:p-8 relative z-10 animate-fadeInUp hover:shadow-3xl transition-all duration-300">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse hover:scale-110 transition-all duration-200">
              <Lock className="w-8 h-8 text-blue-600" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">需要访问密码</h2>
            <p className="text-sm sm:text-base text-gray-600">此分享链接受密码保护，请输入密码访问</p>
          </div>
          
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="请输入访问密码"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 hover:border-blue-300"
                autoFocus
              />
            </div>
            
            <button
              type="submit"
              disabled={!password.trim() || loading}
              className="w-full bg-blue-600 hover:bg-blue-700 hover:scale-105 disabled:bg-blue-400 disabled:hover:scale-100 text-white py-3 px-4 rounded-lg font-medium transition-all duration-200 hover:shadow-lg"
            >
              {loading ? '验证中...' : '访问分享'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!currentShare) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 relative overflow-hidden flex items-center justify-center p-4">
        <CloudBackground density="light" />
        <div className="text-center relative z-10 animate-fadeInUp">
          <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-float">
            <AlertCircle className="w-12 h-12 text-red-600" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">分享链接无效</h2>
          <p className="text-sm sm:text-base text-gray-600 mb-6">此分享链接可能已过期、被删除或不存在</p>
          <button
            onClick={() => window.location.href = '/'}
            className="bg-blue-600 hover:bg-blue-700 hover:scale-105 text-white px-6 py-3 rounded-lg font-medium transition-all duration-200 hover:shadow-lg"
          >
            返回首页
          </button>
        </div>
      </div>
    );
  }

  const { file } = currentShare;
  const FileIcon = getFileIcon(file.mime_type);
  const iconColorClass = getFileIconColor(file.mime_type);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 relative overflow-hidden">
      <CloudBackground density="light" />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        <div className="max-w-4xl mx-auto animate-fadeInUp">
          {/* Header */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 sm:p-6 mb-6 hover:shadow-lg transition-all duration-300">
            <div className="flex flex-col sm:flex-row items-start gap-4">
              <div className={`w-12 h-12 sm:w-16 sm:h-16 rounded-xl flex items-center justify-center hover:scale-110 transition-all duration-200 ${iconColorClass}`}>
                <FileIcon className="w-6 h-6 sm:w-8 sm:h-8" />
              </div>
              
              <div className="flex-1 min-w-0">
                <h1 className="text-lg sm:text-2xl font-bold text-gray-900 mb-2 truncate">
                  {file.original_name}
                </h1>
                <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-gray-600">
                  <span>{formatFileSize(file.size)}</span>
                  <span className="hidden sm:inline">•</span>
                  <span className="truncate">{file.mime_type}</span>
                </div>
              </div>
              
              {currentShare.canDownload && (
                <button
                  onClick={handleDownload}
                  disabled={downloading}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 hover:scale-105 disabled:bg-blue-400 disabled:hover:scale-100 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-medium transition-all duration-200 hover:shadow-lg text-sm sm:text-base w-full sm:w-auto justify-center"
                >
                  {downloading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  {downloading ? '下载中...' : '下载文件'}
                </button>
              )}
            </div>
          </div>

          {/* 文件预览 */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 sm:p-6 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center gap-2 mb-4">
              <Eye className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 animate-pulse" />
              <h2 className="text-base sm:text-lg font-semibold text-gray-900">文件预览</h2>
            </div>
            
            {renderFilePreview()}
            
            {!currentShare.canDownload && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 sm:p-4 mt-4 hover:bg-yellow-100 transition-all duration-200">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-600 animate-pulse" />
                  <span className="text-yellow-800 font-medium text-sm sm:text-base">此文件不允许下载</span>
                </div>
                <p className="text-yellow-700 text-xs sm:text-sm mt-1">分享者已禁用下载功能，您只能预览文件内容</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShareAccess;