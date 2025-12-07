import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './components/auth/login/login.component';
import { RegisterComponent } from './components/auth/register/register.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { DocumentListComponent } from './components/documents/document-list/document-list.component';
import { DocumentUploadComponent } from './components/documents/document-upload/document-upload.component';
import { DocumentDetailComponent } from './components/documents/document-detail/document-detail.component';
import { AuthGuard } from './guards/auth.guard';

const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { 
    path: 'dashboard', 
    component: DashboardComponent,
    canActivate: [AuthGuard]
  },
  { 
    path: 'documents', 
    component: DocumentListComponent,
    canActivate: [AuthGuard]
  },
  { 
    path: 'documents/upload', 
    component: DocumentUploadComponent,
    canActivate: [AuthGuard]
  },
  { 
    path: 'documents/:id', 
    component: DocumentDetailComponent,
    canActivate: [AuthGuard]
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }

