import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { DocumentService, Document } from '../../../services/document.service';
import { UserService, User } from '../../../services/user.service';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-document-detail',
  template: `
    <div class="document-detail" *ngIf="document">
      <div class="header">
        <button class="btn btn-secondary" (click)="goBack()">← Back</button>
        <div class="header-actions" *ngIf="canEdit">
          <button class="btn btn-danger" (click)="deleteDocument()" *ngIf="isOwner">Delete</button>
        </div>
      </div>

      <div class="card">
        <h1>{{ document.title }}</h1>
        <div class="meta-info">
          <span>Category: {{ document.category }}</span>
          <span>Version: {{ document.currentVersion }}</span>
          <span>Created: {{ formatDate(document.createdAt) }}</span>
          <span>Updated: {{ formatDate(document.updatedAt) }}</span>
        </div>
        <p class="description">{{ document.description || 'No description' }}</p>
        <div class="tags" *ngIf="document.tags.length > 0">
          <span class="tag" *ngFor="let tag of document.tags">{{ tag }}</span>
        </div>
        
        <!-- Document Preview - Always show if document exists -->
        <div class="document-preview" *ngIf="document">
          <h3>Document Preview</h3>
          
          <!-- Loading state -->
          <div *ngIf="!currentVersion && document.versions && document.versions.length > 0" class="preview-loading">
            <p>Loading preview...</p>
          </div>
          
          <!-- No versions -->
          <div *ngIf="!currentVersion && (!document.versions || document.versions.length === 0)" class="preview-not-available">
            <p>No file versions available for preview.</p>
          </div>
          
          <!-- Show preview for images and PDFs -->
          <div *ngIf="currentVersion && (isImageFile(currentVersion) || isPdfFile(currentVersion))">
            <p class="preview-info">
              Showing: <strong>{{ currentVersion.fileName }}</strong> 
              ({{ isImageFile(currentVersion) ? 'Image' : 'PDF' }})
            </p>
            
            <!-- Image Preview -->
            <div class="preview-container" *ngIf="isImageFile(currentVersion)">
              <img 
                [src]="getFileUrl(currentVersion)" 
                [alt]="document.title" 
                (error)="onImageError($event)" 
                (load)="onImageLoad($event)"
                style="max-width: 100%; height: auto; display: block; margin: 0 auto;"
              />
              <p style="text-align: center; margin-top: 10px; color: #666;">
                <a [href]="getFileUrl(currentVersion)" target="_blank" class="btn btn-primary btn-sm">Open in New Tab</a>
              </p>
            </div>
            
            <!-- PDF Preview -->
            <div class="preview-container pdf-preview" *ngIf="isPdfFile(currentVersion)">
              <iframe 
                [src]="getPdfUrl(currentVersion)"
                type="application/pdf"
                width="100%"
                height="600px"
                style="border: none;">
                <p>Your browser does not support PDFs. 
                  <a [href]="getFileUrl(currentVersion)" target="_blank">Download the PDF</a> instead.
                </p>
              </iframe>
              <p style="text-align: center; margin-top: 10px; color: #666;">
                <a [href]="getFileUrl(currentVersion)" target="_blank" class="btn btn-primary btn-sm">Open in New Tab</a>
              </p>
            </div>
          </div>
          
          <!-- Show message for other file types -->
          <div *ngIf="currentVersion && !isImageFile(currentVersion) && !isPdfFile(currentVersion)" class="preview-not-available">
            <p>Preview not available for this file type ({{ currentVersion.mimeType || 'unknown' }}).</p>
            <p>Please <a [href]="getFileUrl(currentVersion)" target="_blank" class="btn btn-primary btn-sm">download the file</a> to view it.</p>
          </div>
          
          <!-- Debug Info - Always show if currentVersion exists -->
          <details class="debug-info" style="margin-top: 20px;" *ngIf="currentVersion">
            <summary style="cursor: pointer; padding: 10px; background: #f0f0f0; border-radius: 4px; font-size: 12px;">
              <strong>Debug Info (Click to expand)</strong>
            </summary>
            <div style="padding: 10px; background: #f8f8f8; border-radius: 4px; font-size: 12px; margin-top: 5px;">
              <strong>Version Data:</strong><br>
              File Path: {{ currentVersion.filePath || 'N/A' }}<br>
              File Name: {{ currentVersion.fileName || 'N/A' }}<br>
              MIME Type: {{ currentVersion.mimeType || 'N/A' }}<br>
              Version Number: {{ currentVersion.version || 'N/A' }}<br>
              <br>
              <strong>Detection:</strong><br>
              Is Image: {{ isImageFile(currentVersion) }}<br>
              Is PDF: {{ isPdfFile(currentVersion) }}<br>
              <br>
              <strong>URL:</strong><br>
              <a [href]="getFileUrl(currentVersion)" target="_blank" style="word-break: break-all;">{{ getFileUrl(currentVersion) || 'URL not generated' }}</a>
            </div>
          </details>
        </div>
      </div>

      <div class="card">
        <h2>Versions</h2>
        <div class="versions-list">
          <div class="version-item" *ngFor="let version of document.versions; let i = index">
            <div class="version-info">
              <div>
                <strong>Version {{ version.version }}</strong>
                <span class="version-date">{{ formatDate(version.uploadedAt) }}</span>
              </div>
              <div class="version-meta">
                <span>{{ version.fileName }}</span>
                <span>{{ formatFileSize(version.fileSize) }}</span>
                <span *ngIf="version.uploadedBy">{{ getUploaderName(version.uploadedBy) }}</span>
              </div>
              <p class="change-desc" *ngIf="version.changeDescription">{{ version.changeDescription }}</p>
            </div>
            <button class="btn btn-primary btn-sm" (click)="downloadVersion(version.version)">
              Download
            </button>
          </div>
        </div>
      </div>

      <div class="card" *ngIf="canEdit">
        <h2>Upload New Version</h2>
        <form (ngSubmit)="uploadNewVersion()" #versionForm="ngForm">
          <div class="form-group">
            <label for="versionFile">Select File</label>
            <input
              type="file"
              id="versionFile"
              name="versionFile"
              (change)="onVersionFileSelected($event)"
              required
              accept=".pdf,.jpg,.jpeg,.png,.gif,.doc,.docx"
              class="form-control"
            />
          </div>
          <div class="form-group">
            <label for="changeDescription">Change Description</label>
            <textarea
              id="changeDescription"
              name="changeDescription"
              [(ngModel)]="changeDescription"
              class="form-control"
              rows="3"
              placeholder="Describe the changes in this version"
            ></textarea>
          </div>
          <button type="submit" class="btn btn-primary" [disabled]="loading || !versionForm.valid || !versionFile">
            {{ loading ? 'Uploading...' : 'Upload New Version' }}
          </button>
        </form>
      </div>

      <div class="card" *ngIf="isOwner">
        <h2>Permissions</h2>
        <div class="permissions-section">
          <div class="form-group">
            <label>View Permissions</label>
            <select multiple class="form-control" [(ngModel)]="selectedViewUsers" size="5">
              <option *ngFor="let user of users" [value]="user._id">
                {{ user.name }} ({{ user.email }})
              </option>
            </select>
          </div>
          <div class="form-group">
            <label>Edit Permissions</label>
            <select multiple class="form-control" [(ngModel)]="selectedEditUsers" size="5">
              <option *ngFor="let user of users" [value]="user._id">
                {{ user.name }} ({{ user.email }})
              </option>
            </select>
          </div>
          <button class="btn btn-success" (click)="updatePermissions()" [disabled]="updatingPermissions">
            {{ updatingPermissions ? 'Updating...' : 'Update Permissions' }}
          </button>
        </div>
      </div>

      <div class="alert alert-error" *ngIf="error">{{ error }}</div>
      <div class="alert alert-success" *ngIf="success">{{ success }}</div>
    </div>

    <div class="loading" *ngIf="loadingDocument && !document">
      <p>Loading document...</p>
      <div class="alert alert-error" *ngIf="error">{{ error }}</div>
    </div>
  `,
  styles: [`
    .document-detail {
      padding: 30px 0;
    }

    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }

    .header-actions {
      display: flex;
      gap: 10px;
    }

    .meta-info {
      display: flex;
      flex-wrap: wrap;
      gap: 15px;
      margin: 15px 0;
      font-size: 14px;
      color: #666;
    }

    .description {
      margin: 15px 0;
      color: #333;
    }

    .versions-list {
      display: flex;
      flex-direction: column;
      gap: 15px;
    }

    .version-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px;
      background: #f8f9fa;
      border-radius: 4px;
    }

    .version-info {
      flex: 1;
    }

    .version-info > div:first-child {
      display: flex;
      align-items: center;
      gap: 15px;
      margin-bottom: 8px;
    }

    .version-date {
      font-size: 12px;
      color: #666;
    }

    .version-meta {
      display: flex;
      gap: 15px;
      font-size: 12px;
      color: #666;
      margin-top: 5px;
    }

    .change-desc {
      margin-top: 8px;
      font-size: 13px;
      color: #555;
      font-style: italic;
    }

    .permissions-section {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
    }

    .document-preview {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 2px solid #007bff;
      background: #fafafa;
      padding: 20px;
      border-radius: 8px;
    }

    .document-preview h3 {
      margin-bottom: 15px;
      color: #333;
      font-size: 20px;
    }

    .preview-info {
      font-size: 14px;
      color: #666;
      margin-bottom: 20px;
      padding: 10px;
      background: white;
      border-radius: 4px;
    }

    .preview-loading {
      padding: 20px;
      text-align: center;
      color: #666;
    }

    .preview-not-available {
      padding: 20px;
      background: #fff3cd;
      border: 1px solid #ffc107;
      border-radius: 4px;
      color: #856404;
      text-align: center;
    }

    .preview-not-available p {
      margin: 10px 0;
    }

    .preview-container {
      width: 100%;
      display: flex;
      justify-content: center;
      background: #f8f9fa;
      border-radius: 8px;
      padding: 20px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    }

    .preview-container img {
      max-width: 100%;
      height: auto;
      border-radius: 8px;
      display: block;
    }

    .pdf-preview {
      padding: 0;
      overflow: hidden;
    }

    .pdf-preview iframe {
      border-radius: 8px;
    }

    .btn-sm {
      padding: 6px 12px;
      font-size: 12px;
    }

    @media (max-width: 768px) {
      .header {
        flex-direction: column;
        align-items: stretch;
        gap: 10px;
      }

      .version-item {
        flex-direction: column;
        align-items: stretch;
        gap: 10px;
      }

      .permissions-section {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class DocumentDetailComponent implements OnInit {
  document: Document | null = null;
  users: User[] = [];
  selectedViewUsers: string[] = [];
  selectedEditUsers: string[] = [];
  versionFile: File | null = null;
  changeDescription = '';
  loading = false;
  loadingDocument = true;
  updatingPermissions = false;
  error = '';
  success = '';
  currentUser: any = null;
  currentVersion: any = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private documentService: DocumentService,
    private userService: UserService,
    private authService: AuthService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadDocument(id);
      this.loadUsers();
    }
  }

  loadDocument(id: string) {
    this.loadingDocument = true;
    this.error = '';
    this.documentService.getDocument(id).subscribe({
      next: (response) => {
        this.document = response.document;
        this.currentVersion = this.getCurrentVersion();
        this.selectedViewUsers = this.document.permissions.view.map((p: any) => 
          typeof p === 'object' ? p._id : p
        );
        this.selectedEditUsers = this.document.permissions.edit.map((p: any) => 
          typeof p === 'object' ? p._id : p
        );
        this.loadingDocument = false;
        console.log('Document loaded:', this.document);
        console.log('Current version:', this.currentVersion);
        if (this.currentVersion) {
          console.log('Version details:', {
            filePath: this.currentVersion.filePath,
            fileName: this.currentVersion.fileName,
            mimeType: this.currentVersion.mimeType,
            version: this.currentVersion.version
          });
          console.log('Is image?', this.isImageFile(this.currentVersion));
          console.log('Is PDF?', this.isPdfFile(this.currentVersion));
          console.log('File URL:', this.getFileUrl(this.currentVersion));
          console.log('Preview should show:', this.isImageFile(this.currentVersion) || this.isPdfFile(this.currentVersion));
        } else {
          console.warn('No current version found!');
        }
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to load document';
        this.loadingDocument = false;
        console.error('Error loading document:', err);
      }
    });
  }

  loadUsers() {
    this.userService.getUsers().subscribe({
      next: (response) => {
        this.users = response.users.filter((u: User) => u._id !== this.currentUser?.id);
      },
      error: (err) => {
        console.error('Error loading users:', err);
      }
    });
  }

  get isOwner(): boolean {
    if (!this.document || !this.currentUser) return false;
    const createdById = typeof this.document.createdBy === 'object' 
      ? this.document.createdBy._id 
      : this.document.createdBy;
    return createdById === this.currentUser.id;
  }

  get canEdit(): boolean {
    if (!this.document || !this.currentUser) return false;
    if (this.isOwner) return true;
    const userId = this.currentUser.id;
    return this.document.permissions.edit.some((p: any) => {
      const pId = typeof p === 'object' ? p._id : p;
      return pId === userId;
    });
  }

  onVersionFileSelected(event: any) {
    this.versionFile = event.target.files[0];
  }

  uploadNewVersion() {
    if (!this.versionFile || !this.document) return;

    this.loading = true;
    this.error = '';
    this.success = '';

    this.documentService.uploadVersion(
      this.document._id,
      this.versionFile,
      this.changeDescription
    ).subscribe({
      next: () => {
        this.success = 'New version uploaded successfully!';
        this.changeDescription = '';
        this.versionFile = null;
        this.loading = false;
        this.loadDocument(this.document!._id);
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to upload new version';
        this.loading = false;
      }
    });
  }

  updatePermissions() {
    if (!this.document) return;

    this.updatingPermissions = true;
    this.error = '';
    this.success = '';

    this.documentService.updatePermissions(
      this.document._id,
      this.selectedViewUsers,
      this.selectedEditUsers
    ).subscribe({
      next: () => {
        this.success = 'Permissions updated successfully!';
        this.loadDocument(this.document!._id);
        this.updatingPermissions = false;
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to update permissions';
        this.updatingPermissions = false;
      }
    });
  }

  deleteDocument() {
    if (!this.document) return;
    if (!confirm('Are you sure you want to delete this document? This action cannot be undone.')) {
      return;
    }

    this.documentService.deleteDocument(this.document._id).subscribe({
      next: () => {
        this.router.navigate(['/documents']);
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to delete document';
      }
    });
  }

  downloadVersion(version: number) {
    if (!this.document) return;
    this.documentService.downloadDocument(this.document._id, version);
  }

  goBack() {
    this.router.navigate(['/documents']);
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleString();
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  getUploaderName(uploader: any): string {
    if (typeof uploader === 'object' && uploader.name) {
      return uploader.name;
    }
    return 'Unknown';
  }

  getCurrentVersion() {
    if (!this.document || !this.document.versions || this.document.versions.length === 0) {
      return null;
    }
    // Get the latest version (current version)
    return this.document.versions.find(v => v.version === this.document!.currentVersion) || 
           this.document.versions[this.document.versions.length - 1];
  }

  isImageFile(version: any): boolean {
    if (!version) return false;
    
    // Check MIME type first
    if (version.mimeType) {
      const imageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (imageTypes.includes(version.mimeType.toLowerCase())) {
        return true;
      }
    }
    
    // Fallback: check file extension
    if (version.fileName || version.filePath) {
      const filename = version.fileName || version.filePath;
      const imageExtensions = /\.(jpg|jpeg|png|gif|webp)$/i;
      return imageExtensions.test(filename);
    }
    
    return false;
  }

  isPdfFile(version: any): boolean {
    if (!version) return false;
    
    // Check MIME type first
    if (version.mimeType) {
      if (version.mimeType.toLowerCase() === 'application/pdf') {
        return true;
      }
    }
    
    // Fallback: check file extension
    if (version.fileName || version.filePath) {
      const filename = version.fileName || version.filePath;
      const pdfExtensions = /\.(pdf)$/i;
      return pdfExtensions.test(filename);
    }
    
    return false;
  }

  getFileUrl(version: any): string {
    if (!version) {
      console.warn('getFileUrl: version is null/undefined');
      return '';
    }
    
    // Try to get filename from filePath or fileName
    let filename = '';
    
    // First try to extract from filePath (handles Windows paths like "D:\DMS\backend\uploads\filename.jpg")
    if (version.filePath) {
      // Handle both Windows (\) and Unix (/) path separators
      // Split by both separators and get the last part
      const pathParts = version.filePath.split(/[\\\/]/);
      filename = pathParts[pathParts.length - 1];
      console.log('Extracted filename from filePath:', filename, 'from:', version.filePath);
    }
    
    // Fallback to fileName if filePath extraction didn't work
    if (!filename && version.fileName) {
      filename = version.fileName;
      console.log('Using fileName:', filename);
    }
    
    if (!filename) {
      console.error('getFileUrl: Could not determine filename', version);
      return '';
    }
    
    // Clean up filename (remove any path remnants)
    filename = filename.trim();
    
    // Return the URL to access the file from the backend
    const url = `http://localhost:3000/uploads/${encodeURIComponent(filename)}`;
    console.log('Generated file URL:', url);
    return url;
  }

  getPdfUrl(version: any): SafeResourceUrl {
    const url = this.getFileUrl(version) + '#view=FitH';
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  onImageError(event: any) {
    console.error('Error loading image:', event);
    console.error('Failed URL:', event.target.src);
    event.target.style.display = 'none';
  }

  onImageLoad(event: any) {
    console.log('Image loaded successfully:', event.target.src);
  }
}

