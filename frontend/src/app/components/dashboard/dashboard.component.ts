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
          <div class="document-card" *ngFor="let doc of recentDocuments" (click)="viewDocument(doc._id)">
            <h4>{{ doc.title }}</h4>
            <p class="doc-meta">Category: {{ doc.category }}</p>
            <p class="doc-meta">Version: {{ doc.currentVersion }}</p>
            <div class="tags">
              <span class="tag" *ngFor="let tag of doc.tags">{{ tag }}</span>
            </div>
          </div>
        </div>
        <ng-template #noDocuments>
          <p class="no-docs">No documents yet. <a routerLink="/documents/upload">Upload your first document</a></p>
        </ng-template>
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

    .document-card h4 {
      margin-bottom: 10px;
      color: #333;
    }

    .doc-meta {
      font-size: 12px;
      color: #666;
      margin: 5px 0;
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
        this.totalDocuments = response.count;
        this.recentDocuments = response.documents.slice(0, 6);
        
        const userId = this.currentUser?.id;
        this.myDocuments = response.documents.filter(doc => 
          doc.createdBy._id === userId || doc.createdBy === userId
        ).length;
        
        this.sharedDocuments = response.documents.filter(doc => {
          const createdById = typeof doc.createdBy === 'object' ? doc.createdBy._id : doc.createdBy;
          return createdById !== userId && (
            doc.permissions.view.some((p: any) => {
              const pId = typeof p === 'object' ? p._id : p;
              return pId === userId;
            }) ||
            doc.permissions.edit.some((p: any) => {
              const pId = typeof p === 'object' ? p._id : p;
              return pId === userId;
            })
          );
        }).length;
      },
      error: (err) => {
        console.error('Error loading documents:', err);
      }
    });
  }

  viewDocument(id: string) {
    window.location.href = `/documents/${id}`;
  }
}

