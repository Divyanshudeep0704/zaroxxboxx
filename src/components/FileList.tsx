import { useState, useEffect } from 'react';
import { Download, Trash2, File, FileText, FileImage, FileVideo, FileAudio, FileCode } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { FileRecord } from '../types';

interface FileListProps {
  refreshTrigger: number;
}

export function FileList({ refreshTrigger }: FileListProps) {
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFiles();
  }, [refreshTrigger]);

  const loadFiles = async () => {
    try {
      const { data, error } = await supabase
        .from('files')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFiles(data || []);
    } catch (error: any) {
      console.error('Error loading files:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (file: FileRecord) => {
    try {
      const { data, error } = await supabase.storage
        .from('user-files')
        .download(file.storage_path);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error: any) {
      alert('Error downloading file: ' + error.message);
    }
  };

  const handleDelete = async (file: FileRecord) => {
    if (!confirm(`Are you sure you want to delete ${file.name}?`)) {
      return;
    }

    try {
      const { error: storageError } = await supabase.storage
        .from('user-files')
        .remove([file.storage_path]);

      if (storageError) throw storageError;

      const { error: dbError } = await supabase
        .from('files')
        .delete()
        .eq('id', file.id);

      if (dbError) throw dbError;

      setFiles(files.filter(f => f.id !== file.id));
    } catch (error: any) {
      alert('Error deleting file: ' + error.message);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <FileImage size={24} />;
    if (mimeType.startsWith('video/')) return <FileVideo size={24} />;
    if (mimeType.startsWith('audio/')) return <FileAudio size={24} />;
    if (mimeType.includes('pdf')) return <FileText size={24} />;
    if (mimeType.includes('text/') || mimeType.includes('json')) return <FileCode size={24} />;
    return <File size={24} />;
  };

  if (loading) {
    return <div className="loading">Loading files...</div>;
  }

  if (files.length === 0) {
    return (
      <div className="empty-state">
        <File size={64} />
        <p>No files yet</p>
        <p className="empty-subtext">Upload your first file to get started</p>
      </div>
    );
  }

  return (
    <div className="file-list">
      <div className="file-list-header">
        <h2>Your Files ({files.length})</h2>
      </div>
      <div className="files-grid">
        {files.map((file) => (
          <div key={file.id} className="file-card">
            <div className="file-icon-container">
              {getFileIcon(file.mime_type)}
            </div>
            <div className="file-info">
              <h3 className="file-name" title={file.name}>{file.name}</h3>
              <p className="file-meta">{formatFileSize(file.size)}</p>
              <p className="file-date">
                {new Date(file.created_at).toLocaleDateString()}
              </p>
            </div>
            <div className="file-actions">
              <button
                onClick={() => handleDownload(file)}
                className="action-button download"
                title="Download"
              >
                <Download size={18} />
              </button>
              <button
                onClick={() => handleDelete(file)}
                className="action-button delete"
                title="Delete"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
