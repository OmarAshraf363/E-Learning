import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../../../core/api/api-client';
import {
  CoursePlayer, CourseProgress, ExamResult, FeedbackRequest, MyCourse, QuickAccess, SectionContent, StudentDashboard,
  StudentExamRow, SubmitExamRequest, TakeExam,
} from './student.models';

/** Student-area endpoints (/api/student/...). Course content requires an enrollment. */
@Injectable({ providedIn: 'root' })
export class StudentApi {
  private readonly api = inject(ApiClient);

  dashboard = (): Observable<StudentDashboard> => this.api.get('student/dashboard');
  myCourses = (): Observable<MyCourse[]> => this.api.get('student/courses');
  coursePlayer = (courseId: number): Observable<CoursePlayer> => this.api.get(`student/courses/${courseId}`);
  quickAccess = (courseId: number): Observable<QuickAccess> => this.api.get(`student/courses/${courseId}/quick-access`);
  section = (sectionId: number): Observable<SectionContent> => this.api.get(`student/sections/${sectionId}`);
  /** Second plan: section quizzes (any number of attempts) and course exams (one attempt), graded automatically. */
  quiz = (sectionId: number): Observable<TakeExam> => this.api.get(`student/sections/${sectionId}/quiz`);
  courseExams = (courseId: number): Observable<StudentExamRow[]> => this.api.get(`student/courses/${courseId}/exams`);
  exam = (examId: number): Observable<TakeExam> => this.api.get(`student/exams/${examId}`);
  submitExam = (examId: number, body: SubmitExamRequest): Observable<ExamResult> => this.api.post(`student/exams/${examId}/submissions`, body);

  /** Called when a video is watched to the end; returns the new course progress. */
  completeVideo = (videoId: number): Observable<CourseProgress> => this.api.post(`student/videos/${videoId}/complete`);

  addFeedback = (body: FeedbackRequest): Observable<{ id: number }> => this.api.post('student/feedback', body);
  updateFeedback = (id: number, body: FeedbackRequest): Observable<void> => this.api.put(`student/feedback/${id}`, body);
  deleteFeedback = (id: number): Observable<void> => this.api.delete(`student/feedback/${id}`);

  /** A file or a link; replaces the previous solution until it is graded. */
  submitAssignment = (assignmentId: number, body: { link: string | null; file: File | null }): Observable<void> =>
    this.api.postForm(`student/assignments/${assignmentId}/submissions`, body);
}
