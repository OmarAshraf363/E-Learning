import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ScheduleRow, SchedulesApi } from './schedules.api';

/** Legacy Admin/Schedule/Index: click a row to edit it. */
@Component({
  selector: 'app-schedules-page',
  imports: [RouterLink, DatePipe],
  template: `
    <header class="bf-page-head">
      <div>
        <h1>Class schedule</h1>
        <p>{{ schedules().length }} {{ schedules().length === 1 ? 'class' : 'classes' }} a week</p>
      </div>
      <a routerLink="/admin/schedules/new" class="btn btn-primary"><i class="fa-solid fa-plus" aria-hidden="true"></i> New schedule</a>
    </header>
    <div class="bf-table-wrap">
      <table class="table table-hover align-middle mb-0">
        <thead><tr><th scope="col">Day</th><th scope="col">Time</th><th scope="col">Course</th><th scope="col">Instructor</th><th scope="col">Room</th><th scope="col"><span class="visually-hidden">Actions</span></th></tr></thead>
        <tbody>
          @for (s of schedules(); track s.id) {
            <tr>
              <td>{{ s.dayOfWeek }}</td>
              <td class="text-nowrap bf-mono">{{ s.startTime | date: 'HH:mm' }}–{{ s.endTime | date: 'HH:mm' }}</td>
              <td class="fw-semibold">{{ s.courseName }}</td>
              <td>{{ s.instructorName }}</td>
              <td>{{ s.roomName }}</td>
              <td><div class="bf-actions"><a [routerLink]="['/admin/schedules', s.id]" class="btn btn-sm btn-quiet">Edit</a></div></td>
            </tr>
          } @empty {
            <tr><td colspan="6" class="text-center bf-muted py-4">No classes scheduled.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class SchedulesPageComponent {
  readonly schedules = signal<ScheduleRow[]>([]);

  constructor() {
    inject(SchedulesApi).getAll().subscribe((s) => this.schedules.set(s));
  }
}
