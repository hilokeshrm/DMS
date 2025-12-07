import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { DocumentService, Document } from '../../../services/document.service';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-document-list',
  template: `
    <div class="document-list">
      <div class="header-actions">
        <h1>Documents</h1>
        <a routerLink="/documents/upload" class="btn btn-primary">Upload Document</a>
      </div>

      <div class="filters">
        <input
          type="text"
          class="form-control"
          placeholder="Search documents..."
          [(ngModel)]="searchQuery"
          (input)="onSearch()"
        />
        <select class="form-control" [(ngModel)]="categoryFilter" (change)="onFilter()">
          <option value="">All Categories</option>
          <option *ngFor="let cat of categories" [value]="cat">{{ cat }}</option>
        </select>
        <select class="form-control" [(ngModel)]="tagFilter" (change)="onFilter()">
          <option value="">All Tags</option>
          <option *ngFor="let tag of allTags" [value]="tag">{{ tag }}</option>
        </select>
      </div>

      <div class="loading" *ngIf="loading">Loading documents...</div>

      <div class="alert alert-error" *ngIf="error && !loading">
        <strong>Error:</strong> {{ error }}
        <button class="btn btn-secondary btn-sm" (click)="loadDocuments()" style="margin-left: 10px;">Retry</button>
      </div>

      <div class="documents-grid" *ngIf="!loading && !error && documents.length > 0">
        <div class="document-card" *ngFor="let doc of documents" (click)="viewDocument(doc._id)" [class.shared-doc]="isSharedDocument(doc)">
          <div class="doc-header">
            <h3>{{ doc.title }}</h3>
            <div class="header-badges">
              <span class="version-badge">v{{ doc.currentVersion }}</span>
              <span class="ownership-badge" *ngIf="isSharedDocument(doc)">Shared</span>
              <span class="ownership-badge owner" *ngIf="!isSharedDocument(doc)">My Document</span>
            </div>
          </div>
          <p class="doc-description">{{ doc.description || 'No description' }}</p>
          <div class="doc-info">
            <span class="info-item">
              <strong>Owner:</strong> 
              <span *ngIf="isObject(doc.createdBy)">
                {{ doc.createdBy.name }}
              </span>
              <span *ngIf="!isObject(doc.createdBy)">
                Unknown
              </span>
            </span>
            <span class="info-item">Category: {{ doc.category }}</span>
            <span class="info-item">Created: {{ formatDate(doc.createdAt) }}</span>
            <span class="info-item shared-info" *ngIf="isSharedDocument(doc) && (getSharedUsersCount(doc) > 0)">
              <strong>Shared with {{ getSharedUsersCount(doc) }} user(s)</strong>
            </span>
          </div>
          <div class="tags" *ngIf="doc.tags && doc.tags.length > 0">
            <span class="tag" *ngFor="let tag of doc.tags">{{ tag }}</span>
          </div>
        </div>
      </div>

      <div class="no-documents" *ngIf="!loading && !error && documents.length === 0">
        <p>No documents found.</p>
        <a routerLink="/documents/upload" class="btn btn-primary">Upload Your First Document</a>
      </div>
    </div>
  `,
  styles: [`
    .document-list {
      padding: 30px 0;
    }

    .header-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 30px;
    }

    .header-actions h1 {
      margin: 0;
      color: #333;
    }

    .filters {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr;
      gap: 15px;
      margin-bottom: 30px;
    }

    .documents-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 20px;
    }

    .document-card {
      background: white;
      padding: 20px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;
    }

    .document-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
    }

    .doc-header {
      display: flex;
      justify-content: space-between;
      align-items: start;
      margin-bottom: 10px;
    }

    .doc-header h3 {
      margin: 0;
      color: #333;
      flex: 1;
    }

    .header-badges {
      display: flex;
      gap: 8px;
      align-items: center;
    }

    .version-badge {
      background: #007bff;
      color: white;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: bold;
    }

    .ownership-badge {
      background: #6c757d;
      color: white;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
    }

    .ownership-badge.owner {
      background: #28a745;
    }

    .document-card.shared-doc {
      border-left: 4px solid #17a2b8;
    }

    .shared-info {
      color: #17a2b8;
      font-weight: 500;
    }

    .doc-description {
      color: #666;
      font-size: 14px;
      margin-bottom: 15px;
      min-height: 40px;
    }

    .doc-info {
      display: flex;
      flex-direction: column;
      gap: 5px;
      margin-bottom: 10px;
    }

    .info-item {
      font-size: 12px;
      color: #999;
    }

    .tags {
      margin-top: 10px;
    }

    .tag {
      display: inline-block;
      background: #e9ecef;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 11px;
      margin-right: 5px;
      color: #495057;
    }

    .no-documents {
      text-align: center;
      padding: 60px 20px;
      background: white;
      border-radius: 8px;
    }

    .no-documents p {
      margin-bottom: 20px;
      color: #666;
    }

    @media (max-width: 768px) {
      .header-actions {
        flex-direction: column;
        gap: 15px;
        align-items: stretch;
      }

      .filters {
        grid-template-columns: 1fr;
      }

      .documents-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class DocumentListComponent implements OnInit {
  documents: Document[] = [];
  loading = false;
  error = '';
  searchQuery = '';
  categoryFilter = '';
  tagFilter = '';
  categories: string[] = [];
  allTags: string[] = [];

  constructor(
    private documentService: DocumentService,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.loadDocuments();
  }

  loadDocuments() {
    this.loading = true;
    this.error = '';
    this.documentService.getDocuments(
      this.searchQuery || undefined,
      this.tagFilter || undefined,
      this.categoryFilter || undefined
    ).subscribe({
      next: (response) => {
        console.log('Documents loaded:', response);
        this.documents = response.documents || [];
        this.extractCategoriesAndTags();
        this.loading = false;
        if (this.documents.length === 0) {
          console.log('No documents returned from API');
        }
      },
      error: (err) => {
        console.error('Error loading documents:', err);
        this.error = err.error?.message || err.message || 'Failed to load documents. Please check your connection.';
        this.loading = false;
        this.documents = [];
      }
    });
  }

  extractCategoriesAndTags() {
    const categorySet = new Set<string>();
    const tagSet = new Set<string>();

    this.documents.forEach(doc => {
      if (doc.category) categorySet.add(doc.category);
      doc.tags.forEach(tag => tagSet.add(tag));
    });

    this.categories = Array.from(categorySet).sort();
    this.allTags = Array.from(tagSet).sort();
  }

  onSearch() {
    this.loadDocuments();
  }

  onFilter() {
    this.loadDocuments();
  }

  viewDocument(id: string) {
    this.router.navigate(['/documents', id]);
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString();
  }

  isSharedDocument(doc: Document): boolean {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) return false;
    
    const userId = currentUser.id;
    const createdById = typeof doc.createdBy === 'object' ? doc.createdBy._id : doc.createdBy;
    
    // If user is the owner, it's not shared with them
    if (createdById === userId) return false;
    
    // Check if user has view or edit permission
    const hasView = doc.permissions.view.some((p: any) => {
      const pId = typeof p === 'object' ? p._id : p;
      return pId === userId;
    });
    const hasEdit = doc.permissions.edit.some((p: any) => {
      const pId = typeof p === 'object' ? p._id : p;
      return pId === userId;
    });
    
    return hasView || hasEdit;
  }

  getSharedUsersCount(doc: Document): number {
    if (!doc.permissions) return 0;
    const viewCount = doc.permissions.view ? doc.permissions.view.length : 0;
    const editCount = doc.permissions.edit ? doc.permissions.edit.length : 0;
    // Remove duplicates (edit users might also be in view)
    return Math.max(viewCount, editCount);
  }

  isObject(value: any): boolean {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }
}

