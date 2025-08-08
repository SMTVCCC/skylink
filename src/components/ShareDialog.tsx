import React, { useState } from 'react';
import { X, Share2, Copy, Calendar, Lock, Download } from 'lucide-react';
import { useShareStore } from '../stores/shareStore';
import { toast } from 'sonner';

interface ShareDialogProps {
  isOpen: boolean;
  onClose: () => void;
  fileId: string;
  fileName: string;
}

const ShareDialog: React.FC<ShareDialogProps> = ({
  isOpen,
  onClose,
  fileId,
  fileName
}) => {
  const [expiryDays, setExpiryDays] = useState<number>(7);
  const [password, setPassword] = useState('');
  const [allowDownload, setAllowDownload] = useState(true);
  const [shareUrl, setShareUrl] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const { createShare, loading } = useShareStore();

  const handleCreateShare = async () => {
    const options: any = {
      expiryDays,
      allowDownload
    };
    
    if (password.trim()) {
      options.password = password.trim();
    }

    const result = await createShare(fileId, options);
    
    if (result.success && result.shareUrl) {
      setShareUrl(result.shareUrl);
      toast.success('分享链接创建成功！');
    } else {
      toast.error(result.message || '创建分享链接失败');
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('分享链接已复制到剪贴板');
    } catch (error) {
      toast.error('复制失败，请手动复制');
    }
  };

  const handleClose = () => {
    setShareUrl('');
    setPassword('');
    setExpiryDays(7);
    setAllowDownload(true);
    setShowPassword(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <Share2 className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">分享文件</h3>
              <p className="text-sm text-gray-500 truncate max-w-48">{fileName}</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {!shareUrl ? (
            <>
              {/* 过期时间 */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                  <Calendar className="w-4 h-4" />
                  过期时间
                </label>
                <select
                  value={expiryDays}
                  onChange={(e) => setExpiryDays(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value={1}>1天</option>
                  <option value={3}>3天</option>
                  <option value={7}>7天</option>
                  <option value={30}>30天</option>
                  <option value={0}>永不过期</option>
                </select>
              </div>

              {/* 访问密码 */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                  <Lock className="w-4 h-4" />
                  访问密码（可选）
                </label>
                <div className="flex gap-2">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="设置访问密码"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="px-3 py-2 text-sm text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? '隐藏' : '显示'}
                  </button>
                </div>
              </div>

              {/* 下载权限 */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                  <Download className="w-4 h-4" />
                  下载权限
                </label>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={allowDownload}
                    onChange={(e) => setAllowDownload(e.target.checked)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-600">允许下载文件</span>
                </label>
              </div>

              {/* 创建按钮 */}
              <button
                onClick={handleCreateShare}
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white py-3 px-4 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
                {loading ? '创建中...' : '创建分享链接'}
              </button>
            </>
          ) : (
            <>
              {/* 分享链接结果 */}
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Share2 className="w-8 h-8 text-green-600" />
                </div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">分享链接创建成功！</h4>
                <p className="text-sm text-gray-500 mb-6">复制链接分享给其他人</p>
              </div>

              {/* 分享链接 */}
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-medium text-gray-700">分享链接</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={shareUrl}
                    readOnly
                    className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm"
                  />
                  <button
                    onClick={handleCopyUrl}
                    className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-1"
                  >
                    <Copy className="w-4 h-4" />
                    <span className="text-sm">复制</span>
                  </button>
                </div>
              </div>

              {/* 分享信息 */}
              <div className="bg-blue-50 rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">过期时间：</span>
                  <span className="text-gray-900">
                    {expiryDays === 0 ? '永不过期' : `${expiryDays}天后`}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">访问密码：</span>
                  <span className="text-gray-900">
                    {password ? '已设置' : '无'}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">下载权限：</span>
                  <span className="text-gray-900">
                    {allowDownload ? '允许' : '禁止'}
                  </span>
                </div>
              </div>

              {/* 完成按钮 */}
              <button
                onClick={handleClose}
                className="w-full bg-gray-600 hover:bg-gray-700 text-white py-3 px-4 rounded-lg font-medium transition-colors"
              >
                完成
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShareDialog;