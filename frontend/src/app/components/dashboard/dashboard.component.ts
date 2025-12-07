import { Component, OnInit } from '@angular/core';
import { DocumentService, Document } from '../../services/document.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-dashboard',
  template: `
    <div class="dashboard">
      <h1>Welcome, {{ currentUser?.name }}!</h1>
      <div class="stats">
        <div class="stat-card">
          <h3>Total Documents</h3>
          <p class="stat-number">{{ totalDocuments }}</p>
        </div>
        <div class="stat-card">
          <h3>My Documents</h3>
          <p class="stat-number">{{ myDocuments }}</p>
        </div>
        <div class="stat-card">
          <h3>Shared with Me</h3>
          <p class="stat-number">{{ sharedDocuments }}</p>
        </div>
      </div>
      <div class="recent-documents">
        <h2>Recent Documents</h2>
        <div class="document-grid" *ngIf="recentDocuments.length > 0; else noDocuments">
          <div class="document-card" *ngFor="let doc of recentDocuments" (click)="viewDocument(doc._id)" [class.shared-doc]="isSharedDocument(doc)">
            <div class="doc-header">
              <h4>{{ doc.title }}</h4>
              <span class="badge" *ngIf="isSharedDocument(doc)">Shared</span>
              <span class="badge owner-badge" *ngIf="!isSharedDocument(doc)">My Document</span>
            </div>
            <p class="doc-meta">
              <strong>Owner:</strong> 
              <span *ngIf="isObject(doc.createdBy)">{{ doc.createdBy.name }}</span>
              <span *ngIf="!isObject(doc.createdBy)">Unknown</span>
            </p>
            <p class="doc-meta">Category: {{ doc.category }}</p>
            <p class="doc-meta">Version: {{ doc.currentVersion }}</p>
            <div class="tags" *ngIf="doc.tags && doc.tags.length > 0">
              <span class="tag" *ngFor="let tag of doc.tags">{{ tag }}</span>
            </div>
          </div>
        </div>
        <ng-template #noDocuments>
          <p class="no-docs">No documents yet. <a routerLink="/documents/upload">Upload your first document</a></p>
        </ng-template>
      </div>

      <div class="shared-documents" *ngIf="sharedDocumentsList.length > 0">
        <h2>Shared with Me</h2>
        <div class="document-grid">
          <div class="document-card shared-doc" *ngFor="let doc of sharedDocumentsList" (click)="viewDocument(doc._id)">
            <div class="doc-header">
              <h4>{{ doc.title }}</h4>
              <span class="badge">Shared</span>
            </div>
            <p class="doc-meta">
              <strong>Owner:</strong> 
              <span *ngIf="isObject(doc.createdBy)">{{ doc.createdBy.name }} ({{ doc.createdBy.email }})</span>
              <span *ngIf="!isObject(doc.createdBy)">Unknown</span>
            </p>
            <p class="doc-meta">Category: {{ doc.category }}</p>
            <p class="doc-meta">Version: {{ doc.currentVersion }}</p>
            <p class="doc-meta shared-permission">
              <strong>Permission:</strong> 
              <span *ngIf="hasEditPermission(doc)">Edit</span>
              <span *ngIf="!hasEditPermission(doc)">View Only</span>
            </p>
            <div class="tags" *ngIf="doc.tags && doc.tags.length > 0">
              <span class="tag" *ngFor="let tag of doc.tags">{{ tag }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard {
      padding: 30px 0;
    }

    .dashboard h1 {
      margin-bottom: 30px;
      color: #333;
    }

    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin-bottom: 40px;
    }

    .stat-card {
      background: white;
      padding: 25px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      text-align: center;
    }

    .stat-card h3 {
      font-size: 14px;
      color: #666;
      margin-bottom: 10px;
    }

    .stat-number {
      font-size: 36px;
      font-weight: bold;
      color: #007bff;
      margin: 0;
    }

    .recent-documents h2 {
      margin-bottom: 20px;
      color: #333;
    }

    .document-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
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

    .document-card .doc-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }

    .document-card h4 {
      margin: 0;
      color: #333;
      flex: 1;
    }

    .badge {
      background: #6c757d;
      color: white;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
    }

    .badge.owner-badge {
      background: #28a745;
    }

    .document-card.shared-doc {
      border-left: 4px solid #17a2b8;
    }

    .doc-meta {
      font-size: 12px;
      color: #666;
      margin: 5px 0;
    }

    .shared-permission {
      color: #17a2b8;
      font-weight: 500;
    }

    .shared-documents {
      margin-top: 40px;
    }

    .shared-documents h2 {
      margin-bottom: 20px;
      color: #333;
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

    .no-docs {
      text-align: center;
      padding: 40px;
      color: #666;
    }

    .no-docs a {
      color: #007bff;
      text-decoration: none;
    }

    @media (max-width: 768px) {
      .stats {
        grid-template-columns: 1fr;
      }

      .document-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class DashboardComponent implements OnInit {
  currentUser: any = null;
  totalDocuments = 0;
  myDocuments = 0;
  sharedDocuments = 0;
  recentDocuments: Document[] = [];
  sharedDocumentsList: Document[] = [];

  constructor(
    private documentService: DocumentService,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    this.loadDocuments();
  }

  loadDocuments() {
    this.documentService.getDocuments().subscribe({
      next: (response) => {
        console.log('Dashboard - Documents loaded:', response);
        console.log('Dashboard - Current user:', this.currentUser);
        
        this.totalDocuments = response.count;
        this.recentDocuments = response.documents.slice(0, 6);
        
        const userId = this.currentUser?.id;
        console.log('Dashboard - User ID:', userId);
        
        // Count my documents
        this.myDocuments = response.documents.filter(doc => {
          const createdById = this.isObject(doc.createdBy) ? doc.createdBy._id : doc.createdBy;
          return createdById === userId;
        }).length;
        
        // Get shared documents
        this.sharedDocumentsList = response.documents.filter(doc => {
          const isShared = this.isSharedDocument(doc);
          console.log('Document:', doc.title, 'isShared:', isShared, 'permissions:', {
            view: doc.permissions?.view,
            edit: doc.permissions?.edit,
            createdBy: doc.createdBy
          });
          return isShared;
        });
        
        console.log('Dashboard - Shared documents found:', this.sharedDocumentsList.length);
        console.log('Dashboard - Shared documents list:', this.sharedDocumentsList);
        
        this.sharedDocuments = this.sharedDocumentsList.length;
      },
      error: (err) => {
        console.error('Error loading documents:', err);
      }
    });
  }

  isSharedDocument(doc: Document): boolean {
    const userId = this.currentUser?.id;
    if (!userId) {
      console.log('isSharedDocument: No user ID');
      return false;
    }
    
    const createdById = this.isObject(doc.createdBy) ? doc.createdBy._id : doc.createdBy;
    console.log('isSharedDocument check:', {
      docTitle: doc.title,
      userId: userId,
      createdById: createdById,
      isOwner: createdById === userId
    });
    
    // If user is the owner, it's not shared with them
    if (createdById === userId) {
      console.log('User is owner, not shared');
      return false;
    }
    
    // Check if user has view or edit permission
    const viewPerms = doc.permissions?.view || [];
    const editPerms = doc.permissions?.edit || [];
    
    console.log('Permission arrays:', {
      viewPerms: viewPerms,
      editPerms: editPerms
    });
    
    const hasView = viewPerms.some((p: any) => {
      const pId = this.isObject(p) ? p._id : p;
      const matches = pId === userId || String(pId) === String(userId);
      if (matches) console.log('Found view permission match:', pId, '===', userId);
      return matches;
    });
    
    const hasEdit = editPerms.some((p: any) => {
      const pId = this.isObject(p) ? p._id : p;
      const matches = pId === userId || String(pId) === String(userId);
      if (matches) console.log('Found edit permission match:', pId, '===', userId);
      return matches;
    });
    
    const result = hasView || hasEdit;
    console.log('isSharedDocument result:', result, 'hasView:', hasView, 'hasEdit:', hasEdit);
    return result;
  }

  hasEditPermission(doc: Document): boolean {
    const userId = this.currentUser?.id;
    if (!userId || !doc.permissions || !doc.permissions.edit) return false;
    
    return doc.permissions.edit.some((p: any) => {
      const pId = this.isObject(p) ? p._id : p;
      return pId === userId;
    });
  }

  isObject(value: any): boolean {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  viewDocument(id: string) {
    window.location.href = `/documents/${id}`;
  }
}

