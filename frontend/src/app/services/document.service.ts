import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface DocumentVersion {
  version: number;
  filePath: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  uploadedBy: any;
  uploadedAt: string;
  changeDescription?: string;
}

export interface Document {
  _id: string;
  title: string;
  description: string;
  tags: string[];
  category: string;
  currentVersion: number;
  versions: DocumentVersion[];
  permissions: {
    view: any[];
    edit: any[];
  };
  createdBy: any;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentsResponse {
  success: boolean;
  count: number;
  documents: Document[];
}

@Injectable({
  providedIn: 'root'
})
export class DocumentService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) { }

  getDocuments(search?: string, tag?: string, category?: string): Observable<DocumentsResponse> {
    let params = new HttpParams();
    if (search) params = params.set('search', search);
    if (tag) params = params.set('tag', tag);
    if (category) params = params.set('category', category);

    return this.http.get<DocumentsResponse>(`${this.apiUrl}/documents`, { params });
  }

  getDocument(id: string): Observable<{ success: boolean; document: Document }> {
    return this.http.get<{ success: boolean; document: Document }>(`${this.apiUrl}/documents/${id}`);
  }

  uploadDocument(file: File, title: string, description: string, tags: string[], category: string): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title);
    formData.append('description', description);
    formData.append('tags', tags.join(','));
    formData.append('category', category);

    return this.http.post(`${this.apiUrl}/documents`, formData);
  }

  updateDocument(id: string, data: Partial<Document>): Observable<any> {
    return this.http.put(`${this.apiUrl}/documents/${id}`, data);
  }

  uploadVersion(id: string, file: File, changeDescription: string): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('changeDescription', changeDescription);

    return this.http.post(`${this.apiUrl}/documents/${id}/version`, formData);
  }

  updatePermissions(id: string, viewEmails: string[], editEmails: string[]): Observable<any> {
    return this.http.put(`${this.apiUrl}/documents/${id}/permissions`, { 
      viewEmails, 
      editEmails 
    });
  }

  deleteDocument(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/documents/${id}`);
  }

  downloadDocument(id: string, version: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/documents/${id}/download/${version}`, {
      responseType: 'blob'
    });
  }
}

