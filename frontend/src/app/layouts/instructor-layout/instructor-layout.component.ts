import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SideNavItem, SidebarShellComponent } from '../shared/sidebar-shell.component';

/**
 * Instructor area layout: brand-deep side bar.
 * The legacy Grades / Reports / Settings links pointed to actions that never existed,
 * so they are not shown (listed in the backlog).
 */
@Component({
  selector: 'app-instructor-layout',
  imports: [RouterOutlet, SidebarShellComponent],
  template: `
    <app-sidebar-shell area="Instructor" home="/instructor" [nav]="nav" contentClass="layout-instructor">
      <router-outlet />
    </app-sidebar-shell>
  `,
})
export class InstructorLayoutComponent {
  readonly nav: SideNavItem[] = [
    { label: 'Dashboard', icon: 'fa-solid fa-gauge', link: '/instructor', exact: true },
    { label: 'My courses', icon: 'fa-solid fa-book', link: '/instructor/courses' },
    { label: 'Exams', icon: 'fa-solid fa-file-pen', link: '/instructor/exams' },
    { label: 'Assignments', icon: 'fa-solid fa-list-check', link: '/instructor/assignments' },
    { label: 'Students', icon: 'fa-solid fa-users', link: '/instructor/students' },
  ];
}
