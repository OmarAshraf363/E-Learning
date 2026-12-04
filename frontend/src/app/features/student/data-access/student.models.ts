import { CourseCard } from '../../public/data-access/catalog.models';

export interface StudentDashboard {
  courses: { id: number; name: string; startDate: string | null; endDate: string | null }[];
  schedule: { courseId: number; courseName: string; startTime: string }[];
  feedbacks: { id: number; providerName: string | null; providerPicture: string | null; date: string; rating: number | null; content: string }[];
  recommendations: CourseCard[];
  posts: { id: number; content: string; attachment: string | null; createdAt: string; userName: string | null; userPicture: string | null; communityId: number | null }[];
  communities: { id: number; name: string; description: string }[];
}

export interface MyCourse {
  id: number;
  name: string;
  cover: string | null;
  instructorName: string | null;
  rate: number | null;
  progressPercentage: number;
}

export interface CourseFeedback {
  id: number;
  userName: string | null;
  userPicture: string | null;
  date: string;
  rating: number | null;
  content: string;
  isMine: boolean;
}

export interface CoursePlayer {
  courseId: number;
  courseName: string;
  sections: { id: number; title: string }[];
  feedbacks: CourseFeedback[];
  /** Videos watched to the end ÷ all the course videos (0-100). */
  progressPercentage: number;
}

/** watched = the student watched it to the end. */
export interface PlayerVideo { id: number; title: string; url: string; watched: boolean }
export interface PlayerResource { id: number; title: string; url: string }

/** The student's own solution: a file (isFile) or a link. Late solutions are accepted and flagged. */
export interface MySubmission {
  content: string;
  isFile: boolean;
  submittedAt: string;
  isLate: boolean;
  /** 0-100, set by the instructor; a graded solution can't be replaced. */
  grade: number | null;
  feedback: string;
}

export interface PlayerAssignment { id: number; title: string; url: string; deadLine: string; submission: MySubmission | null }

export interface SectionContent {
  id: number;
  title: string;
  content: string;
  videos: PlayerVideo[];
  resources: PlayerResource[];
  assignments: PlayerAssignment[];
  feedbacks: CourseFeedback[];
  hasQuiz: boolean;
}

export interface ExamChoice { id: number; text: string }
export interface ExamQuestion { id: number; questionText: string; choices: ExamChoice[] }

/** A section quiz (isQuiz) or a course exam to take; the correct answers are never sent. */
export interface TakeExam {
  examId: number;
  title: string;
  isQuiz: boolean;
  questions: ExamQuestion[];
  bestScore: number | null;
}

/** A course exam in the course player. isOpen = the exam date has come. */
export interface StudentExamRow {
  id: number;
  title: string;
  examDate: string;
  questionsCount: number;
  isOpen: boolean;
  score: number | null;
  submittedAt: string | null;
}

export interface SubmitExamRequest { answers: { questionId: number; choiceIds: number[] }[] }

export interface QuestionResult {
  questionId: number;
  questionText: string;
  choices: ExamChoice[];
  selectedChoiceIds: number[];
  correctChoiceIds: number[];
  isCorrect: boolean;
}

export interface ExamResult {
  examId: number;
  title: string;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  /** The saved score: the best one for a quiz. */
  bestScore: number;
  questions: QuestionResult[];
}

export interface CourseProgress { courseId: number; progressPercentage: number }

export interface QuickAccess {
  courseId: number;
  courseName: string;
  sections: { title: string; content: string; videos: PlayerVideo[]; resources: PlayerResource[]; assignments: PlayerAssignment[] }[];
}

export interface FeedbackRequest {
  courseId: number | null;
  courseCurriculumId: number | null;
  rating: number | null;
  content: string;
}
