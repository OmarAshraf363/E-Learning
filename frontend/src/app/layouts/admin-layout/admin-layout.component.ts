import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SideNavItem, SidebarShellComponent } from '../shared/sidebar-shell.component';

/** Admin area layout: brand-deep side bar. */
@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, SidebarShellComponent],
  template: `
    <app-sidebar-shell area="Admin" home="/admin" [nav]="nav" contentClass="layout-admin">
      <router-outlet />
    </app-sidebar-shell>
  `,
})
export class AdminLayoutComponent {
  readonly nav: SideNavItem[] = [
    { label: 'Dashboard', icon: 'fa-solid fa-gauge', link: '/admin', exact: true },
    { label: 'Students', icon: 'fa-solid fa-user-graduate', link: '/admin/users', query: { filter: 'Student' } },
    { label: 'Instructors', icon: 'fa-solid fa-chalkboard-user', link: '/admin/users', query: { filter: 'Instructor' } },
    { label: 'Departments', icon: 'fa-solid fa-building', link: '/admin/departments' },
    { label: 'Tracks', icon: 'fa-solid fa-route', link: '/admin/tracks' },
    { label: 'Courses', icon: 'fa-solid fa-book', link: '/admin/courses' },
    { label: 'Academic years', icon: 'fa-solid fa-calendar', link: '/admin/academic-years' },
    { label: 'Schedules', icon: 'fa-solid fa-calendar-week', link: '/admin/schedules' },
    { label: 'Enrollments', icon: 'fa-solid fa-user-plus', link: '/admin/enrollments' },
  ];
}
