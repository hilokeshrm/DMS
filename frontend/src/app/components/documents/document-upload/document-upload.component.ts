import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { DocumentService } from '../../../services/document.service';

@Component({
  selector: 'app-document-upload',
  template: `
    <div class="upload-container">
      <h1>Upload Document</h1>
      <div class="card">
        <form (ngSubmit)="onSubmit()" #uploadForm="ngForm">
          <div class="form-group">
            <label for="file">Select File (PDF, Images, DOC, DOCX)</label>
            <input
              type="file"
              id="file"
              name="file"
              (change)="onFileSelected($event)"
              required
              accept=".pdf,.jpg,.jpeg,.png,.gif,.doc,.docx"
              class="form-control"
            />
            <small class="file-info" *ngIf="selectedFile">
              Selected: {{ selectedFile.name }} ({{ formatFileSize(selectedFile.size) }})
            </small>
          </div>

          <div class="form-group">
            <label for="title">Title *</label>
            <input
              type="text"
              id="title"
              name="title"
              [(ngModel)]="title"
              required
              class="form-control"
              placeholder="Enter document title"
            />
          </div>

          <div class="form-group">
            <label for="description">Description</label>
            <textarea
              id="description"
              name="description"
              [(ngModel)]="description"
              class="form-control"
              rows="4"
              placeholder="Enter document description"
            ></textarea>
          </div>

          <div class="form-group">
            <label for="category">Category</label>
            <input
              type="text"
              id="category"
              name="category"
              [(ngModel)]="category"
              class="form-control"
              placeholder="Enter category (e.g., Reports, Contracts)"
            />
          </div>

          <div class="form-group">
            <label for="tags">Tags (comma-separated)</label>
            <input
              type="text"
              id="tags"
              name="tags"
              [(ngModel)]="tags"
              class="form-control"
              placeholder="e.g., important, project, 2024"
            />
          </div>

          <div class="alert alert-error" *ngIf="error">
            {{ error }}
          </div>

          <div class="alert alert-success" *ngIf="success">
            Document uploaded successfully! Redirecting...
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary" [disabled]="loading || !uploadForm.valid || !selectedFile">
              {{ loading ? 'Uploading...' : 'Upload Document' }}
            </button>
            <button type="button" class="btn btn-secondary" (click)="cancel()">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .upload-container {
      padding: 30px 0;
    }

    .upload-container h1 {
      margin-bottom: 30px;
      color: #333;
    }

    .file-info {
      display: block;
      margin-top: 5px;
      color: #666;
      font-size: 12px;
    }

    .form-actions {
      display: flex;
      gap: 10px;
      margin-top: 20px;
    }

    textarea.form-control {
      resize: vertical;
    }
  `]
})
export class DocumentUploadComponent {
  selectedFile: File | null = null;
  title = '';
  description = '';
  category = '';
  tags = '';
  loading = false;
  error = '';
  success = false;

  constructor(
    private documentService: DocumentService,
    private router: Router
  ) {}

  onFileSelected(event: any) {
    this.selectedFile = event.target.files[0];
    if (this.selectedFile && !this.title) {
      this.title = this.selectedFile.name.replace(/\.[^/.]+$/, '');
    }
  }

  onSubmit() {
    if (!this.selectedFile) {
      this.error = 'Please select a file';
      return;
    }

    this.error = '';
    this.loading = true;
    this.success = false;

    const tagArray = this.tags ? this.tags.split(',').map(t => t.trim()).filter(t => t) : [];

    this.documentService.uploadDocument(
      this.selectedFile,
      this.title,
      this.description,
      tagArray,
      this.category || 'Uncategorized'
    ).subscribe({
      next: () => {
        this.success = true;
        setTimeout(() => {
          this.router.navigate(['/documents']);
        }, 1500);
      },
      error: (err) => {
        this.error = err.error?.message || 'Upload failed. Please try again.';
        this.loading = false;
      }
    });
  }

  cancel() {
    this.router.navigate(['/documents']);
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }
}

