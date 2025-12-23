export interface FileRecord {
  id: string;
  name: string;
  size: number;
  mime_type: string;
  storage_path: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  email: string;
}
