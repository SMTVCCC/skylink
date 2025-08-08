/**
 * 文件管理主页面
 */
import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Cloud,
  Upload,
  FolderPlus,
  Download,
  Trash2,
  Edit3,
  Share2,
  Search,
  Grid,
  List,
  ChevronRight,
  File,
  Folder,
  User,
  LogOut,
  Settings,
  AlertCircle,
  CheckCircle2,
  X,
  MoreVertical
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useFileStore, FileSystemItem } from '@/stores/fileStore';
import { useShareStore } from '@/stores/shareStore';
import ShareDialog from '@/components/ShareDialog';
import CloudBackground from '@/components/CloudBackground';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showRename, setShowRename] = useState<{ id: string; name: string; isFolder: boolean } | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [shareFileId, setShareFileId] = useState<string | null>(null);

  const { user, logout, isAuthenticated, checkAuth } = useAuthStore();
  const {
    items,
    selectedItems,
    isLoading,
    error,
    currentFolderId,
    breadcrumbs,
    loadFolderContents,
    createFolder,
    uploadFiles,
    deleteItems,
    renameItem,
    downloadFile,
    selectItem,
    clearSelection,
    clearError,
    setCurrentFolder
  } = useFileStore();
  const { createShare } = useShareStore();

  // 检查认证状态
  useEffect(() => {
    const init = async () => {
      const isAuth = await checkAuth();
      if (!isAuth) {
        navigate('/login');
        return;
      }
      // 加载根目录内容
      await loadFolderContents();
    };
    init();
  }, [checkAuth, navigate, loadFolderContents]);

  // 如果未认证，重定向到登录页
  if (!isAuthenticated || !user) {
    return null;
  }

  // 过滤搜索结果
  const filteredItems = items.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // 处理文件上传
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      uploadFiles(files);
    }
    // 重置input值
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 处理拖拽上传
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      uploadFiles(files);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  // 创建文件夹
  const handleCreateFolder = async () => {
    if (newFolderName.trim()) {
      const success = await createFolder(newFolderName.trim());
      if (success) {
        setNewFolderName('');
        setShowCreateFolder(false);
      }
    }
  };

  // 重命名项目
  const handleRename = async () => {
    if (showRename && renameValue.trim()) {
      const success = await renameItem(showRename.id, renameValue.trim(), showRename.isFolder);
      if (success) {
        setShowRename(null);
        setRenameValue('');
      }
    }
  };

  // 删除选中项目
  const handleDelete = async () => {
    if (selectedItems.length > 0) {
      const confirmed = window.confirm(`确定要删除选中的 ${selectedItems.length} 个项目吗？`);
      if (confirmed) {
        await deleteItems(selectedItems);
      }
    }
  };

  // 进入文件夹
  const handleFolderClick = (folderId: string) => {
    setCurrentFolder(folderId);
    loadFolderContents(folderId);
    clearSelection();
  };

  // 面包屑导航
  const handleBreadcrumbClick = (folderId: string) => {
    if (folderId === '') {
      setCurrentFolder(null);
      loadFolderContents();
    } else {
      setCurrentFolder(folderId);
      loadFolderContents(folderId);
    }
    clearSelection();
  };

  // 格式化文件大小
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // 格式化日期
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // 获取文件图标
  const getFileIcon = (item: FileSystemItem) => {
    if (item.type === 'folder') {
      return <Folder className="w-8 h-8 text-blue-500" />;
    }
    return <File className="w-8 h-8 text-gray-500" />;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50 relative overflow-hidden">
      {/* 云朵背景 */}
      <CloudBackground density="light" />
      
      {/* 顶部导航栏 */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-40 animate-fadeInUp">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center">
              <div className="flex items-center hover:scale-105 transition-transform duration-200">
                <Cloud className="w-8 h-8 text-blue-600 mr-2 animate-float" />
                <h1 className="text-xl font-bold text-gray-900 hidden sm:block">SkyLink</h1>
              </div>
            </div>

            {/* 搜索框 */}
            <div className="flex-1 max-w-lg mx-2 sm:mx-8">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="搜索文件和文件夹..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200 hover:bg-white/70 focus:bg-white/80"
                />
              </div>
            </div>

            {/* 用户菜单 */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 transition-all duration-200 hover:scale-105"
              >
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center animate-pulse">
                  <User className="w-5 h-5 text-white" />
                </div>
                <span className="text-sm font-medium text-gray-700 hidden md:block">{user.username}</span>
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-sm font-medium text-gray-900">{user.username}</p>
                    <p className="text-xs text-gray-500">{user.email}</p>
                  </div>
                  <button className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center">
                    <Settings className="w-4 h-4 mr-2" />
                    设置
                  </button>
                  <button
                    onClick={() => {
                      navigate('/shares');
                      setShowUserMenu(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center"
                  >
                    <Share2 className="w-4 h-4 mr-2" />
                    我的分享
                  </button>
                  <button
                    onClick={() => {
                      logout();
                      navigate('/login');
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    退出登录
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* 主内容区域 */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 relative z-10">
        {/* 工具栏 */}
        <div className="bg-white/80 backdrop-blur-sm rounded-lg border border-gray-200 p-3 sm:p-4 mb-6 animate-fadeInUp hover:shadow-lg transition-all duration-300">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-0">
            {/* 左侧操作按钮 */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all duration-200 hover:scale-105 hover:shadow-md"
              >
                <Upload className="w-4 h-4 mr-1 sm:mr-2" />
                <span className="hidden sm:inline">上传文件</span>
                <span className="sm:hidden">上传</span>
              </button>
              <button
                onClick={() => setShowCreateFolder(true)}
                className="flex items-center px-3 sm:px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all duration-200 hover:scale-105 hover:shadow-md"
              >
                <FolderPlus className="w-4 h-4 mr-1 sm:mr-2" />
                <span className="hidden sm:inline">新建文件夹</span>
                <span className="sm:hidden">新建</span>
              </button>
              
              {selectedItems.length > 0 && (
                <>
                  <button
                    onClick={handleDelete}
                    className="flex items-center px-3 sm:px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition-all duration-200 hover:scale-105 hover:shadow-md"
                  >
                    <Trash2 className="w-4 h-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">删除 ({selectedItems.length})</span>
                    <span className="sm:hidden">删除</span>
                  </button>
                  <button
                    onClick={() => {
                      const selectedFiles = selectedItems.filter(id => 
                        items.some(item => item.id === id && item.type === 'file')
                      );
                      if (selectedFiles.length === 1) {
                        setShareFileId(selectedFiles[0]);
                        setShowShareDialog(true);
                      }
                    }}
                    disabled={selectedItems.length !== 1 || !selectedItems.some(id => items.some(item => item.id === id && item.type === 'file'))}
                    className="flex items-center px-3 sm:px-4 py-2 text-blue-600 border border-blue-300 rounded-lg hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:scale-105 hover:shadow-md"
                  >
                    <Share2 className="w-4 h-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">分享</span>
                    <span className="sm:hidden">分享</span>
                  </button>
                </>
              )}
            </div>

            {/* 右侧视图切换 */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === 'grid' ? 'bg-blue-100 text-blue-600' : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                <Grid className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === 'list' ? 'bg-blue-100 text-blue-600' : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                <List className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* 面包屑导航 */}
        {breadcrumbs.length > 0 && (
          <div className="flex items-center space-x-2 mb-6 text-sm">
            {breadcrumbs.map((crumb, index) => (
              <React.Fragment key={crumb.id}>
                <button
                  onClick={() => handleBreadcrumbClick(crumb.id)}
                  className="text-blue-600 hover:text-blue-800 transition-colors"
                >
                  {crumb.name}
                </button>
                {index < breadcrumbs.length - 1 && (
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                )}
              </React.Fragment>
            ))}
          </div>
        )}

        {/* 错误提示 */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
              <span className="text-red-700">{error}</span>
            </div>
            <button onClick={clearError} className="text-red-500 hover:text-red-700">
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* 文件列表区域 */}
        <div
          className="bg-white/80 backdrop-blur-sm rounded-lg border border-gray-200 min-h-96 animate-fadeInUp hover:shadow-lg transition-all duration-300"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
        >
          {isLoading ? (
            <div className="flex items-center justify-center h-96">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-gray-600">加载中...</span>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-96 text-gray-500">
              <Cloud className="w-16 h-16 mb-4 text-gray-300" />
              <p className="text-lg font-medium mb-2">文件夹为空</p>
              <p className="text-sm">拖拽文件到此处或点击上传按钮添加文件</p>
            </div>
          ) : (
            <div className={viewMode === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 p-4 sm:p-6' : 'divide-y divide-gray-200'}>
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className={`
                    ${viewMode === 'grid' 
                      ? 'p-3 sm:p-4 rounded-lg border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all duration-200 cursor-pointer hover:scale-105 hover:-translate-y-1'
                      : 'flex items-center p-3 sm:p-4 hover:bg-gray-50 transition-all duration-200'
                    }
                    ${selectedItems.includes(item.id) ? 'bg-blue-50 border-blue-300 shadow-md' : ''}
                  `}
                  onClick={() => {
                    if (item.type === 'folder') {
                      handleFolderClick(item.id);
                    } else {
                      selectItem(item.id);
                    }
                  }}
                >
                  {viewMode === 'grid' ? (
                    <div className="text-center">
                      <div className="flex justify-center mb-2">
                        {getFileIcon(item)}
                      </div>
                      <p className="text-sm font-medium text-gray-900 truncate" title={item.name}>
                        {item.name}
                      </p>
                      {item.type === 'file' && (
                        <p className="text-xs text-gray-500 mt-1">
                          {formatFileSize((item as any).size)}
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center flex-1">
                        <input
                          type="checkbox"
                          checked={selectedItems.includes(item.id)}
                          onChange={() => selectItem(item.id)}
                          className="mr-3"
                          onClick={(e) => e.stopPropagation()}
                        />
                        <div className="mr-3">
                          {getFileIcon(item)}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">{item.name}</p>
                          <p className="text-xs text-gray-500">{formatDate(item.updated_at)}</p>
                        </div>
                      </div>
                      {item.type === 'file' && (
                        <div className="text-sm text-gray-500 w-20 text-right">
                          {formatFileSize((item as any).size)}
                        </div>
                      )}
                      <div className="ml-4 relative">
                        <div className="group">
                          <button
                            onClick={(e) => e.stopPropagation()}
                            className="p-1 text-gray-400 hover:text-gray-600"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                          <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-10 min-w-32 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                            {item.type === 'file' ? (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    downloadFile(item.id);
                                  }}
                                  className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
                                >
                                  <Download className="w-4 h-4 mr-2" />
                                  下载
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setShareFileId(item.id);
                                    setShowShareDialog(true);
                                  }}
                                  className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
                                >
                                  <Share2 className="w-4 h-4 mr-2" />
                                  分享
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowRename({ id: item.id, name: item.name, isFolder: true });
                                  setRenameValue(item.name);
                                }}
                                className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                              >
                                重命名
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* 隐藏的文件输入 */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* 创建文件夹模态框 */}
      {showCreateFolder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 animate-fadeInUp">
          <div className="bg-white rounded-lg p-6 w-80 sm:w-96 mx-4 animate-fadeInUp hover:shadow-xl transition-all duration-300">
            <h3 className="text-lg font-medium mb-4">新建文件夹</h3>
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="请输入文件夹名称"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 mb-4"
              autoFocus
              onKeyPress={(e) => e.key === 'Enter' && handleCreateFolder()}
            />
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowCreateFolder(false);
                  setNewFolderName('');
                }}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={handleCreateFolder}
                disabled={!newFolderName.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                创建
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 重命名模态框 */}
      {showRename && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 animate-fadeInUp">
          <div className="bg-white rounded-lg p-6 w-80 sm:w-96 mx-4 animate-fadeInUp hover:shadow-xl transition-all duration-300">
            <h3 className="text-lg font-medium mb-4">重命名{showRename.isFolder ? '文件夹' : '文件'}</h3>
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 mb-4"
              autoFocus
              onKeyPress={(e) => e.key === 'Enter' && handleRename()}
            />
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowRename(null);
                  setRenameValue('');
                }}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={handleRename}
                disabled={!renameValue.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 分享对话框 */}
      {showShareDialog && shareFileId && (
        <ShareDialog
          isOpen={showShareDialog}
          fileId={shareFileId}
          fileName={items.find(f => f.id === shareFileId)?.name || '未知文件'}
          onClose={() => {
            setShowShareDialog(false);
            setShareFileId(null);
          }}
        />
      )}
    </div>
  );
};

export default Dashboard;