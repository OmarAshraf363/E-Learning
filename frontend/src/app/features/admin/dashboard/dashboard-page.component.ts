import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiClient } from '../../../core/api/api-client';
import { PagedResult } from '../../../core/models/paged-result';
import { PaginationComponent } from '../../../shared/components/pagination.component';

interface AdminDashboard {
  totalStudents: number;
  totalInstructors: number;
  totalCourses: number;
  totalDepartments: number;
  courses: PagedResult<{ id: number; name: string; departmentName: string | null }>;
  mostPopularCourse: { name: string; enrollmentCount: number } | null;
  events: { name: string; date: string }[];
}

/** Admin dashboard: totals, the courses table, the most popular course and upcoming events. */
@Component({
  selector: 'app-dashboard-page',
  imports: [DatePipe, RouterLink, PaginationComponent],
  templateUrl: './dashboard-page.component.html',
})
export class DashboardPageComponent {
  private readonly api = inject(ApiClient);
  readonly data = signal<AdminDashboard | null>(null);

  constructor() {
    this.load(1);
  }

  load(page: number): void {
    this.api.get<AdminDashboard>('admin/dashboard', { page, pageSize: 6 }).subscribe((d) => this.data.set(d));
  }
}
